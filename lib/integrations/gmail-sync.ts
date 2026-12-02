import "server-only";
import { isAutoMessage } from "./auto-mail";
import type { SupabaseClient } from "@supabase/supabase-js";
import { DETAIL_LABEL, extractDetailChange, looksLikeDetailChange, type DetailField, type DetailUpdate } from "@/lib/customers/detail-change";
import {
  AUTO_ENQUIRY_THRESHOLD, classifyEmail, parseFormFields, stripQuoted,
  type Classification, type ClassificationResult, type ClassifyContext,
} from "@/lib/ai/classify";
import { evaluateFilter, gmailQueryFor, resolveFilter, type EmailFilterSettings } from "@/lib/integrations/email-filter";
import { scoreSpam } from "@/lib/integrations/spam";
import { getMessage, gmailProfile, listHistory, listMessages, parseMessage, type ParsedMessage } from "@/lib/integrations/gmail";
import {
  ApiError, RateLimited, errMessage, finishSyncLog, likeExact, logIntegration, saveIntegrationSettings, startSyncLog, type SyncContext,
} from "@/lib/integrations/runtime";

/**
 * Gmail → EventureOS sync. Gmail stays the source of truth; we keep copies of relevant conversations.
 *
 * For each new message:
 *  1. identify the sender (the customer inside website-form notifications)
 *  2. match them to a contact/customer by email
 *  3. if the Gmail thread is already tracked → attach to it (and its event/enquiry)
 *  4. otherwise classify it (rules, + Claude when configured) and
 *       - event enquiry ≥ 75%       → new enquiry (status "new")
 *       - probable enquiry, < 75%   → new enquiry in NEEDS REVIEW
 *       - existing event / quote    → attach to the customer's open event when unambiguous
 *       - spam                      → stored, thread closed (never deleted)
 *       - anything uncertain        → thread flagged needs review / needs reply — never discarded
 */

export interface GmailSettings extends EmailFilterSettings {
  history_id?: string;
  /** Gmail ids the filter skipped during an unfinished first sync (so the next run doesn't re-fetch them). */
  skipped_ids?: string[];
  /** Messages Gmail kept failing to return (error 500s): tries so far, by id — given up on after 3. */
  fetch_failures?: Record<string, number>;
  ai_enabled?: boolean;
  initial_days?: number;
  import_months?: number;
  import_page_token?: string | null;
  /** The Gmail search the saved import position belongs to. */
  import_query?: string;
  import_scanned?: number;
  import_last_run_at?: string;
  /** Send likely junk straight to the Spam folder (default on). */
  spam_auto?: boolean;
  /** Extra spam phrases for this organisation (added to the built-in list). */
  spam_phrases?: string[];
}

const MAX_MESSAGES_PER_RUN = 200;
const FETCH_CONCURRENCY = 6;
const TIME_BUDGET_MS = 45_000;

export interface GmailSyncResult { processed: number; skipped: number; filtered: number; enquiries: number; review: number; partial: boolean; message: string }

// ------------------------------------------------------------------------------------------------
// Gate: blocked senders and the business's own team never become enquiries
// ------------------------------------------------------------------------------------------------
interface Gate { block: { id: string; value: string }[]; team: Set<string> }
const gates = new WeakMap<SyncContext, Gate>();

async function loadGate(ctx: SyncContext): Promise<Gate> {
  const hit = gates.get(ctx);
  if (hit) return hit;
  const [{ data: bl }, { data: team }] = await Promise.all([
    ctx.db.from("email_blocklist").select("id, value").eq("organisation_id", ctx.org.id),
    ctx.db.from("organisation_users").select("role, user:users!organisation_users_user_id_fkey(email)").eq("organisation_id", ctx.org.id).neq("role", "customer"),
  ]);
  const { data: invites } = await ctx.db.from("organisation_invitations").select("email").eq("organisation_id", ctx.org.id);
  const teamEmails = new Set<string>([
    ...((team ?? []) as unknown as { user: { email: string } | null }[]).map((t) => t.user?.email?.toLowerCase() ?? ""),
    ...((invites ?? []) as { email: string }[]).map((i) => i.email.toLowerCase()),
  ].filter(Boolean));
  const g: Gate = { block: ((bl ?? []) as { id: string; value: string }[]).map((b) => ({ id: b.id, value: b.value.toLowerCase() })), team: teamEmails };
  gates.set(ctx, g);
  return g;
}

/** The blocklist entry matching an address: the exact address, "@domain", "domain", or a parent domain. */
export function blockedBy(list: { id: string; value: string }[], email: string | null | undefined) {
  const e = email?.trim().toLowerCase();
  if (!e || !e.includes("@")) return null;
  const domain = e.split("@")[1];
  for (const b of list) {
    if (b.value === e) return b;
    const d = b.value.startsWith("@") ? b.value.slice(1) : b.value.includes("@") ? null : b.value;
    if (d && (domain === d || domain.endsWith("." + d))) return b;
  }
  return null;
}

async function gateCheck(ctx: SyncContext, emails: (string | null | undefined)[]): Promise<string | null> {
  const g = await loadGate(ctx);
  for (const e of emails) {
    const addr = e?.trim().toLowerCase();
    if (!addr) continue;
    if (g.team.has(addr)) return `${addr} is on your team`;
    const b = blockedBy(g.block, addr);
    if (b) {
      await ctx.db.rpc("blocklist_hit", { p_id: b.id });
      return `${addr} is blocked (${b.value})`;
    }
  }
  return null;
}

export function gmailSettings(ctx: SyncContext): GmailSettings {
  return (ctx.integration.settings ?? {}) as GmailSettings;
}

export function ownAddresses(ctx: SyncContext): string[] {
  const own = [ctx.integration.account_label, ctx.integration.external_account_id, ctx.org.contact_email]
    .filter((x): x is string => !!x && x.includes("@")).map((x) => x.toLowerCase());
  return [...new Set(own)];
}

