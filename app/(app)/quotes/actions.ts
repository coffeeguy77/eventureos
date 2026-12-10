"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireOrg } from "@/lib/context";
import { actorName, logActivity } from "@/lib/activity";
import { fmtDate, money, todayISO } from "@/lib/format";
import type { QuoteStatus } from "@/lib/types";
import { isDaily, needsTimes, priceJob, servesForPeople, type PackageRules } from "@/lib/pricing/engine";
import { cleanDetails, servesLine, staffLine } from "@/lib/quotes/line-helpers";
import { withHireDays } from "@/lib/events/days";
import { xeroLinesToQuoteLines, type XeroLine } from "@/lib/quotes/xero-import";
import { loadMatchContext } from "@/lib/quotes/history";
import { quoteExpiryFor } from "@/lib/quotes/late";
import type {
  ActionResult, HeaderPatch, ItemPatch, QItem, QSection, QuoteDoc, QuoteSnapshotData, SectionPatch,
} from "@/components/quotes/types";

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ITEM_COLS = "id, section_id, name, description, quantity, unit, unit_price, tax_rate, discount_percent, discount_amount, is_optional, is_package, image_url, position, service_id, details";
const SECTION_COLS = "id, title, description, position, is_optional";

class UserError extends Error {}
function fail(msg: string): never { throw new UserError(msg); }

/** Run an action body, turning any failure into a plain-English result the UI can show. */
async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, error: friendly(msg) };
  }
}

function friendly(msg: string) {
  if (/row-level security|permission denied/i.test(msg)) return "You don't have permission to do that.";
  if (/numeric field overflow/i.test(msg)) return "That number is too large.";
  if (/Failed to fetch|fetch failed|network/i.test(msg)) return "Couldn't reach the server. Check your connection and try again.";
  return msg;
}

function assertId(id: string, what = "record") {
  if (!UUID.test(id)) fail(`That ${what} link isn't valid.`);
}

interface QuoteHead {
  id: string; number: number; title: string; event_id: string; customer_id: string; status: QuoteStatus;
  expiry_date: string | null; notes: string | null; terms: string | null; current_version_id: string | null;
  has_unpublished_changes: boolean;
  discount_type: "percent" | "amount" | null; discount_value: number; discount_label: string | null;
}

async function loadQuote(supabase: SupabaseClient, orgId: string, quoteId: string): Promise<QuoteHead> {
  assertId(quoteId, "quote");
  const { data, error } = await supabase
    .from("quotes")
    .select("id, number, title, event_id, customer_id, status, expiry_date, notes, terms, current_version_id, has_unpublished_changes, discount_type, discount_value, discount_label")
    .eq("id", quoteId).eq("organisation_id", orgId).maybeSingle();
  if (error) fail(`Couldn't load the quote: ${error.message}`);
  if (!data) fail("That quote no longer exists, or you don't have access to it.");
  return data as QuoteHead;
}

function assertEditable(q: QuoteHead) {
  if (q.status === "accepted") fail(`Quote Q-${q.number} has been accepted and is locked. Duplicate it to make changes.`);
}

function refresh(q: { id: string; event_id: string }) {
  revalidatePath("/quotes");
  revalidatePath(`/quotes/${q.id}`);
  revalidatePath(`/events/${q.event_id}`);
  revalidatePath("/dashboard");
}

const clean = (v: unknown, max: number) => {
  const s = String(v ?? "").trim();
  return s ? s.slice(0, max) : null;
};

function checkNumber(v: unknown, label: string, min: number, max: number) {
  const n = Number(v);
  if (!Number.isFinite(n)) fail(`${label} must be a number.`);
  if (n < min || n > max) fail(`${label} must be between ${min.toLocaleString("en-AU")} and ${max.toLocaleString("en-AU")}.`);
  return Math.round(n * 100) / 100;
}

function checkImageUrl(v: unknown) {
  const s = clean(v, 2000);
  if (!s) return null;
  try {
    const u = new URL(s);
    if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error();
  } catch {
    fail("The image link must be a full web address starting with https://");
  }
  return s;
}

const itemName = (n: string | null | undefined) => (n && n.trim() ? `‘${n.trim()}’` : "a blank line item");

// ---------------------------------------------------------------------------
// create / duplicate
// ---------------------------------------------------------------------------

export async function createQuoteForEvent(eventId: string): Promise<ActionResult<never>> {
  let newId: string | null = null;
  const res = await run(async () => {
    assertId(eventId, "event");
    const { supabase, org, user, profile } = await requireOrg();
    const { data: ev, error } = await supabase.from("events").select("id, number, name, customer_id, status, enquiry_id, event_date")
      .eq("id", eventId).eq("organisation_id", org.id).maybeSingle();
    if (error) fail(`Couldn't load the event: ${error.message}`);
    if (!ev) fail("That event no longer exists, or you don't have access to it.");
    if (ev!.status === "cancelled") fail("This event is cancelled. Reopen it before creating a quote.");

    const today = todayISO(org.timezone);
    const { data: q, error: qErr } = await supabase.from("quotes").insert({
      organisation_id: org.id, event_id: ev!.id, customer_id: ev!.customer_id, title: ev!.name,
      status: "draft", issue_date: today, expiry_date: quoteExpiryFor(today, (ev!.event_date as string | null) ?? null), created_by: user.id,
    }).select("id, number, event_id").single();
    if (qErr) fail(`Couldn't create the quote: ${qErr.message}`);

    const { error: sErr } = await supabase.from("quote_sections").insert({
      organisation_id: org.id, quote_id: q!.id, title: "Services", position: 0,
    });
    if (sErr) fail(`The quote was created but its first section couldn't be added: ${sErr.message}`);

    await logActivity(supabase, {
      orgId: org.id, actorId: user.id, action: "quote.created", entityType: "quote", entityId: q!.id,
      eventId: ev!.id, customerId: ev!.customer_id, enquiryId: ev!.enquiry_id,
      summary: `${actorName(profile)} created Quote Q-${q!.number} for EV-${ev!.number}`,
    });
    refresh(q!);
    newId = q!.id;
  });
  if (!res.ok) return res;
  redirect(`/quotes/${newId}`);
}

export async function duplicateQuote(quoteId: string): Promise<ActionResult<never>> {
  let newId: string | null = null;
  const res = await run(async () => {
    const { supabase, org, user, profile } = await requireOrg();
    const q = await loadQuote(supabase, org.id, quoteId);
    const today = todayISO(org.timezone);
    const { data: qev } = q.event_id ? await supabase.from("events").select("event_date").eq("id", q.event_id).maybeSingle() : { data: null };
    const { data, error } = await supabase.rpc("duplicate_quote", { p_quote_id: q.id, p_expiry: quoteExpiryFor(today, (qev?.event_date as string | null) ?? null) });
    if (error) fail(`Couldn't duplicate the quote: ${error.message}`);
    const { data: nq, error: nErr } = await supabase.from("quotes").select("id, number, event_id").eq("id", data as string).single();
    if (nErr) fail(`The copy was made but couldn't be opened: ${nErr.message}`);
    await logActivity(supabase, {
      orgId: org.id, actorId: user.id, action: "quote.duplicated", entityType: "quote", entityId: nq!.id,
      eventId: q.event_id, customerId: q.customer_id,
      summary: `${actorName(profile)} duplicated Quote Q-${q.number} as Q-${nq!.number}`,
      metadata: { source_quote_id: q.id },
    });
    refresh(q);
    revalidatePath(`/quotes/${nq!.id}`);
    newId = nq!.id;
  });
  if (!res.ok) return res;
  redirect(`/quotes/${newId}`);
}

/** Delete a quote (tests, mistakes, a replaced quote). Its live invoices must be deleted or voided first. */
export async function deleteQuote(quoteId: string): Promise<ActionResult<never>> {
  let back = "/quotes";
  const res = await run(async () => {
    const { supabase, org, user, profile, role } = await requireOrg();
    if (!["owner", "admin", "manager"].includes(role)) fail("Only owners, admins and managers can delete quotes.");
    const q = await loadQuote(supabase, org.id, quoteId);
    const { data: docs } = await supabase.from("documents").select("storage_path").eq("organisation_id", org.id).eq("quote_id", q.id);
    const { error } = await supabase.rpc("delete_quote", { p_org: org.id, p_quote_id: q.id });
    if (error) fail(/delete_quote/.test(error.message) ? "Run the 0047 database update in Supabase first." : error.message);
    const paths = (docs ?? []).map((d) => d.storage_path as string | null).filter((x): x is string => !!x && x.startsWith(`${org.id}/`));
    if (paths.length) await supabase.storage.from("documents").remove(paths).catch(() => undefined);
    await logActivity(supabase, {
      orgId: org.id, actorId: user.id, action: "quote.deleted", entityType: "event", entityId: q.event_id, eventId: q.event_id, customerId: q.customer_id,
      summary: `${actorName(profile)} deleted Quote Q-${q.number} “${q.title}”`,
    });
    refresh(q);
    back = `/events/${q.event_id}?tab=quote`;
  });
  if (!res.ok) return res;
  redirect(back);
}

// ---------------------------------------------------------------------------
// header, notes, terms
// ---------------------------------------------------------------------------

