import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * The morning email: every enquiry and customer conversation waiting on a reply, so nothing sits unanswered in
 * Gmail. Sent once a day (the daily sync run) to each business's owners and admins, only when there's something
 * to answer. Also a notification in the app. Conversations where the last message was a calendar response,
 * receipt or auto reply aren't "Needs reply" (lib/integrations/auto-mail.ts), so they aren't listed.
 */
const ASKS = ["event_enquiry", "quote_discussion", "existing_event", "needs_review"];
type Thread = { id: string; subject: string | null; classification: string; enquiry_id: string | null; event_id: string | null; customer_id: string | null; last_inbound_at: string; participants: string[] | null };
type Enq = { id: string; number: number; title: string | null; status: string; contact_name: string | null; contact_email: string | null; received_at: string; source: string | null };

export interface DigestItem { title: string; who: string; when: string; link: string; kind: "new" | "waiting" }

/** What goes in the email (pure apart from the reads). */
export async function unansweredFor(db: SupabaseClient, orgId: string, opts: { tz: string; now?: number; contactEmail?: string | null }): Promise<DigestItem[]> {
  const now = opts.now ?? Date.now();
  const since = new Date(now - 30 * 86_400_000).toISOString();
  const quiet = new Date(now - 60 * 60_000).toISOString();   // give the team an hour before it counts as waiting
  const [{ data: th }, { data: en }] = await Promise.all([
    db.from("email_threads").select("id, subject, classification, enquiry_id, event_id, customer_id, last_inbound_at, participants")
      .eq("organisation_id", orgId).eq("state", "needs_reply").in("classification", ASKS).gte("last_inbound_at", since).lte("last_inbound_at", quiet)
      .order("last_inbound_at", { ascending: true }).limit(100),
    db.from("enquiries").select("id, number, title, status, contact_name, contact_email, received_at, source")
      .eq("organisation_id", orgId).in("status", ["new", "needs_review"]).gte("received_at", since).lte("received_at", quiet)
      .order("received_at", { ascending: true }).limit(100),
  ]);
  const threads = (th ?? []) as Thread[];
  const enquiries = (en ?? []) as Enq[];
  const enqById = new Map(enquiries.map((e) => [e.id, e]));
  const day = (iso: string) => new Intl.DateTimeFormat("en-AU", { timeZone: opts.tz, weekday: "short", day: "numeric", month: "short" }).format(new Date(iso));
  const own = (opts.contactEmail ?? "").toLowerCase();
  const items: DigestItem[] = [];
  const listed = new Set<string>();
  for (const t of threads) {
    const e = t.enquiry_id ? enqById.get(t.enquiry_id) : undefined;
    const isNew = !!e || t.classification === "event_enquiry" || t.classification === "needs_review";
    const who = e ? [e.contact_name, e.contact_email].filter(Boolean).join(" · ") : (t.participants ?? []).filter((p) => p.toLowerCase() !== own).slice(0, 2).join(", ");
    items.push({
      title: e ? `ENQ-${e.number} ${e.title ?? t.subject ?? ""}`.trim() : t.subject ?? "(no subject)",
      who, when: day(t.last_inbound_at), kind: e && (e.status === "new" || e.status === "needs_review") ? "new" : isNew && !t.event_id ? "new" : "waiting",
      link: t.event_id ? `/events/${t.event_id}?tab=communication` : t.enquiry_id ? `/enquiries/${t.enquiry_id}` : t.customer_id ? `/clients/${t.customer_id}` : "/enquiries",
    });
    if (t.enquiry_id) listed.add(t.enquiry_id);
  }
  // new enquiries with nothing in the inbox (e.g. typed in, or a form that didn't come by email)
  for (const e of enquiries) {
    if (listed.has(e.id)) continue;
    items.push({ title: `ENQ-${e.number} ${e.title ?? ""}`.trim(), who: [e.contact_name, e.contact_email].filter(Boolean).join(" · "), when: day(e.received_at), link: `/enquiries/${e.id}`, kind: "new" });
  }
  return items;
}