export function classifyContextBase(ctx: SyncContext): ClassifyContext {
  const s = gmailSettings(ctx);
  const own = ownAddresses(ctx);
  return {
    timezone: ctx.org.timezone,
    own_emails: [...own, ...own.map((e) => "@" + e.split("@")[1]).filter((d) => !/@(gmail|googlemail|outlook|hotmail)\.com$/.test(d))],
    website_subject_patterns: s.website_subject_patterns ?? [],
    website_form_senders: s.website_form_senders ?? [],
  };
}

// ------------------------------------------------------------------------------------------------
// Matching senders to CRM records
// ------------------------------------------------------------------------------------------------

export interface SenderMatch {
  customerId: string | null;
  contactId: string | null;
  customerName: string | null;
  openEvents: { id: string; name: string; event_date: string | null }[];
  openQuoteEventIds: string[];
  knownSupplier: boolean;
}

export async function matchSender(ctx: SyncContext, email: string, cache: Map<string, SenderMatch>): Promise<SenderMatch> {
  const key = email.toLowerCase();
  const hit = cache.get(key);
  if (hit) return hit;
  const db = ctx.db;
  const m: SenderMatch = { customerId: null, contactId: null, customerName: null, openEvents: [], openQuoteEventIds: [], knownSupplier: false };
  const { data: contact } = await db.from("contacts").select("id, customer_id").eq("organisation_id", ctx.org.id).ilike("email", likeExact(key)).limit(1).maybeSingle();
  if (contact) { m.contactId = contact.id; m.customerId = contact.customer_id; }
  else {
    const { data: cust } = await db.from("customers").select("id").eq("organisation_id", ctx.org.id).ilike("email", likeExact(key)).limit(1).maybeSingle();
    if (cust) m.customerId = cust.id;
  }
  if (m.customerId) {
    const today = new Date().toISOString().slice(0, 10);
    const [{ data: cust }, { data: events }, { data: quotes }] = await Promise.all([
      db.from("customers").select("name, tags").eq("id", m.customerId).single(),
      db.from("events").select("id, name, event_date").eq("organisation_id", ctx.org.id).eq("customer_id", m.customerId)
        .not("status", "in", "(completed,cancelled)").or(`event_date.is.null,event_date.gte.${today}`).order("event_date", { nullsFirst: false }),
      db.from("quotes").select("event_id").eq("organisation_id", ctx.org.id).eq("customer_id", m.customerId).in("status", ["sent", "viewed"]),
    ]);
    m.customerName = cust?.name ?? null;
    m.knownSupplier = ((cust?.tags as string[] | null) ?? []).some((t) => /supplier|vendor/i.test(t));
    m.openEvents = (events ?? []) as SenderMatch["openEvents"];
    m.openQuoteEventIds = ((quotes ?? []) as { event_id: string }[]).map((q) => q.event_id);
  } else {
    // A sender we've previously filed as a supplier stays a supplier
    const { data: prev } = await db.from("email_threads").select("id").eq("organisation_id", ctx.org.id)
      .eq("classification", "supplier").contains("participants", [key]).limit(1);
    m.knownSupplier = !!prev?.length;
  }
  cache.set(key, m);
  return m;
}

// ------------------------------------------------------------------------------------------------
// Main sync
// ------------------------------------------------------------------------------------------------