export async function updateQuoteHeader(quoteId: string, patch: HeaderPatch): Promise<ActionResult> {
  return run(async () => {
    const { supabase, org, user, profile } = await requireOrg();
    const q = await loadQuote(supabase, org.id, quoteId);
    assertEditable(q);

    const next: Record<string, unknown> = {};
    const changes: Record<string, [unknown, unknown]> = {};
    if ("title" in patch) {
      const t = clean(patch.title, 200);
      if (!t) fail("Give the quote a title.");
      if (t !== q.title) { next.title = t; changes.title = [q.title, t]; }
    }
    if ("expiry_date" in patch) {
      const d = clean(patch.expiry_date, 10);
      if (d && !/^\d{4}-\d{2}-\d{2}$/.test(d)) fail("Expiry date isn't a valid date.");
      if (d && d < todayISO(org.timezone)) fail("The expiry date can't be in the past.");
      if (d !== q.expiry_date) { next.expiry_date = d; changes["expiry date"] = [fmtDate(q.expiry_date), fmtDate(d)]; }
    }
    for (const col of ["notes", "terms"] as const) {
      if (col in patch) {
        const v = clean(patch[col], 20000);
        if (v !== q[col]) { next[col] = v; changes[col === "notes" ? "notes" : "terms & conditions"] = [q[col] ? "previous text" : null, v ? "updated" : null]; }
      }
    }
    if ("discount_type" in patch || "discount_value" in patch || "discount_label" in patch) {
      const type = "discount_type" in patch ? (patch.discount_type === "percent" || patch.discount_type === "amount" ? patch.discount_type : null) : q.discount_type;
      const value = "discount_value" in patch ? checkNumber(patch.discount_value, "Discount", 0, type === "percent" ? 100 : 10_000_000) : Number(q.discount_value);
      const label = "discount_label" in patch ? clean(patch.discount_label, 80) : q.discount_label;
      const show = (t: string | null, v: number) => (!t || !v ? "none" : t === "percent" ? `${v}%` : money(v, org.currency));
      if (type !== q.discount_type || value !== Number(q.discount_value) || label !== q.discount_label) {
        next.discount_type = type; next.discount_value = type ? value : 0; next.discount_label = label;
        changes["quote discount"] = [show(q.discount_type, Number(q.discount_value)), show(type, type ? value : 0)];
      }
    }
    if (!Object.keys(next).length) return null;

    const { error } = await supabase.from("quotes").update(next).eq("id", q.id).eq("organisation_id", org.id);
    if (error) fail(`Couldn't save the quote: ${error.message}`);
    await logActivity(supabase, {
      orgId: org.id, actorId: user.id, action: "quote.updated", entityType: "quote", entityId: q.id,
      eventId: q.event_id, customerId: q.customer_id,
      summary: `${actorName(profile)} changed ${Object.keys(changes).join(", ")} on Quote Q-${q.number}`,
      changes,
    });
    refresh(q);
    return null;
  });
}

// ---------------------------------------------------------------------------
// sections
// ---------------------------------------------------------------------------

async function loadSection(supabase: SupabaseClient, orgId: string, sectionId: string) {
  assertId(sectionId, "section");
  const { data, error } = await supabase.from("quote_sections").select(`${SECTION_COLS}, quote_id`)
    .eq("id", sectionId).eq("organisation_id", orgId).maybeSingle();
  if (error) fail(`Couldn't load the section: ${error.message}`);
  if (!data) fail("That section no longer exists. Refresh the page.");
  return data as QSection & { quote_id: string };
}

export async function addSection(quoteId: string, title?: string): Promise<ActionResult<QSection>> {
  return run(async () => {
    const { supabase, org, user, profile } = await requireOrg();
    const q = await loadQuote(supabase, org.id, quoteId);
    assertEditable(q);
    const name = clean(title, 120) ?? "New section";
    const { data: last } = await supabase.from("quote_sections").select("position").eq("quote_id", q.id)
      .order("position", { ascending: false }).limit(1).maybeSingle();
    const { data, error } = await supabase.from("quote_sections").insert({
      organisation_id: org.id, quote_id: q.id, title: name, position: (last?.position ?? -1) + 1,
    }).select(SECTION_COLS).single();
    if (error) fail(`Couldn't add the section: ${error.message}`);
    await logActivity(supabase, {
      orgId: org.id, actorId: user.id, action: "quote.section_added", entityType: "quote", entityId: q.id,
      eventId: q.event_id, customerId: q.customer_id,
      summary: `${actorName(profile)} added section ‘${name}’ to Quote Q-${q.number}`,
    });
    refresh(q);
    return data as QSection;
  });
}

export async function updateSection(sectionId: string, patch: SectionPatch): Promise<ActionResult> {
  return run(async () => {
    const { supabase, org, user, profile } = await requireOrg();
    const s = await loadSection(supabase, org.id, sectionId);
    const q = await loadQuote(supabase, org.id, s.quote_id);
    assertEditable(q);
    const next: Record<string, unknown> = {};
    const changes: Record<string, [unknown, unknown]> = {};
    if ("title" in patch) {
      const t = clean(patch.title, 120);
      if (!t) fail("Give the section a name.");
      if (t !== s.title) { next.title = t; changes.name = [s.title, t]; }
    }
    if ("description" in patch) {
      const d = clean(patch.description, 2000);
      if (d !== s.description) { next.description = d; changes.description = [s.description ? "previous text" : null, d ? "updated" : null]; }
    }
    if ("is_optional" in patch && !!patch.is_optional !== s.is_optional) {
      next.is_optional = !!patch.is_optional;
      changes.optional = [s.is_optional ? "Yes" : "No", patch.is_optional ? "Yes" : "No"];
    }
    if (!Object.keys(next).length) return null;
    const { error } = await supabase.from("quote_sections").update(next).eq("id", s.id).eq("organisation_id", org.id);
    if (error) fail(`Couldn't save the section: ${error.message}`);
    const what = "is_optional" in next
      ? next.is_optional ? `marked section ‘${s.title}’ optional` : `made section ‘${s.title}’ required`
      : "title" in next ? `renamed section ‘${s.title}’ to ‘${next.title}’` : `updated section ‘${s.title}’`;
    await logActivity(supabase, {
      orgId: org.id, actorId: user.id, action: "quote.section_updated", entityType: "quote", entityId: q.id,
      eventId: q.event_id, customerId: q.customer_id,
      summary: `${actorName(profile)} ${what} on Quote Q-${q.number}`, changes,
    });
    refresh(q);
    return null;
  });
}

export async function deleteSection(sectionId: string): Promise<ActionResult> {
  return run(async () => {
    const { supabase, org, user, profile } = await requireOrg();
    const s = await loadSection(supabase, org.id, sectionId);
    const q = await loadQuote(supabase, org.id, s.quote_id);
    assertEditable(q);
    const { count } = await supabase.from("quote_sections").select("id", { count: "exact", head: true }).eq("quote_id", q.id);
    if ((count ?? 0) <= 1) fail("A quote needs at least one section. Rename this one instead.");
    const { count: items } = await supabase.from("quote_items").select("id", { count: "exact", head: true }).eq("section_id", s.id);
    const { error } = await supabase.from("quote_sections").delete().eq("id", s.id).eq("organisation_id", org.id);
    if (error) fail(`Couldn't delete the section: ${error.message}`);
    await logActivity(supabase, {
      orgId: org.id, actorId: user.id, action: "quote.section_removed", entityType: "quote", entityId: q.id,
      eventId: q.event_id, customerId: q.customer_id,
      summary: `${actorName(profile)} removed section ‘${s.title}’${items ? ` and its ${items} item${items === 1 ? "" : "s"}` : ""} from Quote Q-${q.number}`,
    });
    refresh(q);
    return null;
  });
}

export async function moveSection(sectionId: string, dir: -1 | 1): Promise<ActionResult<{ id: string; position: number }[]>> {
  return run(async () => {
    const { supabase, org, user, profile } = await requireOrg();
    const s = await loadSection(supabase, org.id, sectionId);
    const q = await loadQuote(supabase, org.id, s.quote_id);
    assertEditable(q);
    const { data, error } = await supabase.from("quote_sections").select("id, title, position").eq("quote_id", q.id)
      .order("position").order("created_at");
    if (error) fail(`Couldn't reorder: ${error.message}`);
    const order = await reorder(supabase, "quote_sections", data ?? [], s.id, dir);
    if (order) {
      await logActivity(supabase, {
        orgId: org.id, actorId: user.id, action: "quote.section_moved", entityType: "quote", entityId: q.id,
        eventId: q.event_id, customerId: q.customer_id,
        summary: `${actorName(profile)} moved section ‘${s.title}’ ${dir < 0 ? "up" : "down"} on Quote Q-${q.number}`,
      });
      refresh(q);
    }
    return order ?? (data ?? []).map((r) => ({ id: r.id, position: r.position }));
  });
}

/** Move one row up/down among its siblings and renumber positions 0..n-1. Returns the new order, or null if unchanged. */
async function reorder(supabase: SupabaseClient, table: "quote_sections" | "quote_items",
  rows: { id: string; position: number }[], id: string, dir: -1 | 1) {
  const ids = rows.map((r) => r.id);
  const i = ids.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= ids.length) return null;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  const current = new Map(rows.map((r) => [r.id, r.position]));
  const updates = ids.map((rid, pos) => ({ id: rid, position: pos })).filter((u) => current.get(u.id) !== u.position);
  const results = await Promise.all(updates.map((u) => supabase.from(table).update({ position: u.position }).eq("id", u.id)));
  const bad = results.find((r) => r.error);
  if (bad?.error) fail(`Couldn't reorder: ${bad.error.message}`);
  return ids.map((rid, pos) => ({ id: rid, position: pos }));
}

// ---------------------------------------------------------------------------
// line items
// ---------------------------------------------------------------------------