export async function runUnansweredDigest(db: SupabaseClient) {
  const out: Record<string, number | string> = {};
  const { emailConfigured, sendEmail } = await import("@/lib/email/send");
  const { appBaseUrl } = await import("@/lib/integrations/registry");
  const { data: mail } = await db.from("integrations").select("organisation_id").in("provider", ["gmail", "gmail2"]).in("status", ["connected", "syncing", "error"]);
  const orgIds = [...new Set(((mail ?? []) as { organisation_id: string }[]).map((m) => m.organisation_id))];
  for (const orgId of orgIds) {
    try {
      const { data: org } = await db.from("organisations").select("id, name, timezone, contact_email").eq("id", orgId).maybeSingle();
      if (!org) continue;
      const tz = (org.timezone as string | null) || "Australia/Sydney";
      // once a day
      const { data: sent } = await db.from("notifications").select("id").eq("organisation_id", orgId).eq("type", "inbox.unanswered").gte("created_at", new Date(Date.now() - 20 * 3600_000).toISOString()).limit(1);
      if (sent?.length) { out[org.name as string] = "already sent today"; continue; }
      const items = await unansweredFor(db, orgId, { tz, contactEmail: org.contact_email as string | null });
      if (!items.length) { out[org.name as string] = 0; continue; }
      const fresh = items.filter((i) => i.kind === "new"), waiting = items.filter((i) => i.kind === "waiting");
      const title = `${items.length} email${items.length === 1 ? "" : "s"} waiting on a reply`;
      await db.from("notifications").insert({ organisation_id: orgId, type: "inbox.unanswered", title, body: `${fresh.length} new enquir${fresh.length === 1 ? "y" : "ies"}, ${waiting.length} customer${waiting.length === 1 ? "" : "s"} waiting`, link: "/enquiries" }).then(() => null, () => null);
      if (!emailConfigured()) { out[org.name as string] = items.length; continue; }
      const { data: people } = await db.from("organisation_users").select("role, user:users!organisation_users_user_id_fkey(email)").eq("organisation_id", orgId).eq("status", "active").in("role", ["owner", "admin"]);
      const to = [...new Set([...((people ?? []) as unknown as { user: { email: string | null } | null }[]).map((p) => p.user?.email?.trim().toLowerCase()).filter((x): x is string => !!x)])];
      if (!to.length && org.contact_email) to.push(String(org.contact_email));
      const base = appBaseUrl();
      const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
      const block = (label: string, list: DigestItem[]) => !list.length ? { html: "", text: "" } : {
        html: `<h3 style="margin:20px 0 6px;font-size:15px">${esc(label)} (${list.length})</h3><ul style="margin:0;padding-left:18px">${list.map((i) => `<li style="margin:0 0 8px"><a href="${base}${i.link}">${esc(i.title)}</a><br><span style="color:#555">${esc(i.who)}${i.who ? " · " : ""}${esc(i.when)}</span></li>`).join("")}</ul>`,
        text: `${label} (${list.length})\n${list.map((i) => `- ${i.title} — ${i.who} — ${i.when}\n  ${base}${i.link}`).join("\n")}\n`,
      };
      const a = block("New enquiries — no reply yet", fresh), b = block("Customers waiting on a reply", waiting);
      for (const addr of to) {
        await sendEmail({
          to: addr, fromName: "EventureOS", subject: `${org.name}: ${title}`,
          text: `Good morning — these are waiting on a reply in ${org.name}'s inbox (oldest first):\n\n${a.text}\n${b.text}\nOpen enquiries: ${base}/enquiries\n\nAnswered by phone? Open it and mark it done so it drops off this list.`,
          html: `<div style="font-family:system-ui,Segoe UI,Arial,sans-serif;font-size:14px;line-height:1.45;color:#111"><p>Good morning — these are waiting on a reply in ${esc(String(org.name))}'s inbox (oldest first).</p>${a.html}${b.html}<p style="margin-top:20px"><a href="${base}/enquiries">Open enquiries</a></p><p style="color:#666;font-size:12px">Answered by phone? Open it and mark it done so it drops off this list.</p></div>`,
        });
      }
      out[org.name as string] = items.length;
    } catch (e) { out[orgId] = e instanceof Error ? e.message : String(e); }
  }
  return out;
}