export async function syncGmail(ctx: SyncContext): Promise<GmailSyncResult> {
  const logId = await startSyncLog(ctx, "email");
  const started = Date.now();
  const s = gmailSettings(ctx);
  const result: GmailSyncResult = { processed: 0, skipped: 0, filtered: 0, enquiries: 0, review: 0, partial: false, message: "" };
  const filter = resolveFilter(s);
  const skippedIds = new Set(s.skipped_ids ?? []);
  try {
    // 1. Which messages are new?
    let refs: { id: string; threadId: string }[] = [];
    let nextHistoryId: string | null = null;
    let mode = "incremental";
    if (s.history_id) {
      try {
        let page: string | undefined;
        do {
          const h = await listHistory(ctx, s.history_id, page);
          for (const rec of h.history ?? []) for (const a of rec.messagesAdded ?? []) {
            const labels = a.message.labelIds ?? [];
            if (labels.includes("DRAFT") || labels.includes("CHAT")) continue;
            refs.push({ id: a.message.id, threadId: a.message.threadId });
          }
          nextHistoryId = h.historyId ?? nextHistoryId;
          page = h.nextPageToken;
        } while (page);
      } catch (e) {
        if (!(e instanceof ApiError && e.status === 404)) throw e;
        mode = "full (history expired)";
        refs = [];
      }
    }
    if (!s.history_id || mode.startsWith("full")) {
      if (mode === "incremental") mode = "initial";
      const profile = await gmailProfile(ctx);
      nextHistoryId = profile.historyId;
      const days = Math.max(1, Math.min(60, Number(s.initial_days ?? 14)));
      let page: string | undefined;
      do {
        // Only list likely matches (the local filter still decides) — see email-filter.ts
        const narrow = gmailQueryFor(filter);
        const r = await listMessages(ctx, `newer_than:${days}d -in:chats -in:drafts -in:spam${narrow ? " " + narrow : ""}`, page, 100);
        refs.push(...(r.messages ?? []));
        page = r.nextPageToken;
      } while (page && refs.length < 1000);
    }

    // de-duplicate and drop messages we already have
    const seen = new Set<string>();
    refs = refs.filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)));
    const existing = new Set<string>();
    for (let i = 0; i < refs.length; i += 200) {
      const ids = refs.slice(i, i + 200).map((r) => r.id);
      const { data } = await ctx.db.from("email_messages").select("gmail_message_id").eq("organisation_id", ctx.org.id).in("gmail_message_id", ids);
      for (const d of data ?? []) existing.add(d.gmail_message_id as string);
    }
    const todo = refs.filter((r) => !existing.has(r.id) && !skippedIds.has(r.id));
    result.skipped = refs.length - todo.length;

    // 2. Fetch + parse (oldest first so threads build in order)
    const parsed: ParsedMessage[] = [];
    // Download a few at a time (well inside Gmail's per-user quota) and leave half the time for processing
    let rateLimited = false;
    const batch = todo.slice(0, MAX_MESSAGES_PER_RUN);
    const FETCH_BUDGET_MS = TIME_BUDGET_MS / 2;
    // Messages that are gone (deleted since listed) or that Gmail keeps failing to return are set aside for good,
    // so one bad message can never hold up the rest of the mailbox
    let settled = 0;
    const failures: Record<string, number> = { ...(s.fetch_failures ?? {}) };
    let failuresChanged = false;
    for (let i = 0; i < batch.length && !rateLimited; i += FETCH_CONCURRENCY) {
      if (Date.now() - started > FETCH_BUDGET_MS) break;
      const slice = batch.slice(i, i + FETCH_CONCURRENCY);
      const got = await Promise.allSettled(slice.map((r) => getMessage(ctx, r.id)));
      got.forEach((g, n) => {
        const id = slice[n].id;
        if (g.status === "fulfilled") { parsed.push(parseMessage(g.value)); return; }
        const e = g.reason;
        if (e instanceof RateLimited) { rateLimited = true; return; } // keep what we have; the rest comes next sync
        if (e instanceof ApiError && (e.status === 404 || e.status === 410)) { skippedIds.add(id); settled++; return; } // deleted since listed
        if (e instanceof ApiError && e.status >= 500) {
          // Gmail's own error: try again next sync, give up after 3 tries
          failures[id] = (failures[id] ?? 0) + 1; failuresChanged = true;
          if (failures[id] >= 3) { skippedIds.add(id); delete failures[id]; settled++; }
          return;
        }
        throw e;
      });
    }
    parsed.sort((a, b) => a.sentAt.localeCompare(b.sentAt));
    result.partial = parsed.length + settled < todo.length;
    if (settled || failuresChanged) {
      const keep = Object.fromEntries(Object.entries(failures).slice(-200));
      await saveIntegrationSettings(ctx, { skipped_ids: [...skippedIds].slice(-3000), fetch_failures: keep });
    }

    // 3. Process
    const cache = new Map<string, SenderMatch>();
    let processedCount = 0;
    for (const pm of parsed) {
      if (Date.now() - started > TIME_BUDGET_MS + 8_000) { result.partial = true; break; } // leave the rest for the next sync
      processedCount++;
      const out = await ingestMessage(ctx, pm, cache);
      if (out.filtered) { result.filtered++; skippedIds.add(pm.gmailId); continue; }
      result.processed++;
      if (out.enquiryCreated) result.enquiries++;
      if (out.review) result.review++;
    }

    // 4. Only move the history pointer when everything listed was handled; otherwise the next run
    //    re-reads the same range (duplicates are skipped by gmail_message_id).
    //    (A first sync that is too big for one run simply continues from the same 14-day window next time.)
    if (!result.partial && nextHistoryId) await saveIntegrationSettings(ctx, { history_id: nextHistoryId, skipped_ids: [] });
    else if (result.filtered) await saveIntegrationSettings(ctx, { skipped_ids: [...skippedIds].slice(-3000) });

    result.message = `${mode === "incremental" ? "Checked new mail" : `First sync (${mode})`}: ${result.processed} new message${result.processed === 1 ? "" : "s"} saved` +
      (result.enquiries ? `, ${result.enquiries} enquir${result.enquiries === 1 ? "y" : "ies"} created` : "") +
      (result.review ? `, ${result.review} need review` : "") +
      (result.filtered ? `, ${result.filtered} skipped by your email filters` : "") +
      (settled ? `, ${settled} gone from Gmail or unreadable (set aside)` : "") +
      (result.partial ? `. ${todo.length - processedCount - settled} more will be fetched on the next sync${rateLimited ? " (Gmail asked us to slow down)" : ""}.` : ".");
    await finishSyncLog(ctx, logId, result.partial ? "partial" : "success", result.processed, result.message);
    if (result.processed) {
      await logIntegration(ctx, { action: "email.synced", entityType: "integration", entityId: ctx.integration.id, summary: result.message });
    }
    return result;
  } catch (e) {
    await finishSyncLog(ctx, logId, "error", result.processed, `Gmail sync failed: ${errMessage(e)}`);
    throw e;
  }
}

// ------------------------------------------------------------------------------------------------
// One message
// ------------------------------------------------------------------------------------------------

interface ThreadRow {
  id: string; subject: string | null; classification: Classification; state: string; participants: string[];
  message_count: number; last_message_at: string | null; last_inbound_at: string | null;
  customer_id: string | null; event_id: string | null; enquiry_id: string | null; extracted: Record<string, unknown> | null;
}