function validateItemPatch(patch: ItemPatch) {
  const next: Record<string, unknown> = {};
  if ("name" in patch) next.name = String(patch.name ?? "").trim().slice(0, 200);
  if ("description" in patch) next.description = clean(patch.description, 4000);
  if ("unit" in patch) next.unit = clean(patch.unit, 40);
  if ("quantity" in patch) next.quantity = checkNumber(patch.quantity, "Quantity", 0, 1_000_000);
  if ("unit_price" in patch) next.unit_price = checkNumber(patch.unit_price, "Unit price", -10_000_000, 10_000_000);
  if ("tax_rate" in patch) next.tax_rate = checkNumber(patch.tax_rate, "Tax rate", 0, 100);
  if ("discount_percent" in patch) next.discount_percent = checkNumber(patch.discount_percent, "Discount", 0, 100);
  if ("discount_amount" in patch) next.discount_amount = checkNumber(patch.discount_amount, "Discount", 0, 10_000_000);
  if ("is_optional" in patch) next.is_optional = !!patch.is_optional;
  if ("is_package" in patch) next.is_package = !!patch.is_package;
  if ("image_url" in patch) next.image_url = checkImageUrl(patch.image_url);
  if ("service_id" in patch) next.service_id = patch.service_id && UUID.test(patch.service_id) ? patch.service_id : null;
  if ("details" in patch) next.details = cleanDetails(patch.details);
  return next;
}

async function loadItem(supabase: SupabaseClient, orgId: string, itemId: string) {
  assertId(itemId, "line item");
  const { data, error } = await supabase.from("quote_items").select(`${ITEM_COLS}, quote_id`)
    .eq("id", itemId).eq("organisation_id", orgId).maybeSingle();
  if (error) fail(`Couldn't load the line item: ${error.message}`);
  if (!data) fail("That line item no longer exists. Refresh the page.");
  return data as QItem & { quote_id: string };
}

export async function addItem(quoteId: string, sectionId: string, init: ItemPatch = {}, position?: number): Promise<ActionResult<QItem>> {
  return run(async () => {
    const { supabase, org, user, profile } = await requireOrg();
    const q = await loadQuote(supabase, org.id, quoteId);
    assertEditable(q);
    const s = await loadSection(supabase, org.id, sectionId);
    if (s.quote_id !== q.id) fail("That section belongs to a different quote. Refresh the page.");
    const fields = validateItemPatch(init);

    let pos = position;
    if (pos == null) {
      const { data: last } = await supabase.from("quote_items").select("position").eq("section_id", s.id)
        .order("position", { ascending: false }).limit(1).maybeSingle();
      pos = (last?.position ?? -1) + 1;
    }
    const { data, error } = await supabase.from("quote_items").insert({
      organisation_id: org.id, quote_id: q.id, section_id: s.id, name: "", quantity: 1, unit_price: 0, tax_rate: 10,
      ...fields, position: pos,
    }).select(ITEM_COLS).single();
    if (error) fail(`Couldn't add the line item: ${error.message}`);
    const item = data as QItem;
    // Drinks added by hand: the small-order rate follows
    if (item.service_id && !item.is_optional) { const { syncSmallOrder } = await import("@/lib/quotes/small-order");
    await syncSmallOrder(supabase, org.id, q.id); }
    // A blank row is logged once it is given a name (see updateItem).
    if (item.name) {
      await logActivity(supabase, {
        orgId: org.id, actorId: user.id, action: "quote.item_added", entityType: "quote", entityId: q.id,
        eventId: q.event_id, customerId: q.customer_id,
        summary: `${actorName(profile)} added ‘${item.name}’ to Quote Q-${q.number}`,
        metadata: { item_id: item.id, quantity: item.quantity, unit_price: item.unit_price },
      });
    }
    refresh(q);
    return item;
  });
}

const ITEM_LABELS: Record<string, string> = {
  name: "name", description: "description", quantity: "quantity", unit: "unit", unit_price: "unit price",
  tax_rate: "tax", discount_percent: "discount", discount_amount: "discount ($)", is_optional: "optional", is_package: "package", image_url: "image",
  details: "hours",
};

export async function updateItem(itemId: string, patch: ItemPatch): Promise<ActionResult<QItem>> {
  return run(async () => {
    const { supabase, org, user, profile } = await requireOrg();
    const before = await loadItem(supabase, org.id, itemId);
    const q = await loadQuote(supabase, org.id, before.quote_id);
    assertEditable(q);
    const fields = validateItemPatch(patch);

    const next: Record<string, unknown> = {};
    const changes: Record<string, [unknown, unknown]> = {};
    for (const [k, v] of Object.entries(fields)) {
      const prev = (before as unknown as Record<string, unknown>)[k];
      const same = typeof v === "number" ? Number(prev) === v : v && typeof v === "object" ? JSON.stringify(prev ?? null) === JSON.stringify(v) : (prev ?? null) === (v ?? null);
      if (same) continue;
      next[k] = v;
      const show = (x: unknown) =>
        k === "unit_price" ? money(Number(x ?? 0), org.currency)
          : k === "tax_rate" || k === "discount_percent" ? `${Number(x ?? 0)}%`
          : k === "discount_amount" ? money(Number(x ?? 0), org.currency)
            : k === "is_optional" || k === "is_package" ? (x ? "Yes" : "No")
              : k === "description" || k === "image_url" || k === "details" ? (x ? "set" : null)
                : x;
      changes[ITEM_LABELS[k]] = [show(prev), show(v)];
    }
    if (!Object.keys(next).length) return before;

    const { data, error } = await supabase.from("quote_items").update(next).eq("id", before.id).eq("organisation_id", org.id)
      .select(ITEM_COLS).single();
    if (error) fail(`Couldn't save ‘${before.name || "the line item"}’: ${error.message}`);
    const item = data as QItem;
    // The number of drinks changed: the small-order rate follows (not when it's that line being edited by hand)
    if ((("quantity" in next) || ("service_id" in next) || ("is_optional" in next)) && (item.details as { kind?: string } | null)?.kind !== "small_order") {
      const { syncSmallOrder } = await import("@/lib/quotes/small-order");
      await syncSmallOrder(supabase, org.id, q.id);
    }

    const who = actorName(profile);
    let summary: string;
    if (!before.name && item.name) summary = `${who} added ‘${item.name}’ to Quote Q-${q.number}`;
    else {
      const parts = Object.entries(changes).filter(([k]) => k !== "name").map(([k, [a, b]]) =>
        a == null || b == null || k === "description" || k === "image" || k === "hours" ? `${k} ${b == null ? "removed" : a == null ? "added" : "updated"}` : `${k} ${a} → ${b}`);
      const renamed = changes.name ? ` (renamed from ‘${before.name}’)` : "";
      summary = `${who} updated ${itemName(item.name)} on Quote Q-${q.number}${renamed}${parts.length ? ` — ${parts.join(", ")}` : ""}`;
    }
    await logActivity(supabase, {
      orgId: org.id, actorId: user.id, action: !before.name && item.name ? "quote.item_added" : "quote.item_updated",
      entityType: "quote", entityId: q.id, eventId: q.event_id, customerId: q.customer_id,
      summary, changes, metadata: { item_id: item.id },
    });
    refresh(q);
    return item;
  });
}

export async function deleteItem(itemId: string): Promise<ActionResult> {
  return run(async () => {
    const { supabase, org, user, profile } = await requireOrg();
    const it = await loadItem(supabase, org.id, itemId);
    const q = await loadQuote(supabase, org.id, it.quote_id);
    assertEditable(q);
    const { error } = await supabase.from("quote_items").delete().eq("id", it.id).eq("organisation_id", org.id);
    if (error) fail(`Couldn't remove ${itemName(it.name)}: ${error.message}`);
    if (it.service_id && (it.details as { kind?: string } | null)?.kind !== "small_order") {
      const { syncSmallOrder } = await import("@/lib/quotes/small-order");
      await syncSmallOrder(supabase, org.id, q.id);
    }
    await logActivity(supabase, {
      orgId: org.id, actorId: user.id, action: "quote.item_removed", entityType: "quote", entityId: q.id,
      eventId: q.event_id, customerId: q.customer_id,
      summary: `${actorName(profile)} removed ${itemName(it.name)} from Quote Q-${q.number}`,
      metadata: { item: { name: it.name, quantity: it.quantity, unit_price: it.unit_price } },
    });
    refresh(q);
    return null;
  });
}

export async function moveItem(itemId: string, dir: -1 | 1): Promise<ActionResult<{ id: string; position: number }[]>> {
  return run(async () => {
    const { supabase, org, user, profile } = await requireOrg();
    const it = await loadItem(supabase, org.id, itemId);
    const q = await loadQuote(supabase, org.id, it.quote_id);
    assertEditable(q);
    const { data, error } = await supabase.from("quote_items").select("id, position").eq("section_id", it.section_id)
      .order("position").order("created_at");
    if (error) fail(`Couldn't reorder: ${error.message}`);
    const order = await reorder(supabase, "quote_items", data ?? [], it.id, dir);
    if (order) {
      await logActivity(supabase, {
        orgId: org.id, actorId: user.id, action: "quote.item_moved", entityType: "quote", entityId: q.id,
        eventId: q.event_id, customerId: q.customer_id,
        summary: `${actorName(profile)} moved ${itemName(it.name)} ${dir < 0 ? "up" : "down"} on Quote Q-${q.number}`,
      });
      refresh(q);
    }
    return order ?? (data ?? []).map((r) => ({ id: r.id, position: r.position }));
  });
}

// ---------------------------------------------------------------------------
// preview, publish, responses
// ---------------------------------------------------------------------------

export async function previewQuote(quoteId: string): Promise<ActionResult<QuoteSnapshotData>> {
  return run(async () => {
    const { supabase, org } = await requireOrg();
    const q = await loadQuote(supabase, org.id, quoteId);
    const { data, error } = await supabase.rpc("build_quote_snapshot", { qid: q.id });
    if (error) fail(`Couldn't build the preview: ${error.message}`);
    if (!data) fail("Couldn't build the preview.");
    return data as QuoteSnapshotData;
  });
}

export async function publishQuote(quoteId: string): Promise<ActionResult<{ versionNumber: number }>> {
  return run(async () => {
    const { supabase, org } = await requireOrg();
    const q = await loadQuote(supabase, org.id, quoteId);
    assertEditable(q);

    const { data: items, error: iErr } = await supabase.from("quote_items").select("name, section_id").eq("quote_id", q.id);
    if (iErr) fail(`Couldn't check the quote: ${iErr.message}`);
    if (!items?.length) fail("Add at least one line item before sending the quote.");
    const blank = items!.filter((i) => !String(i.name ?? "").trim()).length;
    if (blank) fail(`${blank} line item${blank === 1 ? " has" : "s have"} no name. Name or remove ${blank === 1 ? "it" : "them"} before sending.`);
    if (!q.title.trim()) fail("Give the quote a title before sending.");
    const today = todayISO(org.timezone);
    if (!q.expiry_date) fail("Set an expiry date before sending.");
    if (q.expiry_date! < today) fail(`The expiry date (${fmtDate(q.expiry_date)}) has passed. Choose a new expiry date before sending.`);
    if (q.current_version_id && !q.has_unpublished_changes && (q.status === "sent" || q.status === "viewed")) {
      fail("Nothing has changed since the last version — the customer already has the latest quote.");
    }

    const { data: vid, error } = await supabase.rpc("publish_quote", { p_quote_id: q.id });
    if (error) fail(`Couldn't publish the quote: ${error.message}`);
    // publish_quote writes the audit entry ("… sent Quote Q-… (version N, $…)").
    const { data: v } = await supabase.from("quote_versions").select("version_number").eq("id", vid as string).single();
    refresh(q);
    revalidatePath("/enquiries");
    return { versionNumber: v?.version_number ?? 0 };
  });
}

export async function recordQuoteResponse(
  quoteId: string, versionId: string, decision: "accepted" | "declined", name: string, reason: string
): Promise<ActionResult> {
  return run(async () => {
    const { supabase, org } = await requireOrg();
    const q = await loadQuote(supabase, org.id, quoteId);
    assertId(versionId, "version");
    if (decision !== "accepted" && decision !== "declined") fail("Choose accepted or declined.");
    const who = clean(name, 120);
    if (decision === "accepted" && !who) fail("Enter the name of the person who accepted the quote.");
    if (q.current_version_id !== versionId) fail("A newer version has been published. Record the response against the latest version.");
    const { error } = await supabase.rpc("staff_record_quote_response", {
      p_version_id: versionId, p_decision: decision, p_name: who ?? "", p_reason: clean(reason, 2000) ?? "",
    });
    if (error) fail(`Couldn't record the response: ${error.message}`);
    // staff_record_quote_response writes the audit entry and runs the acceptance automation (or holds it for approval).
    if (decision === "accepted" && q.event_id) {
      const { alertBookingApproval } = await import("@/lib/email/booking-approval");
      await alertBookingApproval(supabase, q.event_id);
      // Accepted from the office: calendar now; the invoice is emailed from the invoice screen (not automatically)
      const { afterQuoteAccepted } = await import("@/lib/quotes/after-accept");
      await afterQuoteAccepted(supabase, q.event_id, { emailInvoice: false });
    }
    refresh(q);
    revalidatePath("/invoices");
    revalidatePath("/calendar");
    return null;
  });
}

// ---------------------------------------------------------------------------
// attachments (file is uploaded from the browser straight to Storage)
// ---------------------------------------------------------------------------

export async function attachQuoteDocument(quoteId: string, file: { name: string; path: string; mime: string | null; size: number }): Promise<ActionResult<QuoteDoc>> {
  return run(async () => {
    const { supabase, org, user, profile } = await requireOrg();
    const q = await loadQuote(supabase, org.id, quoteId);
    const prefix = `${org.id}/quotes/${q.id}/`;
    if (!file.path.startsWith(prefix) || file.path.includes("..")) fail("That upload went to the wrong place. Please try again.");
    const name = clean(file.name, 255) ?? "Attachment";
    const { data, error } = await supabase.from("documents").insert({
      organisation_id: org.id, name, storage_path: file.path, mime_type: clean(file.mime, 120),
      size_bytes: Math.max(0, Math.round(Number(file.size) || 0)), quote_id: q.id, event_id: q.event_id,
      customer_id: q.customer_id, visibility: "customer", uploaded_by: user.id,
    }).select("id, name, storage_path, mime_type, size_bytes, created_at").single();
    if (error) {
      await supabase.storage.from("documents").remove([file.path]);
      fail(`Couldn't save the attachment: ${error.message}`);
    }
    await logActivity(supabase, {
      orgId: org.id, actorId: user.id, action: "document.uploaded", entityType: "document", entityId: data!.id,
      eventId: q.event_id, customerId: q.customer_id,
      summary: `${actorName(profile)} attached ‘${name}’ to Quote Q-${q.number}`,
    });
    refresh(q);
    return data as QuoteDoc;
  });
}

export async function removeQuoteDocument(documentId: string): Promise<ActionResult> {
  return run(async () => {
    const { supabase, org, user, profile } = await requireOrg();
    assertId(documentId, "attachment");
    const { data: d, error } = await supabase.from("documents").select("id, name, storage_path, quote_id")
      .eq("id", documentId).eq("organisation_id", org.id).maybeSingle();
    if (error) fail(`Couldn't load the attachment: ${error.message}`);
    if (!d || !d.quote_id) fail("That attachment no longer exists.");
    const q = await loadQuote(supabase, org.id, d!.quote_id as string);
    const { error: dErr } = await supabase.from("documents").delete().eq("id", d!.id).eq("organisation_id", org.id);
    if (dErr) fail(`Couldn't remove the attachment: ${dErr.message}`);
    if (d!.storage_path) await supabase.storage.from("documents").remove([d!.storage_path]);
    await logActivity(supabase, {
      orgId: org.id, actorId: user.id, action: "document.removed", entityType: "document", entityId: d!.id,
      eventId: q.event_id, customerId: q.customer_id,
      summary: `${actorName(profile)} removed attachment ‘${d!.name}’ from Quote Q-${q.number}`,
    });
    refresh(q);
    return null;
  });
}

// ---------------------------------------------------------------------------
// Price a job from a service package (Settings → Services & pricing)
// ---------------------------------------------------------------------------

export interface PriceJobInput {
  packageId: string;
  start: string;          // "HH:MM"
  end: string;            // "HH:MM"
  serves: number;
  staff: number;
  includeDelivery: boolean;
  /** How many people, for per-person lines (e.g. a tea station) and the serves-per-person tip on the drinks line. */
  people?: number | null;
  /** Pickup packages: ready this many minutes before the start (one of the package's choices). */
  readyBefore?: number | null;
  /** Hire days, for packages whose hire is charged per day. */
  days?: number;
  /** Delivery left off but shown as an optional extra the customer can ask for. */
  offerDelivery?: boolean;
  sectionTitle?: string;
  /** The day of the job (YYYY-MM-DD), put on the staff line */
  date?: string | null;
  /** The number of serves is a guess (the customer didn't say) — flagged so their quote lets them change it */
  assumedServes?: boolean;
  /** They asked for this many serves and it was quoted at the top of the small-order flat band (the same price) */
  roundedServes?: { from: number } | null;
  /** A job over two or more days, each with its own service times: staff hours are worked out per day and the hire is charged per day */
  shifts?: { date: string; start: string; end: string }[];
}

const hhmm = (v: string, label: string) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(v ?? "").trim());
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) fail(`${label} must be a time like 08:00.`);
  return Number(m[1]) * 60 + Number(m[2]);
};