/** The customer's email inside a website form notification ("Email: …" or "From: Name <email>"). */
function parseFormEmail(body: string): string | null {
  const f = parseFormFields(body);
  const raw = f["email"] ?? f["email address"] ?? f["your email"] ?? f["from"] ?? f["sender"] ?? "";
  return raw.match(/[^\s<>"]+@[^\s<>"]+\.[^\s<>"]+/)?.[0]?.toLowerCase() ?? null;
}

export async function ingestMessage(ctx: SyncContext, pm: ParsedMessage, cache: Map<string, SenderMatch>) {
  const db = ctx.db;
  const own = ownAddresses(ctx);
  const outbound = pm.labelIds.includes("SENT") || own.includes(pm.from.email);
  const res = { enquiryCreated: false, review: false, threadId: "", filtered: false, filterReason: "" };

  // Nerd Herd: an email forwarded by someone on the "forwarded emails become tickets" list (e.g. a staff member
  // who's leaving) opens a ticket for the original sender — before the "your own team" filter would drop it
  if (!outbound) {
    const { ticketFromForward } = await import("@/lib/nerdherd/forward-ticket");
    const done = await ticketFromForward(ctx, pm, (email) => matchSender(ctx, email, cache));
    if (done) return { ...res, filtered: true, filterReason: done };
  }

  // A quote accepted in Xero's online quote page: alert owners/admins now (it bypasses booking approval)
  if (!outbound) {
    const { parseXeroAcceptance, alertXeroAcceptance } = await import("@/lib/integrations/xero-quote-accept");
    const xa = parseXeroAcceptance(pm.from.email, pm.subject, pm.text);
    if (xa) {
      const what = await alertXeroAcceptance(ctx, pm.sentAt, xa);
      return { ...res, filtered: true, filterReason: `Xero quote acceptance ${xa.quoteNumber} — ${what}` };
    }
  }

  // A bounce notice for a quote emailed from this Gmail: mark that recipient Bounced/Delayed in Sent emails
  if (!outbound) {
    const { parseBounce } = await import("@/lib/integrations/gmail-bounce");
    const b = parseBounce(pm.from.email, pm.subject, pm.text);
    if (b) {
      const what = await recordQuoteBounce(ctx, pm.threadId, b);
      if (what) return { ...res, filtered: true, filterReason: what };
    }
  }

  // Blocked senders and your own team are never imported (not even into Spam)
  if (!outbound) {
    const why = await gateCheck(ctx, [pm.from.email, pm.replyTo && !own.includes(pm.replyTo.email) ? pm.replyTo.email : null]);
    if (why) return { ...res, filtered: true, filterReason: why };
  }

  let { data: thread } = await db.from("email_threads")
    .select("id, subject, classification, state, participants, message_count, last_message_at, last_inbound_at, customer_id, event_id, enquiry_id, extracted")
    .eq("organisation_id", ctx.org.id).eq("gmail_thread_id", pm.threadId).maybeSingle() as { data: ThreadRow | null };

  // Replies that Gmail filed in a different thread still come back to the same conversation via In-Reply-To.
  if (!thread && pm.inReplyTo) {
    const { data: parent } = await db.from("email_messages").select("thread_id").eq("organisation_id", ctx.org.id)
      .eq("rfc_message_id", pm.inReplyTo.trim()).limit(1).maybeSingle();
    if (parent) {
      const { data: t } = await db.from("email_threads")
        .select("id, subject, classification, state, participants, message_count, last_message_at, last_inbound_at, customer_id, event_id, enquiry_id, extracted")
        .eq("id", parent.thread_id).maybeSingle();
      thread = (t as ThreadRow | null) ?? null;
    }
  }

  const bodyClean = stripQuoted(pm.text) || pm.text;
  const externalParty = outbound ? pm.to.find((a) => !own.includes(a.email)) ?? pm.to[0] ?? null : pm.from;

  // New conversation: only import it if it passes the organisation's email filters
  if (!thread) {
    const people = [externalParty?.email, !outbound && pm.replyTo && !own.includes(pm.replyTo.email) ? pm.replyTo.email : null]
      .filter((x): x is string => !!x);
    let knownPerson = false;
    for (const p of people) if ((await matchSender(ctx, p, cache)).customerId) { knownPerson = true; break; }
    const d = evaluateFilter(resolveFilter(gmailSettings(ctx)), {
      subject: pm.subject, from_email: pm.from.email, body: pm.text, headers: pm.headers, knownPerson,
    });
    if (!d.import) return { ...res, filtered: true, filterReason: d.reason };
    if (!outbound && d.form) {
      // A website form: the customer is inside the message — check them too
      const formEmail = parseFormEmail(pm.text);
      const why = await gateCheck(ctx, [formEmail]);
      if (why) return { ...res, filtered: true, filterReason: why };
    }
  }

  if (!thread) {
    const created = outbound
      ? await createOutboundThread(ctx, pm, externalParty?.email ?? null, cache)
      : await createInboundThread(ctx, pm, bodyClean, cache);
    thread = created.thread;
    res.enquiryCreated = created.enquiryCreated;
    res.review = created.review;
  }
  res.threadId = thread.id;

  // insert the message (idempotent on gmail_message_id)
  const { error: mErr } = await db.from("email_messages").upsert({
    organisation_id: ctx.org.id,
    thread_id: thread.id,
    gmail_message_id: pm.gmailId,
    rfc_message_id: pm.messageId,
    reply_to: pm.replyTo?.email ?? null,
    direction: outbound ? "outbound" : "inbound",
    from_email: pm.from.email,
    from_name: pm.from.name,
    to_emails: pm.to.map((a) => a.email),
    cc_emails: pm.cc.map((a) => a.email),
    subject: pm.subject,
    snippet: bodyClean.replace(/\s+/g, " ").slice(0, 280),
    body_text: bodyClean.slice(0, 20000),
    sent_at: pm.sentAt,
    is_read: outbound || !pm.labelIds.includes("UNREAD"),
  }, { onConflict: "organisation_id,gmail_message_id", ignoreDuplicates: true });
  if (mErr) throw new Error(`Could not save email: ${mErr.message}`);

  // thread aggregates + state
  const participants = new Set(thread.participants);
  for (const a of [pm.from, ...pm.to, ...pm.cc]) if (a && !own.includes(a.email)) participants.add(a.email);
  const newer = !thread.last_message_at || pm.sentAt >= thread.last_message_at;
  const bulk = pm.headers.list_unsubscribe || (pm.headers.precedence ?? "").match(/bulk|list/i);
  // calendar responses, auto replies, receipts and no-reply senders don't need a reply (lib/integrations/auto-mail.ts)
  const noReplyNeeded = !outbound && isAutoMessage({ subject: pm.subject, from_email: pm.from.email, headers: pm.headers }).auto;
  let state = thread.state;
  if (thread.classification === "spam") state = "closed";
  else if (newer) state = outbound ? "awaiting_customer" : bulk || noReplyNeeded ? "open" : "needs_reply";
  const patch: Record<string, unknown> = {
    message_count: thread.message_count + 1,
    participants: [...participants],
    state,
  };
  if (newer) patch.last_message_at = pm.sentAt;
  if (!outbound && (!thread.last_inbound_at || pm.sentAt > thread.last_inbound_at)) patch.last_inbound_at = pm.sentAt;
  if (!thread.customer_id && externalParty) {
    const m = await matchSender(ctx, externalParty.email, cache);
    if (m.customerId) patch.customer_id = m.customerId;
  }
  const { error: tErr } = await db.from("email_threads").update(patch).eq("id", thread.id);
  if (tErr) throw new Error(`Could not update email thread: ${tErr.message}`);

  // A client asking us to change their saved details → a suggestion on the conversation (someone taps Apply)
  if (!outbound && !bulk && thread.classification !== "spam" && Date.parse(pm.sentAt) > Date.now() - 30 * 86400_000) {
    const cid = (patch.customer_id as string | undefined) ?? thread.customer_id;
    if (cid && looksLikeDetailChange(bodyClean)) await spotDetailChange(ctx, thread.id, cid, pm, bodyClean).catch(() => undefined);
  }
  // The client cc'd someone new on a job's emails → they're added to the job, so they get the updates too
  if (!outbound && !bulk && thread.classification !== "spam" && thread.event_id && Date.parse(pm.sentAt) > Date.now() - 30 * 86400_000) {
    const cid = (patch.customer_id as string | undefined) ?? thread.customer_id;
    if (cid) await addCcPeople(ctx, thread.event_id, cid, pm, own, thread.participants).catch(() => undefined);
  }

  // keep the enquiry's "last contact" current when we reply from Gmail directly
  if (outbound && thread.enquiry_id) {
    await db.from("enquiries").update({ last_contact_at: pm.sentAt }).eq("id", thread.enquiry_id).or(`last_contact_at.is.null,last_contact_at.lt.${pm.sentAt}`);
  }
  // The customer writes again about an archived enquiry: bring it back into the inbox
  if (!outbound && !bulk && thread.enquiry_id && thread.classification !== "spam" && Date.parse(pm.sentAt) > Date.now() - 14 * 86400_000) {
    await db.from("enquiries").update({ status: "needs_review", next_action: "They've emailed again — check and reply", next_action_due: new Date().toISOString() })
      .eq("id", thread.enquiry_id).eq("organisation_id", ctx.org.id).eq("status", "archived");
  }
  // A new conversation from a client that didn't become an enquiry (e.g. about a booking they already have): tell the team too
  const clientId = (patch.customer_id as string | undefined) ?? thread.customer_id;
  if (!outbound && thread.message_count === 0 && !res.enquiryCreated && clientId && !bulk && !["spam", "supplier"].includes(thread.classification)
      && Date.parse(pm.sentAt) > Date.now() - 7 * 86400_000) {
    await db.from("notifications").insert({
      organisation_id: ctx.org.id, type: "email.new", title: `New email from ${pm.from.name ?? pm.from.email}`.slice(0, 200),
      body: `${pm.subject ? `${pm.subject} — ` : ""}${bodyClean}`.slice(0, 140),
      link: thread.event_id ? `/events/${thread.event_id}?tab=communication` : `/clients/${clientId}?tab=emails`, entity_type: "email_thread", entity_id: thread.id,
    });
  }
  // A reply from the customer on an existing thread: tell the team
  if (!outbound && thread.message_count > 0 && thread.classification !== "spam" && !bulk) {
    await db.from("notifications").insert({
      organisation_id: ctx.org.id, type: "email.reply", title: `Reply from ${pm.from.name ?? pm.from.email}`,
      body: bodyClean.slice(0, 140), link: thread.event_id ? `/events/${thread.event_id}?tab=communication` : thread.enquiry_id ? `/enquiries/${thread.enquiry_id}` : "/settings/integrations/review",
      entity_type: "email_thread", entity_id: thread.id,
    });
    await logIntegration(ctx, {
      action: "email.received", entityType: "email_thread", entityId: thread.id,
      summary: `Email reply from ${pm.from.name ?? pm.from.email}: “${(pm.subject ?? "").slice(0, 80)}”`,
      customerId: thread.customer_id ?? (patch.customer_id as string | undefined) ?? null, eventId: thread.event_id, enquiryId: thread.enquiry_id,
    });
  }
  // Nerd Herd: client emails become support tickets (never stops the email sync if it fails)
  try {
    const { ticketFromEmail } = await import("@/lib/nerdherd/email");
    await ticketFromEmail(ctx, {
      threadId: thread.id, gmailThreadId: pm.threadId, gmailMessageId: pm.gmailId, outbound, bulk: !!bulk, classification: thread.classification,
      customerId: (patch.customer_id as string | undefined) ?? thread.customer_id ?? null, enquiryCreated: res.enquiryCreated,
      subject: pm.subject, body: bodyClean, fromName: pm.from.name, fromEmail: pm.from.email, sentAt: pm.sentAt,
    });
  } catch (e) { console.error("[gmail] ticket from email:", e instanceof Error ? e.message : e); }
  return res;
}

async function createOutboundThread(ctx: SyncContext, pm: ParsedMessage, counterpart: string | null, cache: Map<string, SenderMatch>) {
  const m = counterpart ? await matchSender(ctx, counterpart, cache) : null;
  const eventId = m && m.openEvents.length === 1 ? m.openEvents[0].id : null;
  const classification: Classification = eventId ? (m!.openQuoteEventIds.includes(eventId) ? "quote_discussion" : "existing_event") : "general_email";
  const { data, error } = await ctx.db.from("email_threads").insert({
    organisation_id: ctx.org.id, integration_id: ctx.integration.id, gmail_thread_id: pm.threadId, subject: pm.subject,
    customer_id: m?.customerId ?? null, event_id: eventId,
    classification, classification_confidence: eventId ? 0.8 : 0.7, classified_by: "rules",
    classification_reasons: [eventId ? "Sent by you to a customer with one open event" : "Conversation started by you"],
    state: "awaiting_customer", participants: counterpart ? [counterpart] : [], message_count: 0,
  }).select("id, subject, classification, state, participants, message_count, last_message_at, last_inbound_at, customer_id, event_id, enquiry_id, extracted").single();
  if (error) throw new Error(`Could not create email thread: ${error.message}`);
  return { thread: data as ThreadRow, enquiryCreated: false, review: false };
}

async function createInboundThread(ctx: SyncContext, pm: ParsedMessage, bodyClean: string, cache: Map<string, SenderMatch>) {
  const db = ctx.db;
  const base = classifyContextBase(ctx);
  // Website form notifications carry the customer in the body / Reply-To.
  const preliminary = await classifyEmail(
    { subject: pm.subject, from_email: pm.from.email, from_name: pm.from.name, to: pm.to.map((a) => a.email), body: pm.text, received_at: pm.sentAt, headers: pm.headers },
    base, { allowAI: false },
  );
  const customerEmail = preliminary.website_form
    ? (preliminary.extracted.email ?? (pm.replyTo && !ownAddresses(ctx).includes(pm.replyTo.email) ? pm.replyTo.email : null))
    : pm.from.email;
  const m = customerEmail ? await matchSender(ctx, customerEmail, cache) : null;

  const ctxFull: ClassifyContext = {
    ...base,
    known_customer: !!m?.customerId,
    customer_has_open_event: !!m?.openEvents.length,
    customer_has_open_quote: !!m?.openQuoteEventIds.length,
    known_supplier: m?.knownSupplier,
  };
  const gmailSpam = pm.labelIds.includes("SPAM");
  let c: ClassificationResult = preliminary.website_form ? preliminary
    : await classifyEmail(
      { subject: pm.subject, from_email: pm.from.email, from_name: pm.from.name, to: pm.to.map((a) => a.email), body: pm.text, received_at: pm.sentAt, headers: pm.headers },
      ctxFull, { allowAI: gmailSettings(ctx).ai_enabled !== false },
    );
  if (gmailSpam && c.classification !== "spam") {
    c = { ...c, classification: "spam", confidence: Math.max(c.confidence, 0.9), reasons: ["Gmail filed this message as spam", ...c.reasons] };
  }
  if (preliminary.website_form && customerEmail) c.extracted.email = customerEmail;

  // Link to an event when it is unambiguous
  let eventId: string | null = null;
  if (m && (c.classification === "existing_event" || c.classification === "quote_discussion")) {
    const quoted = m.openEvents.filter((e) => m.openQuoteEventIds.includes(e.id));
    if (c.classification === "quote_discussion" && quoted.length === 1) eventId = quoted[0].id;
    else if (m.openEvents.length === 1) eventId = m.openEvents[0].id;
    else if (m.openEvents.length > 1) c.reasons.push(`Customer has ${m.openEvents.length} open events — link this conversation to the right one`);
  }

  // Junk goes straight to the Spam folder (known customers only when Gmail itself says spam)
  const gs = gmailSettings(ctx);
  const verdict = scoreSpam({
    subject: pm.subject, from_email: pm.from.email, from_name: pm.from.name, body: pm.text, headers: pm.headers,
    gmailSpam, classifiedSpam: c.classification === "spam", keywords: resolveFilter(gs).keywords, extraPhrases: gs.spam_phrases,
  });
  const toSpam = gs.spam_auto !== false && verdict.spam && (!m?.customerId || gmailSpam)
    && !["supplier", "existing_event", "quote_discussion"].includes(c.classification);

  // Create an enquiry for (probable) new event enquiries — or a Spam folder entry for junk
  let enquiryId: string | null = null;
  let enquiryCreated = false;
  const wantsEnquiry = toSpam || c.classification === "event_enquiry" || (c.classification === "needs_review" && c.best_guess === "event_enquiry");
  if (wantsEnquiry) {
    const status = toSpam ? "spam" : c.classification === "event_enquiry" && c.confidence >= AUTO_ENQUIRY_THRESHOLD ? "new" : "needs_review";
    // Don't create a duplicate if this person already has an open enquiry from the last 30 days
    const since = new Date(Date.now() - 30 * 86400000).toISOString();
    const contactEmail = c.extracted.email ?? customerEmail;
    const { data: dup } = contactEmail
      ? await db.from("enquiries").select("id").eq("organisation_id", ctx.org.id).ilike("contact_email", likeExact(contactEmail))
          .in("status", ["new", "needs_review", "contacted", "qualified", "quote_required"]).gte("received_at", since).limit(1)
      : { data: [] as { id: string }[] };
    if (dup?.length && !toSpam) {
      enquiryId = dup[0].id;
      c.reasons.push("Attached to this person's open enquiry instead of creating a duplicate");
    } else {
      // businesses that don't run events: no event type/date/guests/budget/venue, and the email's subject as the title
      const events = ctx.org.settings?.uses_events !== false;
      const x = events ? c.extracted : { ...c.extracted, event_type: null, event_date: null, guest_count: null, budget: null, venue: null };
      const who = x.name ?? contactEmail ?? pm.from.email;
      const formTitle = pm.subject?.match(/^(.{2,80}?)\s+message from\s+(.{2,80})$/i);
      // Event businesses: "Coffee Van | Canberra Girls Grammar" — what they're hiring (from the packages) and who the business is
      const hireTitle = events ? await hireEnquiryTitle(db, ctx.org.id, [pm.subject, bodyClean], x, m?.customerId ?? null) : null;
      const title = hireTitle ?? (preliminary.website_form && formTitle
        ? `${formTitle[1].trim()} — ${formTitle[2].trim()}`
        : preliminary.website_form && pm.subject
        ? pm.subject.replace(/^(new\s+)?(website\s+)?(enquiry|inquiry|form submission|submission)\s*[:\-–—]\s*/i, "").trim() || `${x.event_type ?? "Website"} enquiry`
        : x.event_type ? `${x.event_type} enquiry — ${who}` : pm.subject?.slice(0, 120) || `Enquiry from ${who}`);
      const { data: enq, error } = await db.from("enquiries").insert({
        organisation_id: ctx.org.id,
        title: title.slice(0, 200),
        customer_id: m?.customerId ?? null,
        contact_id: m?.contactId ?? null,
        contact_name: x.name, contact_email: contactEmail, contact_phone: x.phone, company: x.company,
        event_type: x.event_type, event_date: x.event_date, guest_count: x.guest_count, budget: x.budget, venue: x.venue,
        message: bodyClean.slice(0, 5000),
        source: preliminary.website_form ? "website" : "email",
        status,
        spam_reason: toSpam ? `Score ${verdict.score}: ${verdict.reasons.join("; ")}`.slice(0, 500) : null,
        classification: c.classification,
        classification_confidence: c.confidence,
        received_at: pm.sentAt,
        next_action: status === "spam" ? null : status === "new" ? "Reply to the enquiry" : "Check this email and confirm it's an enquiry",
        next_action_due: status === "spam" ? null : new Date(Math.max(Date.parse(pm.sentAt), Date.now()) + 4 * 3600000).toISOString(),
      }).select("id, number").single();
      if (error) throw new Error(`Could not create enquiry from email: ${error.message}`);
      enquiryId = enq.id;
      enquiryCreated = !toSpam;
      if (!toSpam) await db.from("notifications").insert({
        organisation_id: ctx.org.id, type: status === "new" ? "enquiry.new" : "enquiry.needs_review",
        title: status === "new" ? `New enquiry from ${who}` : `Enquiry needs review — ${who}`,
        body: bodyClean.slice(0, 140), link: `/enquiries/${enq.id}`, entity_type: "enquiry", entity_id: enq.id,
      });
      await logIntegration(ctx, {
        action: "enquiry.created", entityType: "enquiry", entityId: enq.id, enquiryId: enq.id, customerId: m?.customerId ?? null,
        summary: toSpam
          ? `Email from ${who} sent to Spam (score ${verdict.score}: ${verdict.reasons.slice(0, 2).join("; ")})`
          : `Enquiry ENQ-${enq.number} created from email — ${who} (${c.provider === "ai" ? "AI" : "rules"}: ${c.classification.replace("_", " ")} ${Math.round(c.confidence * 100)}%)`,
        metadata: { reasons: c.reasons, spam: toSpam ? verdict : undefined },
      });
    }
  }

  const { data, error } = await db.from("email_threads").insert({
    organisation_id: ctx.org.id, integration_id: ctx.integration.id, gmail_thread_id: pm.threadId, subject: pm.subject,
    customer_id: m?.customerId ?? null, event_id: eventId, enquiry_id: enquiryId,
    classification: c.classification, classification_confidence: c.confidence, classified_by: c.provider,
    classification_reasons: c.reasons.slice(0, 8),
    extracted: { ...c.extracted, website_form: !!c.website_form, best_guess: c.best_guess ?? null },
    state: c.classification === "spam" || toSpam ? "closed" : "open", participants: [], message_count: 0,
  }).select("id, subject, classification, state, participants, message_count, last_message_at, last_inbound_at, customer_id, event_id, enquiry_id, extracted").single();
  if (error) throw new Error(`Could not create email thread: ${error.message}`);

  if (!enquiryCreated) {
    await logIntegration(ctx, {
      action: "email.classified", entityType: "email_thread", entityId: data.id, customerId: m?.customerId ?? null, eventId, enquiryId,
      summary: `Email from ${pm.from.name ?? pm.from.email} filed as ${c.classification.replace("_", " ")} (${Math.round(c.confidence * 100)}%)`,
      metadata: { reasons: c.reasons, provider: c.provider },
    });
  }
  return { thread: data as ThreadRow, enquiryCreated, review: c.classification === "needs_review" };
}


/** Match a bounce notice to the quote email it's about (same Gmail thread, else a recent send to that address). */
async function recordQuoteBounce(ctx: SyncContext, gmailThreadId: string, b: import("@/lib/integrations/gmail-bounce").Bounce): Promise<string | null> {
  const db = ctx.db;
  const cols = "id, email, status, quote_id, send_id";
  let { data: rows } = await db.from("email_send_recipients").select(cols)
    .eq("organisation_id", ctx.org.id).eq("channel", "gmail").eq("gmail_thread_id", gmailThreadId);
  if (!rows?.length && b.addresses.length) {
    const since = new Date(Date.now() - 14 * 86400_000).toISOString();
    ({ data: rows } = await db.from("email_send_recipients").select(cols)
      .eq("organisation_id", ctx.org.id).eq("channel", "gmail").in("email", b.addresses).gte("created_at", since)
      .order("created_at", { ascending: false }).limit(1));
  }
  const r = rows?.[0] as { id: string; email: string; status: string; quote_id: string | null } | undefined;
  if (!r) return null;
  if (b.kind === "delayed" && r.status === "bounced") return `Delivery delay notice for ${r.email} (already bounced)`;
  await db.from("email_send_recipients").update({ status: b.kind, status_at: new Date().toISOString(), error: b.reason || null }).eq("id", r.id);
  if (b.kind === "bounced" && r.quote_id) {
    const { data: q } = await db.from("quotes").select("number, event_id").eq("id", r.quote_id).maybeSingle();
    if (q) {
      await db.from("notifications").insert({
        organisation_id: ctx.org.id, type: "quote.bounced", title: `Quote Q-${q.number} didn't reach ${r.email}`,
        body: b.reason || "The email bounced. Check the address and send it again.", link: `/quotes/${r.quote_id}`, entity_type: "quote", entity_id: r.quote_id,
      });
    }
  }
  return `${b.kind === "bounced" ? "Bounce" : "Delivery delay"} notice for ${r.email} — recorded on the quote`;
}


/** Save a "client wants their details changed" suggestion on the thread, and tell the team. */
async function spotDetailChange(ctx: SyncContext, threadId: string, customerId: string, pm: ParsedMessage, body: string) {
  const db = ctx.db;
  const [{ data: t }, { data: c }] = await Promise.all([
    db.from("email_threads").select("extracted").eq("id", threadId).maybeSingle(),
    db.from("customers").select("name, email, phone, address, company").eq("id", customerId).eq("organisation_id", ctx.org.id).maybeSingle(),
  ]);
  if (!c) return;
  const ex = (t?.extracted ?? {}) as Record<string, unknown>;
  const prev = ex.detail_update as DetailUpdate | undefined;
  const dismissed = Array.isArray(ex.detail_dismissed) ? (ex.detail_dismissed as string[]) : [];
  if (prev?.message_id === pm.gmailId || dismissed.includes(pm.gmailId)) return;
  const found = await extractDetailChange(body, c);
  if (!found) return;
  const update: DetailUpdate = { fields: found.fields, message_id: pm.gmailId, from: pm.from.name ?? pm.from.email, at: pm.sentAt, quote: found.quote };
  await db.from("email_threads").update({ extracted: { ...ex, detail_update: update } }).eq("id", threadId);
  const what = (Object.keys(found.fields) as DetailField[]).map((f) => DETAIL_LABEL[f].toLowerCase()).join(", ");
  await db.from("notifications").insert({
    organisation_id: ctx.org.id, type: "customer.details_change", title: `${c.name} asked to update their ${what}`,
    body: found.quote ?? "Check the suggested change and apply it.", link: `/clients/${customerId}`, entity_type: "customer", entity_id: customerId,
  });
  await logIntegration(ctx, { action: "customer.details_change_spotted", entityType: "email_thread", entityId: threadId, customerId,
    summary: `Spotted a request from ${update.from} to update ${what} — waiting for someone to apply it` });
}


const WEBMAIL = /^(gmail|googlemail|outlook|hotmail|live|msn|yahoo|ymail|icloud|me|mac|bigpond|optusnet|iinet|internode|tpg|westnet|aol|proton|protonmail)\./i;
const domainOf = (e: string) => e.split("@")[1]?.toLowerCase() ?? "";

/**
 * People in a client's email to a job (sender, To and Cc) who aren't on the job yet:
 *   – already a contact of the client → added to the job
 *   – new address at the client's own organisation (same email domain, not Gmail/Outlook etc.) → saved as a contact and added
 *   – anyone else (another company, a personal address) → not added; the team is told so they can decide
 */
async function addCcPeople(ctx: SyncContext, eventId: string, customerId: string, pm: ParsedMessage, own: string[], seenBefore: string[]) {
  const db = ctx.db;
  const people = [pm.from, ...pm.to, ...pm.cc].filter((a): a is NonNullable<typeof a> => !!a?.email)
    .map((a) => ({ email: a.email.trim().toLowerCase(), name: a.name?.trim() || null }))
    .filter((a, i, all) => !own.includes(a.email) && all.findIndex((b) => b.email === a.email) === i);
  if (people.length < 2 && !pm.cc.length) return; // just the usual sender — nothing new
  const [{ data: cust }, { data: contacts }, { data: links }, { data: ev }] = await Promise.all([
    db.from("customers").select("name, email").eq("id", customerId).eq("organisation_id", ctx.org.id).maybeSingle(),
    db.from("contacts").select("id, email").eq("organisation_id", ctx.org.id).eq("customer_id", customerId),
    db.from("event_contacts").select("contact_id").eq("organisation_id", ctx.org.id).eq("event_id", eventId),
    db.from("events").select("name").eq("id", eventId).maybeSingle(),
  ]);
  if (!cust) return;
  const list = (contacts ?? []) as { id: string; email: string | null }[];
  const onJob = new Set(((links ?? []) as { contact_id: string }[]).map((l) => l.contact_id));
  const domains = new Set([cust.email, ...list.map((c) => c.email)].filter((e): e is string => !!e).map(domainOf).filter((d) => d && !WEBMAIL.test(d)));
  const added: string[] = [], outsiders: string[] = [];
  for (const p of people) {
    let contact = list.find((c) => c.email?.toLowerCase() === p.email);
    if (!contact) {
      if (!domains.has(domainOf(p.email))) { if (p.email !== pm.from.email.toLowerCase() && !seenBefore.map((x) => x.toLowerCase()).includes(p.email)) outsiders.push(p.name ? `${p.name} (${p.email})` : p.email); continue; }
      const [first, ...rest] = (p.name ?? p.email.split("@")[0].replace(/[._-]+/g, " ")).split(/\s+/);
      const { data: c, error } = await db.from("contacts").insert({
        organisation_id: ctx.org.id, customer_id: customerId, first_name: (first || p.email).slice(0, 100), last_name: rest.join(" ").slice(0, 100) || null,
        email: p.email, is_primary: false, created_by: ctx.actorId,
      }).select("id, email").single();
      if (error || !c) continue;
      contact = c as { id: string; email: string };
      list.push(contact);
    }
    if (onJob.has(contact.id)) continue;
    const { error } = await db.from("event_contacts").upsert({ organisation_id: ctx.org.id, event_id: eventId, contact_id: contact.id }, { onConflict: "event_id,contact_id", ignoreDuplicates: true });
    if (!error) { onJob.add(contact.id); added.push(p.name ?? p.email); }
  }
  const job = ev?.name ?? "the job";
  if (added.length) {
    await logIntegration(ctx, { action: "event.person_added", entityType: "event", entityId: eventId, eventId, customerId,
      summary: `Added ${added.join(", ")} to ${job} — included in ${pm.from.name ?? pm.from.email}'s email` });
    await db.from("notifications").insert({ organisation_id: ctx.org.id, type: "event.person_added", title: `${added.join(", ")} added to ${job}`,
      body: `${pm.from.name ?? pm.from.email} included them in an email, so they'll get the updates too. Take them off the job if they shouldn't.`,
      link: `/events/${eventId}`, entity_type: "event", entity_id: eventId });
  }
  if (outsiders.length) {
    await db.from("notifications").insert({ organisation_id: ctx.org.id, type: "event.cc_outsider", title: `${outsiders.length === 1 ? "Someone" : `${outsiders.length} people`} outside ${cust.name} copied in on ${job}`,
      body: `${outsiders.join(", ")} — not added to the job. Add them from the job page if they should get quotes and updates.`,
      link: `/events/${eventId}`, entity_type: "event", entity_id: eventId });
  }
}

/** "Coffee Van | Canberra Girls Grammar" for an event enquiry; null when the business has no packages to hire. */
export async function hireEnquiryTitle(db: SupabaseClient, orgId: string, texts: (string | null | undefined)[],
  x: { company?: string | null; venue?: string | null; event_type?: string | null; name?: string | null }, customerId: string | null): Promise<string | null> {
  try {
    const { data: pk } = await db.from("service_packages").select("name, rules").eq("organisation_id", orgId).eq("active", true);
    const labels = ((pk ?? []) as { name: string; rules: { calendar_label?: string } | null }[]).map((p) => p.rules?.calendar_label?.trim() || p.name);
    if (!labels.length) return null;
    const { data: c } = customerId ? await db.from("customers").select("name, kind").eq("id", customerId).maybeSingle() : { data: null };
    const { enquiryTitle, hiringFrom } = await import("@/lib/enquiries/title");
    return enquiryTitle({ hiring: hiringFrom(texts, labels), company: x.company, customer: (c as { name: string; kind: string } | null) ?? null, venue: x.venue, eventType: x.event_type, person: x.name });
  } catch { return null; }
}