/** Prices the job on the server (from the saved price list, never client prices) and adds it as a new section. */
export async function addPricedSection(quoteId: string, input: PriceJobInput): Promise<ActionResult<{ section: QSection; items: QItem[] }>> {
  return run(async () => {
    const { supabase, org, user, profile } = await requireOrg();
    const q = await loadQuote(supabase, org.id, quoteId);
    assertEditable(q);
    assertId(input.packageId, "package");
    const [{ data: pkg, error: pErr }, { data: svc, error: sErr }] = await Promise.all([
      supabase.from("service_packages").select("id, name, rules").eq("organisation_id", org.id).eq("id", input.packageId).eq("active", true).maybeSingle(),
      supabase.from("services").select("id, code, name, description, unit, unit_price, tax_rate").eq("organisation_id", org.id).eq("active", true),
    ]);
    if (pErr || sErr) fail(`Couldn't load your price list: ${(pErr ?? sErr)!.message}`);
    if (!pkg) fail("That package no longer exists or is switched off.");
    const services = (svc ?? []).map((s) => ({ ...s, unit_price: Number(s.unit_price), tax_rate: Number(s.tax_rate) }));
    const rules = (pkg.rules ?? {}) as PackageRules;
    const timed = needsTimes(rules);
    const serves = timed ? checkNumber(input.serves, "Number of serves", 0, 100_000) as number : 0;
    const staff = timed ? checkNumber(input.staff, "Number of staff", 0, 20) as number : 0;
    const shifts = timed && Array.isArray(input.shifts)
      ? input.shifts.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d?.date ?? "")).slice(0, 31).map((d) => { hhmm(d.start, "Start time"); hhmm(d.end, "Finish time"); return d; })
      : [];
    const multi = shifts.length >= 2;
    if (multi) input = { ...input, days: shifts.length, date: shifts[0].date, start: shifts[0].start, end: shifts[0].end };
    const days = checkNumber(input.days ?? 1, "Hire days", 1, 365) as number;
    // A one-day job's staff hours go on the job's date (Day 1) when none was picked
    if (!(input.date && /^\d{4}-\d{2}-\d{2}$/.test(input.date)) && q.event_id && (input.days ?? 1) <= 1) {
      const { data: ev } = await supabase.from("events").select("event_date").eq("id", q.event_id).maybeSingle();
      if (ev?.event_date) input = { ...input, date: ev.event_date as string };
    }
    const people = timed && input.people != null && Number(input.people) > 0 ? checkNumber(input.people, "Number of people", 0, 100_000) as number : null;
    const result = priceJob(rules, services, {
      start_minutes: timed ? hhmm(input.start, "Start time") : 0, end_minutes: timed ? hhmm(input.end, "Finish time") : 0,
      serves, staff_count: staff, include_delivery: !!input.includeDelivery, days, offer_delivery: !input.includeDelivery && !!input.offerDelivery,
      people, date: input.date && /^\d{4}-\d{2}-\d{2}$/.test(input.date) ? input.date : null,
      ready_before: input.readyBefore != null ? checkNumber(input.readyBefore, "Ready before", 0, 600) as number : null,
    });
    if (!result.lines.length) fail("Nothing to add — check the times, serves and staff.");
    const hireSvc = rules.hire ? services.find((x) => x.id === rules.hire!.service_id) : undefined;
    const daily = isDaily(hireSvc?.unit);

    // Shift times live on the staff line (and its helper), not in the section heading
    const title = clean(input.sectionTitle, 120) ?? (daily ? `${pkg.name} — ${Math.round(days)} day${Math.round(days) === 1 ? "" : "s"}` : pkg.name);
    const { data: last } = await supabase.from("quote_sections").select("position").eq("quote_id", q.id)
      .order("position", { ascending: false }).limit(1).maybeSingle();
    const { data: sec, error: secErr } = await supabase.from("quote_sections").insert({
      organisation_id: org.id, quote_id: q.id, title, position: (last?.position ?? -1) + 1,
    }).select(SECTION_COLS).single();
    if (secErr) fail(`Couldn't add the section: ${secErr.message}`);
    // The small-order rate goes in below as its own line that follows the number of serves (syncSmallOrder)
    const priced = result.lines.filter((l) => l.kind !== "small_order");
    const { data: items, error: iErr } = await supabase.from("quote_items").insert(priced.map((l, i) => ({
      organisation_id: org.id, quote_id: q.id, section_id: (sec as QSection).id, name: l.name, description: l.description,
      quantity: l.quantity, unit: l.unit, unit_price: l.unit_price, tax_rate: l.tax_rate, position: i, service_id: l.service_id || null,
      is_optional: !!l.optional,
      // Remember how the line was worked out so its helper (times / hot+cold) opens filled in
      ...(l.kind === "staff" && timed ? (() => {
        const one = (date: string | null, start: string, end: string) => ({ date, start, end, setup_minutes: rules.staff?.setup_minutes ?? 0, units: 1, per_unit: Math.max(1, staff) });
        const det = { kind: "staff" as const, days: multi ? shifts.map((d) => one(d.date, d.start, d.end))
          : [one(input.date && /^\d{4}-\d{2}-\d{2}$/.test(input.date) ? input.date : null, input.start, input.end)] };
        const calc = staffLine(det, rules.staff ?? null, rules.staff?.label ?? "staff");
        // Several days: the hours are every day's added up (the engine priced day 1 only)
        return { details: det, ...(calc ? { description: calc.description, ...(multi ? { quantity: calc.quantity } : {}) } : {}) };
      })() : {}),
      // Several days: the hire is one per day, with the dates under it ("2 days hire – Wed 2 & Thu 3 December")
      ...(l.kind === "hire" && multi ? (() => {
        const r = withHireDays(l.description, shifts.map((d) => ({ date: d.date, units: 1 })));
        return { description: r.description || null, ...(r.quantity != null ? { quantity: r.quantity } : {}) };
      })() : {}),
      ...(l.kind === "per_serve" ? (() => {
        const rf = input.roundedServes;
        const det = { kind: "serves" as const, hot: Math.round(l.quantity), cold: 0, ...(input.assumedServes ? { assumed: true } : {}),
          ...(rf && rf.from > 0 && rf.from < l.quantity ? { rounded_from: Math.round(rf.from) } : {}) };
        const base = servesLine(det, l.description).description;
        // Priced per person: say what's suggested (e.g. 1.5 coffees each), under the first line so a new number keeps it
        const pp = Number(rules.per_serve?.per_person) || 0;
        const tip = pp > 0 && people ? `We suggest ${pp} ${rules.serves_label ?? "drinks"} per person: ${servesForPeople(people, pp)} for ${people} people. Change the number to suit.` : null;
        return { details: det, description: tip ? base.replace(/^([^\n]*)/, `$1\n\n${tip}`) : base };
      })() : {}),
    }))).select(ITEM_COLS);
    if (iErr) {
      await supabase.from("quote_sections").delete().eq("id", (sec as QSection).id);
      fail(`Couldn't add the lines: ${iErr.message}`);
    }
    const { syncSmallOrder } = await import("@/lib/quotes/small-order");
    const synced = await syncSmallOrder(supabase, org.id, q.id);
    await logActivity(supabase, {
      orgId: org.id, actorId: user.id, action: "quote.priced", entityType: "quote", entityId: q.id,
      eventId: q.event_id, customerId: q.customer_id,
      summary: `${actorName(profile)} priced ‘${pkg.name}’ on Quote Q-${q.number}: ${money(result.subtotal)} + tax`,
      metadata: { package_id: pkg.id, ...input, subtotal: result.subtotal, total: result.total },
    });
    refresh(q);
    let rows = (items ?? []) as QItem[];
    if (synced) { const { data: again } = await supabase.from("quote_items").select(ITEM_COLS).eq("section_id", (sec as QSection).id); rows = (again ?? rows) as QItem[]; }
    const out = rows.map((i) => ({ ...i, quantity: Number(i.quantity), unit_price: Number(i.unit_price), tax_rate: Number(i.tax_rate), discount_percent: Number(i.discount_percent), discount_amount: Number(i.discount_amount ?? 0) }))
      .sort((a, b) => a.position - b.position);
    return { section: sec as QSection, items: out };
  });
}

/** Add chosen price-list items (e.g. from the catering menu) as a new section. Prices come from the saved list. */
export async function addMenuItems(quoteId: string, sectionTitle: string, picks: { serviceId: string; quantity: number }[]): Promise<ActionResult<{ section: QSection; items: QItem[] }>> {
  return run(async () => {
    const { supabase, org, user, profile } = await requireOrg();
    const q = await loadQuote(supabase, org.id, quoteId);
    assertEditable(q);
    const valid = picks.filter((p) => UUID.test(p.serviceId)).map((p) => ({ ...p, quantity: checkNumber(p.quantity, "Quantity", 0.01, 1_000_000) as number }));
    if (!valid.length) fail("Choose at least one item and a quantity.");
    if (valid.length > 100) fail("That's a lot of items at once — add them in smaller groups.");
    const { data: svc, error } = await supabase.from("services").select("id, name, description, unit, unit_price, tax_rate, position")
      .eq("organisation_id", org.id).eq("active", true).in("id", valid.map((p) => p.serviceId));
    if (error) fail(`Couldn't load your price list: ${error.message}`);
    const byId = new Map((svc ?? []).map((s) => [s.id as string, s]));
    const rows = valid.filter((p) => byId.has(p.serviceId));
    if (rows.length !== valid.length) fail("Some of those items are no longer on your price list. Refresh and try again.");
    const title = clean(sectionTitle, 120) ?? "Catering";
    const { data: last } = await supabase.from("quote_sections").select("position").eq("quote_id", q.id)
      .order("position", { ascending: false }).limit(1).maybeSingle();
    const { data: sec, error: secErr } = await supabase.from("quote_sections").insert({
      organisation_id: org.id, quote_id: q.id, title, position: (last?.position ?? -1) + 1,
    }).select(SECTION_COLS).single();
    if (secErr) fail(`Couldn't add the section: ${secErr.message}`);
    const { data: items, error: iErr } = await supabase.from("quote_items").insert(rows.map((p, i) => {
      const s = byId.get(p.serviceId)!;
      return {
        organisation_id: org.id, quote_id: q.id, section_id: (sec as QSection).id, name: s.name, description: s.description,
        quantity: p.quantity, unit: s.unit, unit_price: Number(s.unit_price), tax_rate: Number(s.tax_rate), position: i, service_id: s.id,
      };
    })).select(ITEM_COLS);
    if (iErr) {
      await supabase.from("quote_sections").delete().eq("id", (sec as QSection).id);
      fail(`Couldn't add the items: ${iErr.message}`);
    }
    await logActivity(supabase, {
      orgId: org.id, actorId: user.id, action: "quote.menu_added", entityType: "quote", entityId: q.id,
      eventId: q.event_id, customerId: q.customer_id,
      summary: `${actorName(profile)} added ${rows.length} item${rows.length === 1 ? "" : "s"} from the menu to Quote Q-${q.number} (‘${title}’)`,
    });
    { const { syncSmallOrder } = await import("@/lib/quotes/small-order");
    await syncSmallOrder(supabase, org.id, q.id); }
    refresh(q);
    const out = ((items ?? []) as QItem[]).map((i) => ({ ...i, quantity: Number(i.quantity), unit_price: Number(i.unit_price), tax_rate: Number(i.tax_rate), discount_percent: Number(i.discount_percent), discount_amount: Number(i.discount_amount ?? 0) }))
      .sort((a, b) => a.position - b.position);
    return { section: sec as QSection, items: out };
  });
}

/** Add a saved quote template's sections to this quote. Prices come from the current price list. */
export async function applyQuoteTemplate(quoteId: string, templateId: string): Promise<ActionResult<{ sections: QSection[]; items: QItem[]; missing: number }>> {
  return run(async () => {
    const { supabase, org, user, profile } = await requireOrg();
    const q = await loadQuote(supabase, org.id, quoteId);
    assertEditable(q);
    assertId(templateId, "template");
    const [{ data: tpl, error: tErr }, { data: svc, error: sErr }] = await Promise.all([
      supabase.from("quote_templates").select("id, name, sections").eq("organisation_id", org.id).eq("id", templateId).eq("active", true).maybeSingle(),
      supabase.from("services").select("id, name, description, unit, unit_price, tax_rate").eq("organisation_id", org.id).eq("active", true),
    ]);
    if (tErr || sErr) fail(`Couldn't load the template: ${(tErr ?? sErr)!.message}`);
    if (!tpl) fail("That template no longer exists or is switched off.");
    const { resolveTemplate, cleanSections } = await import("@/lib/quotes/templates");
    const { sections, missing } = resolveTemplate(cleanSections(tpl!.sections), (svc ?? []).map((s) => ({ ...s, unit_price: Number(s.unit_price), tax_rate: Number(s.tax_rate) })));
    if (!sections.length) fail("Nothing to add — the template's items are no longer on your price list.");

    const { data: last } = await supabase.from("quote_sections").select("position").eq("quote_id", q.id).order("position", { ascending: false }).limit(1).maybeSingle();
    let pos = (last?.position ?? -1) + 1;
    const outSections: QSection[] = [];
    const outItems: QItem[] = [];
    for (const s of sections) {
      const { data: sec, error: secErr } = await supabase.from("quote_sections").insert({ organisation_id: org.id, quote_id: q.id, title: s.title, position: pos++ }).select(SECTION_COLS).single();
      if (secErr) fail(`Couldn't add the section: ${secErr.message}`);
      const { data: items, error: iErr } = await supabase.from("quote_items").insert(s.lines.map((l, i) => ({
        organisation_id: org.id, quote_id: q.id, section_id: (sec as QSection).id, name: l.name, description: l.description,
        quantity: l.quantity, unit: l.unit, unit_price: l.unit_price, tax_rate: l.tax_rate, position: i, service_id: l.service_id, is_optional: l.optional,
      }))).select(ITEM_COLS);
      if (iErr) { await supabase.from("quote_sections").delete().eq("id", (sec as QSection).id); fail(`Couldn't add the lines: ${iErr.message}`); }
      outSections.push(sec as QSection);
      outItems.push(...((items ?? []) as QItem[]).map((i) => ({ ...i, quantity: Number(i.quantity), unit_price: Number(i.unit_price), tax_rate: Number(i.tax_rate), discount_percent: Number(i.discount_percent), discount_amount: Number(i.discount_amount ?? 0) })));
    }
    await logActivity(supabase, {
      orgId: org.id, actorId: user.id, action: "quote.template_used", entityType: "quote", entityId: q.id, eventId: q.event_id, customerId: q.customer_id,
      summary: `${actorName(profile)} added the ‘${tpl!.name}’ template to Quote Q-${q.number}`,
    });
    { const { syncSmallOrder } = await import("@/lib/quotes/small-order");
    await syncSmallOrder(supabase, org.id, q.id); }
    refresh(q);
    return { sections: outSections, items: outItems, missing };
  });
}

/** Save this quote's sections and lines as a new template (price-list lines keep their link, so prices stay current). */
export async function saveQuoteAsTemplate(quoteId: string, name: string): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const { supabase, org, role, user, profile } = await requireOrg();
    if (!["owner", "admin", "manager"].includes(role)) fail("Only owners, admins and managers can save templates.");
    const q = await loadQuote(supabase, org.id, quoteId);
    const title = String(name ?? "").trim().slice(0, 120);
    if (!title) fail("Give the template a name.");
    const [{ data: secs }, { data: items }] = await Promise.all([
      supabase.from("quote_sections").select("id, title, position").eq("quote_id", q.id).order("position"),
      supabase.from("quote_items").select("section_id, service_id, name, description, unit, unit_price, tax_rate, quantity, is_optional, position").eq("quote_id", q.id).order("position"),
    ]);
    const { data: svc } = await supabase.from("services").select("id, description").eq("organisation_id", org.id);
    const svcDesc = new Map((svc ?? []).map((s) => [s.id as string, s.description as string | null]));
    const { cleanSections } = await import("@/lib/quotes/templates");
    const sections = cleanSections((secs ?? []).map((s) => ({
      title: s.title,
      items: (items ?? []).filter((i) => i.section_id === s.id).map((i) => i.service_id
        ? { service_id: i.service_id, quantity: Number(i.quantity), optional: i.is_optional, ...(i.description && i.description !== svcDesc.get(i.service_id) ? { description: i.description } : {}) }
        : { name: i.name, description: i.description, unit: i.unit, unit_price: Number(i.unit_price), tax_rate: Number(i.tax_rate), quantity: Number(i.quantity), optional: i.is_optional }),
    })));
    if (!sections.length) fail("This quote has no lines to save yet.");
    const { data: last } = await supabase.from("quote_templates").select("position").eq("organisation_id", org.id).order("position", { ascending: false }).limit(1).maybeSingle();
    const { data, error } = await supabase.from("quote_templates").insert({
      organisation_id: org.id, name: title, sections, position: (last?.position ?? -1) + 1, created_by: user.id,
    }).select("id").single();
    if (error) fail(error.message.includes("quote_templates") && error.message.includes("does not exist") ? "Quote templates aren't set up yet — the database update still needs to be run." : `Couldn't save the template: ${error.message}`);
    await logActivity(supabase, {
      orgId: org.id, actorId: user.id, action: "quote_template.created", entityType: "quote", entityId: q.id, eventId: q.event_id, customerId: q.customer_id,
      summary: `${actorName(profile)} saved Quote Q-${q.number} as the template ‘${title}’`,
    });
    revalidatePath("/settings/pricing");
    return { id: (data as { id: string }).id };
  });
}

/** Apply the client's special pricing to lines already on this quote (new lines get it automatically). */
export async function applyCustomerPricing(quoteId: string): Promise<ActionResult<{ updated: number }>> {
  return run(async () => {
    const { supabase, org, user, profile } = await requireOrg();
    const q = await loadQuote(supabase, org.id, quoteId);
    assertEditable(q);
    const [{ data: prices, error: pErr }, { data: items }, { data: svc }] = await Promise.all([
      supabase.from("customer_prices").select("service_id, kind, value, note").eq("organisation_id", org.id).eq("customer_id", q.customer_id),
      supabase.from("quote_items").select("id, service_id, unit_price, discount_percent, discount_amount, description").eq("quote_id", q.id).not("service_id", "is", null),
      supabase.from("services").select("id, unit_price").eq("organisation_id", org.id),
    ]);
    if (pErr) fail(`Couldn't load the client's pricing: ${pErr.message}`);
    const list = new Map((svc ?? []).map((s) => [s.id as string, Number(s.unit_price)]));
    let updated = 0;
    for (const it of (items ?? []) as { id: string; service_id: string; unit_price: number; discount_percent: number; discount_amount: number; description: string | null }[]) {
      const cp = (prices ?? []).find((p) => p.service_id === it.service_id) as { kind: "percent" | "price"; value: number; note: string | null } | undefined;
      if (!cp) continue;
      const listPrice = list.get(it.service_id);
      let patch: Record<string, unknown> | null = null;
      if (cp.kind === "percent" && Number(it.discount_percent) === 0 && Number(it.discount_amount) === 0) patch = { discount_percent: Number(cp.value) };
      if (cp.kind === "price" && listPrice != null && Number(it.unit_price) === listPrice && Number(cp.value) < listPrice) {
        const label = cp.note?.trim() || "Loyal customer price";
        patch = { unit_price: Number(cp.value), description: `${(it.description ?? "").trim()}\n${label} (usually ${money(listPrice)})`.trim() };
      }
      if (!patch) continue;
      const { error } = await supabase.from("quote_items").update(patch).eq("id", it.id);
      if (error) fail(`Couldn't update a line: ${error.message}`);
      updated++;
    }
    if (updated) {
      await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "quote.customer_pricing", entityType: "quote", entityId: q.id, eventId: q.event_id, customerId: q.customer_id,
        summary: `${actorName(profile)} applied the client's special pricing to ${updated} line${updated === 1 ? "" : "s"} on Quote Q-${q.number}` });
      refresh(q);
    }
    return { updated };
  });
}

// ---------------------------------------------------------------------------
// import from Xero
// ---------------------------------------------------------------------------

/**
 * Copy the lines of one of the client's Xero quotes (our synced copy) into this quote so it can be edited here.
 * Quantities and prices come across exactly as they are in Xero. `replace` clears the quote's current lines first.
 * Nothing is changed in Xero.
 */
export async function importXeroQuote(quoteId: string, xeroQuoteRowId: string, replace: boolean): Promise<ActionResult<{ lines: number }>> {
  return run(async () => {
    const { supabase, org, user, profile } = await requireOrg();
    const q = await loadQuote(supabase, org.id, quoteId);
    assertEditable(q);
    assertId(xeroQuoteRowId, "Xero quote");
    const { data: xq, error: xErr } = await supabase.from("xero_quotes")
      .select("id, number, reference, customer_id, line_items, quote_date")
      .eq("id", xeroQuoteRowId).eq("organisation_id", org.id).maybeSingle();
    if (xErr) fail(`Couldn't load the Xero quote: ${xErr.message}`);
    if (!xq) fail("That Xero quote isn't in EventureOS any more. Try syncing Xero.");
    if (xq!.customer_id !== q.customer_id) fail(`Xero quote ${xq!.number ?? ""} belongs to a different client.`);

    const { priceList, aliases } = await loadMatchContext(org.id);
    const lines = xeroLinesToQuoteLines((xq!.line_items ?? []) as XeroLine[], priceList, { aliases });
    if (!lines.length) fail(`Xero quote ${xq!.number ?? ""} has no lines to bring across.`);

    if (replace) {
      const { error: dI } = await supabase.from("quote_items").delete().eq("quote_id", q.id).eq("organisation_id", org.id);
      if (dI) fail(`Couldn't clear the current lines: ${dI.message}`);
      const { error: dS } = await supabase.from("quote_sections").delete().eq("quote_id", q.id).eq("organisation_id", org.id);
      if (dS) fail(`Couldn't clear the current sections: ${dS.message}`);
    }
    const { data: last } = await supabase.from("quote_sections").select("position").eq("quote_id", q.id)
      .order("position", { ascending: false }).limit(1).maybeSingle();
    const title = replace ? "Services" : `From Xero ${xq!.number ?? ""}`.trim();
    const { data: sec, error: secErr } = await supabase.from("quote_sections").insert({
      organisation_id: org.id, quote_id: q.id, title, position: (last?.position ?? -1) + 1,
    }).select("id").single();
    if (secErr) fail(`Couldn't add the section: ${secErr.message}`);
    const { error: iErr } = await supabase.from("quote_items").insert(lines.map((l, i) => ({
      organisation_id: org.id, quote_id: q.id, section_id: sec!.id, position: i,
      name: l.name, description: l.description, quantity: l.quantity, unit: l.unit, unit_price: l.unit_price, tax_rate: l.tax_rate, service_id: l.service_id,
    })));
    if (iErr) fail(`Couldn't add the lines: ${iErr.message}`);

    await logActivity(supabase, {
      orgId: org.id, actorId: user.id, action: "quote.imported_xero", entityType: "quote", entityId: q.id,
      eventId: q.event_id, customerId: q.customer_id,
      summary: `${actorName(profile)} ${replace ? "replaced the lines on" : "added lines to"} Quote Q-${q.number} from Xero quote ${xq!.number ?? ""}`,
      metadata: { xero_quote_id: xq!.id, lines: lines.length, replace },
    });
    refresh(q);
    return { lines: lines.length };
  });
}

// ---------------------------------------------------------------------------
// Admin accept: the client said yes by phone / email / in person — accept now and invoice straight away
// ---------------------------------------------------------------------------
export async function adminAcceptQuote(quoteId: string, acceptedBy: string, how: string): Promise<ActionResult<{ invoiceHref: string; invoiceNumber: string | null }>> {
  return run(async () => {
    const { supabase, org, role, profile } = await requireOrg();
    if (!["owner", "admin", "manager"].includes(role)) fail("Only owners, admins and managers can accept a quote for the client.");
    const q = await loadQuote(supabase, org.id, quoteId);
    if (q.status === "accepted") return { invoiceHref: `/invoices/new?quote=${q.id}`, invoiceNumber: null };
    const who = clean(acceptedBy, 120);
    if (!who) fail("Enter who accepted it (the client's name).");
    const via = ["Phone", "Email", "In person", "Text message", "Other"].includes(how) ? how : "Other";
    // Make sure the latest draft is the version being accepted (publishing doesn't email anyone)
    let versionId = q.current_version_id;
    const needsPublish = !versionId || q.has_unpublished_changes || q.status === "declined" || q.status === "expired" || q.status === "draft";
    if (needsPublish) {
      const r = await publishQuote(q.id);
      if (!r.ok) fail(r.error);
      const { data: fresh } = await supabase.from("quotes").select("current_version_id").eq("id", q.id).single();
      versionId = fresh?.current_version_id ?? null;
    }
    if (!versionId) fail("Couldn't find the quote version to accept.");
    const { error } = await supabase.rpc("staff_record_quote_response", {
      p_version_id: versionId, p_decision: "accepted", p_name: who!,
      p_reason: `Accepted for the client by ${actorName(profile)} (${via.toLowerCase()})`,
    });
    if (error) fail(`Couldn't accept the quote: ${error.message}`);
    if (q.event_id) {
      const { alertBookingApproval } = await import("@/lib/email/booking-approval");
      await alertBookingApproval(supabase, q.event_id);
      // Accepted from the office: calendar now; the invoice is emailed from the invoice screen (not automatically)
      const { afterQuoteAccepted } = await import("@/lib/quotes/after-accept");
      await afterQuoteAccepted(supabase, q.event_id, { emailInvoice: false });
    }
    refresh(q);
    revalidatePath("/invoices");
    revalidatePath("/calendar");
    // Acceptance runs the "Quote accepted" automation, which may already have raised the (deposit) invoice
    // The quote's invoice, else one already on the job (e.g. raised in Xero and linked)
    const { data: inv } = await supabase.from("invoices").select("id, number").eq("organisation_id", org.id).or(`quote_id.eq.${q.id},event_id.eq.${q.event_id}`).neq("status", "void").order("created_at", { ascending: false }).limit(1);
    return inv?.length ? { invoiceHref: `/invoices/${inv[0].id}`, invoiceNumber: inv[0].number as string } : { invoiceHref: `/invoices/new?quote=${q.id}`, invoiceNumber: null };
  });
}

/**
 * For businesses that don't run events (Settings → uses_events off): quote a customer directly. A quote always sits on
 * a job record behind the scenes (accepting it, invoicing and follow-ups all hang off that), so one is made quietly,
 * named after what the quote is for, with no date.
 */
export async function createQuoteForCustomer(customerId: string, title: string): Promise<ActionResult<never>> {
  let eventId: string | null = null;
  const res = await run(async () => {
    assertId(customerId, "customer");
    const name = String(title ?? "").trim().replace(/\s+/g, " ").slice(0, 200);
    if (!name) fail("Say what the quote is for, e.g. \"Website redesign\".");
    const { supabase, org, user, profile } = await requireOrg();
    const { data: c } = await supabase.from("customers").select("id").eq("id", customerId).eq("organisation_id", org.id).maybeSingle();
    if (!c) fail("That customer couldn't be found.");
    const { data: ev, error } = await supabase.from("events").insert({
      organisation_id: org.id, customer_id: customerId, name, status: "quoted", created_by: user.id,
      internal_notes: `Made by ${actorName(profile)} to hold a quote (this business doesn't use events).`,
    }).select("id").single();
    if (error) fail(`Couldn't start the quote: ${error.message}`);
    eventId = ev!.id as string;
  });
  if (!res.ok) return res;
  return createQuoteForEvent(eventId!);
}

// ---------------------------------------------------------------------------
// Auto quote: read the job from the customer's emails and price it from the price list
// ---------------------------------------------------------------------------

export interface AutoQuoteResult {
  section: QSection; items: QItem[]; replaced: boolean;
  /** What was read from the emails, for the person quoting to check */
  read: { packageName: string; date: string | null; start: string | null; end: string | null; serves: number; staff: number; assumedServes: boolean;
    /** Every day read from the emails (two or more for a multi-day job) */
    days?: { date: string; start: string | null; end: string | null }[];
    /** Add-ons they asked about, added as optional lines */
    extras?: string[] };
  notes: string[];
}

/**
 * "Auto quote": Claude reads the job's emails (the event's and its enquiry's) for the package, day, times and how many
 * serves; the lines are then priced by the pricing engine from the saved price list, exactly like "Price a job".
 * When they didn't say how many, 100 serves is quoted and flagged, so their quote tells them and lets them change it.
 * `replace` clears the quote's lines first; otherwise the new section goes below what's there.
 */
export async function autoQuoteFromEmails(quoteId: string, replace: boolean): Promise<ActionResult<AutoQuoteResult>> {
  return run(async () => {
    const { supabase, org, role } = await requireOrg();
    if (role === "staff" || role === "customer") fail("Only the office team can build quotes.");
    const q = await loadQuote(supabase, org.id, quoteId);
    assertEditable(q);
    const { data: ev } = await supabase.from("events").select("enquiry_id, event_date, days").eq("id", q.event_id).eq("organisation_id", org.id).maybeSingle();
    const filter = [`event_id.eq.${q.event_id}`, ev?.enquiry_id ? `enquiry_id.eq.${ev.enquiry_id}` : null].filter(Boolean).join(",");
    const { data: thr } = await supabase.from("email_threads").select("id").eq("organisation_id", org.id).or(filter).neq("classification", "spam").limit(6);
    const ids = (thr ?? []).map((t) => t.id as string);
    const { data: msgs } = ids.length
      ? await supabase.from("email_messages").select("direction, from_name, from_email, sent_at, body_text").in("thread_id", ids).order("sent_at", { ascending: true }).limit(40)
      : { data: [] };
    const messages = ((msgs ?? []) as { direction: string; from_name: string | null; from_email: string; sent_at: string; body_text: string | null }[])
      .map((m) => ({ direction: m.direction, from: m.from_name ?? m.from_email, at: m.sent_at, body: m.body_text }));
    // A website-form enquiry has no email conversation: read what they wrote on the form instead
    if (!messages.some((m) => m.direction === "inbound") && ev?.enquiry_id) {
      const { data: enq } = await supabase.from("enquiries").select("message, contact_name, contact_email, received_at").eq("id", ev.enquiry_id).eq("organisation_id", org.id).maybeSingle();
      if (enq?.message && String(enq.message).trim()) {
        messages.unshift({ direction: "inbound", from: (enq.contact_name as string | null) ?? (enq.contact_email as string | null) ?? "Customer", at: (enq.received_at as string | null) ?? new Date().toISOString(), body: enq.message as string });
      }
    }
    if (!messages.some((m) => m.direction === "inbound")) fail("There are no emails from the customer on this job to read.");

    const { data: pkgs, error: pErr } = await supabase.from("service_packages").select("id, name, summary, rules").eq("organisation_id", org.id).eq("active", true).order("position");
    if (pErr) fail(`Couldn't load your packages: ${pErr.message}`);
    const packages = (pkgs ?? []) as { id: string; name: string; summary: string | null; rules: PackageRules }[];
    if (!packages.length) fail("Set up a package in Settings → Services & pricing first — Auto quote prices from it.");

    // Add-ons the customer can ask for (branding, extras…): the price list, less what the packages already price
    const inPkgs = new Set(packages.flatMap((p) => { const r = p.rules ?? {}; return [r.hire?.service_id, r.staff?.service_id, r.delivery?.service_id, r.per_serve?.service_id]; }).filter(Boolean));
    const { data: svcRows } = await supabase.from("services").select("id, name, description, category, unit, unit_price, tax_rate").eq("organisation_id", org.id).eq("active", true).order("position").limit(300);
    const addons = ((svcRows ?? []) as { id: string; name: string; description: string | null; category: string | null; unit: string | null; unit_price: number; tax_rate: number }[]).filter((x) => !inPkgs.has(x.id));

    const { readJobFromEmails, DEFAULT_SERVES } = await import("@/lib/ai/auto-quote");
    const { orgAiKey } = await import("@/lib/ai/key");
    const today = todayISO(org.timezone);
    const job = await readJobFromEmails(await orgAiKey(org.id), { name: org.name, timezone: org.timezone }, today, messages, packages, addons);
    const pkg = job.packageName ? packages.find((p) => p.name.toLowerCase() === job.packageName!.toLowerCase()) : undefined;
    if (!pkg) fail("Couldn't tell which package fits from the emails — use “Price a job” to choose one.");
    const timed = needsTimes(pkg!.rules ?? {});
    // No service times: quote the package's minimum shift (2 hrs where it has none), from their start time or 9am, and flag it
    const rulesP = pkg!.rules ?? {};
    let assumedTimes: string | null = null;
    if (timed && (!job.start || !job.end)) {
      const len = Math.max(1, Number(rulesP.staff?.min_hours) || 2);
      const toT = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
      const at = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
      const gave = job.start ? "a start time only" : job.end ? "a finish time only" : "any service times";
      if (job.start) job.end = toT(at(job.start) + len * 60);
      else if (job.end) job.start = toT(Math.max(0, at(job.end) - len * 60));
      else { job.start = "09:00"; job.end = toT(9 * 60 + len * 60); }
      job.days = job.days.map((d, i) => (i === 0 ? { ...d, start: d.start ?? job.start, end: d.end ?? job.end } : d));
      assumedTimes = rulesP.pickup && !rulesP.staff
        ? `They didn't give a start time, so the pickup time is worked out for a ${job.start} start. Check the time with them.`
        : `They didn't give ${gave}, so it's quoted as ${len} hrs (${job.start}–${job.end})${rulesP.staff?.min_hours ? ", the minimum shift" : ""}. Check the times with them; they can also change the hours on their quote.`;
    }
    // Several days: each needs its times — a day without them takes day 1's
    const shifts = job.days.length >= 2 && job.start && job.end ? job.days.map((d) => ({ date: d.date, start: d.start ?? job.start!, end: d.end ?? job.end! })) : [];
    const assumedServes = timed && job.serves == null;
    // Small orders: a number in the flat band (e.g. 61 to 99 coffees, all $300) is quoted at the top of it, which costs the same
    const so = rulesP.per_serve?.small_order ?? null;
    const { roundUpServes } = await import("@/lib/pricing/engine");
    // Priced per person (e.g. 1.5 coffees each): only a number of people given → that many each
    const perPerson = Number(rulesP.per_serve?.per_person) || 0;
    const byPeople = timed && perPerson > 0 && !job.drinksGiven && job.people != null;
    const asked = timed ? (byPeople ? servesForPeople(job.people!, perPerson) : job.serves ?? DEFAULT_SERVES) : 0;
    const cupList = Number(((svcRows ?? []).find((x) => x.id === rulesP.per_serve?.service_id) as { unit_price: number } | undefined)?.unit_price ?? 0);
    const serves = timed && !assumedServes ? roundUpServes(asked, so, cupList) : asked;
    const roundedServes: { from: number } | null = serves !== asked ? { from: asked } : null;
    const { serviceHours, suggestedStaff } = await import("@/lib/pricing/engine");
    const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
    const staff = timed ? job.staff ?? suggestedStaff(pkg!.rules, serves, serviceHours(mins(job.start!), mins(job.end!))) : 0;
    const date = job.date ?? (ev?.event_date as string | null) ?? null;

    if (replace) {
      const { error: dI } = await supabase.from("quote_items").delete().eq("quote_id", q.id).eq("organisation_id", org.id);
      if (dI) fail(`Couldn't clear the current lines: ${dI.message}`);
      const { error: dS } = await supabase.from("quote_sections").delete().eq("quote_id", q.id).eq("organisation_id", org.id);
      if (dS) fail(`Couldn't clear the current sections: ${dS.message}`);
    }
    const added = await addPricedSection(q.id, { packageId: pkg!.id, start: timed ? job.start! : "", end: timed ? job.end! : "", serves, staff, includeDelivery: true, date, assumedServes, roundedServes,
      people: job.people,
      ...(timed && shifts.length ? { shifts } : {}) });
    if (!added.ok) fail(added.error);
    const section = added.data.section;
    const items = [...added.data.items];

    // Add-ons they asked about go in as optional lines (priced from the list), so they can tick them on their quote
    const wanted = job.extras.map((nm) => addons.find((a) => a.name === nm)).filter((a): a is (typeof addons)[number] => !!a);
    // A package's own extras (e.g. a tea station) are already in the section: one they asked for is ticked on, not added again
    const pkgExtras = new Set(packages.flatMap((p) => (p.rules?.extras ?? []).map((x) => x.service_id)));
    const own = new Set((rulesP.extras ?? []).map((x) => x.service_id));
    const picked = wanted.filter((a) => !pkgExtras.has(a.id));
    const tickOn = wanted.filter((a) => own.has(a.id)).map((a) => a.id);
    if (tickOn.length) {
      const { error: tErr } = await supabase.from("quote_items").update({ is_optional: false }).eq("section_id", section.id).eq("organisation_id", org.id).in("service_id", tickOn);
      if (tErr) fail(`Priced the job, but couldn't include what they asked for: ${tErr.message}`);
      for (const it of items) if (it.service_id && tickOn.includes(it.service_id)) it.is_optional = false;
      refresh(q);
    }
    if (picked.length) {
      const qty = (unit: string | null) => (/^(each|cup|cups|serve|serves)$/i.test((unit ?? "").trim()) ? Math.max(1, serves) : 1);
      const { data: ex, error: exErr } = await supabase.from("quote_items").insert(picked.map((a, i) => ({
        organisation_id: org.id, quote_id: q.id, section_id: section.id, name: a.name, description: a.description,
        quantity: qty(a.unit), unit: a.unit, unit_price: Number(a.unit_price), tax_rate: Number(a.tax_rate), position: items.length + i, service_id: a.id, is_optional: true,
      }))).select(ITEM_COLS);
      if (exErr) fail(`Priced the job, but couldn't add ${picked.map((a) => a.name).join(", ")}: ${exErr.message}`);
      items.push(...((ex ?? []) as QItem[]).map((i) => ({ ...i, quantity: Number(i.quantity), unit_price: Number(i.unit_price), tax_rate: Number(i.tax_rate), discount_percent: Number(i.discount_percent), discount_amount: Number(i.discount_amount ?? 0) })));
      refresh(q);
    }

    const notes = [...job.notes];
    if (picked.length) notes.unshift(`Added as optional extras they can tick on their quote: ${picked.map((a) => a.name).join(", ")}.`);
    if (tickOn.length) notes.unshift(`They asked for ${wanted.filter((a) => own.has(a.id)).map((a) => a.name).join(", ")}, so it's included.`);
    if (byPeople) notes.unshift(`They gave ${job.people} people, so it's quoted at ${perPerson} ${rulesP.serves_label ?? "serves"} each (${serves}). Their quote lets them change the number.`);
    const jobDaysSet = Array.isArray(ev?.days) ? (ev!.days as { date?: string }[]).map((d) => d.date).filter(Boolean) as string[] : [];
    if (shifts.length) {
      const span = shifts.map((d) => fmtDate(d.date)).join(", ");
      if (jobDaysSet.join() !== shifts.map((d) => d.date).join()) notes.unshift(`The emails ask for ${shifts.length} days (${span}), but the job is set for ${jobDaysSet.length >= 2 ? `${jobDaysSet.length} days` : ev?.event_date ? `one day (${fmtDate(ev.event_date as string)})` : "no date"} — set the job's dates to match so the calendar and cart booking cover every day.`);
      if (timed && job.serves != null) notes.push(`${serves} serves is for the whole job over ${shifts.length} days — change it if they'll want more than that each day.`);
    } else if (job.date && ev?.event_date && job.date !== ev.event_date) notes.unshift(`The emails say ${fmtDate(job.date)}, but the job is set for ${fmtDate(ev.event_date as string)} — check which is right.`);
    if (assumedServes) notes.unshift(`They didn't say how many, so it's quoted for ${DEFAULT_SERVES}. Their quote tells them and lets them change the number — the price updates for them.`);
    if (assumedTimes) notes.unshift(assumedTimes);
    if (roundedServes) notes.unshift(`They asked for ${roundedServes.from}, so it's quoted for ${serves}: anything in that range is the same price under the small-order rate. The quote email tells them.`);
    return { section, items, replaced: replace,
      read: { packageName: pkg!.name, date, start: job.start, end: job.end, serves, staff, assumedServes, ...(shifts.length ? { days: shifts } : {}), ...(picked.length ? { extras: picked.map((a) => a.name) } : {}) }, notes };
  });
}
