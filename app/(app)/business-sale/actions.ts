"use server";

import { revalidatePath } from "next/cache";
import { canManage, canUseSales, requireOrg } from "@/lib/context";
import { cleanKeyword, keywordIncome } from "@/lib/sales/pnl";
import { galleryDisplay, type GalleryDisplay } from "@/lib/sales/format";

type R<T> = { ok: true; data: T } | { ok: false; error: string };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const run = async <T,>(fn: () => Promise<T>): Promise<R<T>> => {
  try { return { ok: true, data: await fn() }; } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Something went wrong." }; }
};
const num = (v: unknown, max = 1e9) => { const n = Number(String(v ?? "").replace(/[^\d.-]/g, "")); return Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : 0; };
const numOrNull = (v: unknown, max = 1e9) => (v === null || v === undefined || String(v).trim() === "" ? null : num(v, max));
const txt = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);

async function managers() {
  const ctx = await requireOrg();
  if (!canUseSales(ctx.role, ctx.access)) throw new Error("Only owners, admins, managers and advisors with Business Sales can work on Business Sales.");
  return ctx;
}
async function ownUnit(id: string) {
  const ctx = await managers();
  if (!UUID.test(id)) throw new Error("That link isn't valid.");
  const { data, error } = await ctx.supabase.from("sale_units").select("id, name").eq("id", id).eq("organisation_id", ctx.org.id).maybeSingle();
  if (error) throw new Error(/sale_units/.test(error.message) ? "Run the database update 0110_business_sales.sql first." : error.message);
  if (!data) throw new Error("That business doesn't exist, or you can't see it.");
  return ctx;
}

export async function createUnit(i: { name: string; kind: "business" | "division" | "asset"; parent_id?: string | null }): Promise<R<{ id: string }>> {
  return run(async () => {
    const { supabase, org } = await managers();
    const name = txt(i.name, 120);
    if (name.length < 2) throw new Error("Give it a name, e.g. \"Tulip Tops café\".");
    const { data: locs } = await supabase.from("sale_square_locations").select("location_id").eq("organisation_id", org.id);
    const { data, error } = await supabase.from("sale_units").insert({
      organisation_id: org.id, name, kind: i.kind === "division" ? "division" : i.kind === "asset" ? "asset" : "business",
      parent_id: i.parent_id && UUID.test(i.parent_id) ? i.parent_id : null,
      // a whole business starts with every Square location; a division chooses its own
      square_location_ids: i.kind === "business" ? (locs ?? []).map((l) => l.location_id as string) : [],
    }).select("id").single();
    if (error) throw new Error(error.message);
    revalidatePath("/business-sale");
    return { id: data.id as string };
  });
}

export async function updateUnit(id: string, i: { name?: string; kind?: "business" | "division"; square_location_ids?: string[]; exclude_categories?: string[]; super_pct?: number; months?: number; notes?: string | null;
  /** the parts of the business (e.g. Café, Coffee Roastery), and which area each Square location belongs to */
  areas?: string[]; square_areas?: Record<string, string> }): Promise<R<undefined>> {
  return run(async () => {
    const { supabase, org } = await ownUnit(id);
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (i.name !== undefined) { const n = txt(i.name, 120); if (n.length < 2) throw new Error("Give it a name."); patch.name = n; }
    if (i.kind) patch.kind = i.kind === "division" ? "division" : "business";
    if (Array.isArray(i.square_location_ids)) patch.square_location_ids = i.square_location_ids.map((x) => txt(x, 64)).filter(Boolean).slice(0, 50);
    if (Array.isArray(i.exclude_categories)) patch.exclude_categories = [...new Set(i.exclude_categories.map((x) => txt(x, 120)).filter(Boolean))].slice(0, 200);
    if (i.super_pct !== undefined) patch.super_pct = num(i.super_pct, 50);
    if (i.months !== undefined) patch.months = Math.min(36, Math.max(1, Math.round(num(i.months, 36)) || 12));
    if (i.notes !== undefined) patch.notes = txt(i.notes, 4000) || null;
    if (Array.isArray(i.areas)) patch.areas = [...new Map(i.areas.map((x) => txt(x, 60)).filter(Boolean).map((x) => [x.toLowerCase(), x])).values()].slice(0, 20);
    if (i.square_areas && typeof i.square_areas === "object") patch.square_areas = Object.fromEntries(Object.entries(i.square_areas).map(([k, v]) => [txt(k, 64), txt(v, 60)]).filter(([k, v]) => k && v).slice(0, 50));
    const { error } = await supabase.from("sale_units").update(patch).eq("id", id).eq("organisation_id", org.id);
    if (error) throw new Error(error.message);
    revalidatePath(`/business-sale/${id}`);
    return undefined;
  });
}

export async function deleteUnit(id: string): Promise<R<undefined>> {
  return run(async () => {
    const { supabase, org } = await ownUnit(id);
    const { error } = await supabase.from("sale_units").delete().eq("id", id).eq("organisation_id", org.id);
    if (error) throw new Error(error.message);
    revalidatePath("/business-sale");
    return undefined;
  });
}

export interface StaffInput { role: string; headcount: number | string; pay_type: "annual" | "hourly"; annual?: number | string | null; hourly?: number | string | null; hours_per_shift?: number | string | null; shifts_per_week?: number | string | null; weeks_per_year?: number | string | null; super_pct?: number | string | null; notes?: string | null; source?: "manual" | "xero"; xero_employee_id?: string | null; share_pct?: number | string | null; addback?: boolean; area?: string | null }

/** Replace the unit's standard crew with this list. */
export async function saveStaff(unitId: string, list: StaffInput[]): Promise<R<undefined>> {
  return run(async () => {
    const { supabase, org } = await ownUnit(unitId);
    const rows = (Array.isArray(list) ? list : []).slice(0, 60).map((s, position) => {
      const role = txt(s.role, 80);
      if (!role) throw new Error("Every crew line needs a role, e.g. Chef or Barista.");
      const hourly = s.pay_type !== "annual";
      return {
        organisation_id: org.id, unit_id: unitId, role, position,
        headcount: num(s.headcount, 500) || 1, pay_type: hourly ? "hourly" : "annual",
        annual: hourly ? null : numOrNull(s.annual, 10_000_000), hourly: hourly ? numOrNull(s.hourly, 1000) : null,
        hours_per_shift: hourly ? numOrNull(s.hours_per_shift, 24) : null, shifts_per_week: hourly ? numOrNull(s.shifts_per_week, 21) : null,
        weeks_per_year: hourly ? (numOrNull(s.weeks_per_year, 53) ?? 52) : 52, super_pct: numOrNull(s.super_pct, 50), notes: txt(s.notes, 300) || null,
        addback: s.addback === true, area: txt(s.area, 60) || null,
        ...(s.source === "xero" && txt(s.xero_employee_id, 64) ? { source: "xero", xero_employee_id: txt(s.xero_employee_id, 64), share_pct: s.share_pct === undefined || s.share_pct === null || s.share_pct === "" ? 100 : num(s.share_pct, 100) } : {}),
      };
    });
    // people from Xero Payroll need database update 0113 — check before replacing anything
    if (rows.some((r) => "source" in r)) {
      const { error: colErr } = await supabase.from("sale_staff").select("source, xero_employee_id, share_pct").limit(1);
      if (colErr) throw new Error("Run the database update 0113_sale_payroll_requests.sql first to add people from Xero Payroll.");
      for (const r of rows) if (!("source" in r)) Object.assign(r, { source: "manual", xero_employee_id: null, share_pct: 100 });
    }
    const { error: dErr } = await supabase.from("sale_staff").delete().eq("unit_id", unitId).eq("organisation_id", org.id);
    if (dErr) throw new Error(dErr.message);
    if (rows.length) { const { error } = await supabase.from("sale_staff").insert(rows); if (error) throw new Error(error.message); }
    revalidatePath(`/business-sale/${unitId}`);
    return undefined;
  });
}

export interface ExpenseInput { kind: "cogs" | "wages" | "overhead"; source: "xero" | "manual"; xero_contact_id?: string | null; name: string; share_pct?: number | string; annual?: number | string | null; notes?: string | null;
  /** the seller's own group name (e.g. "Rent", "Chef"); addback: a cost a buyer wouldn't have */
  label?: string | null; addback?: boolean; area?: string | null }

/** Replace the unit's expense lines with this list. */
export async function saveExpenses(unitId: string, list: ExpenseInput[]): Promise<R<undefined>> {
  return run(async () => {
    const { supabase, org } = await ownUnit(unitId);
    const rows = (Array.isArray(list) ? list : []).slice(0, 300).map((e, position) => {
      const name = txt(e.name, 160);
      if (!name) throw new Error("Every expense needs a name.");
      const xero = e.source === "xero" && !!txt(e.xero_contact_id, 64);
      return {
        organisation_id: org.id, unit_id: unitId, position, name, kind: e.kind === "cogs" ? "cogs" : e.kind === "wages" ? "wages" : "overhead",
        label: txt(e.label, 60) || null, addback: e.addback === true, area: txt(e.area, 60) || null,
        source: xero ? "xero" : "manual", xero_contact_id: xero ? txt(e.xero_contact_id, 64) : null,
        share_pct: e.share_pct === undefined || e.share_pct === "" ? 100 : num(e.share_pct, 100),
        annual: xero ? null : numOrNull(e.annual, 100_000_000), notes: txt(e.notes, 300) || null,
      };
    });
    const { error: dErr } = await supabase.from("sale_expenses").delete().eq("unit_id", unitId).eq("organisation_id", org.id);
    if (dErr) throw new Error(dErr.message);
    if (rows.length) { const { error } = await supabase.from("sale_expenses").insert(rows); if (error) throw new Error(error.message); }
    revalidatePath(`/business-sale/${unitId}`);
    return undefined;
  });
}

export interface IncomeInput { kind: "account" | "contact" | "keyword"; ref: string; name: string; share_pct?: number | string; area?: string | null;
  /** account lines: customers (Xero contact ids) left out, e.g. Square deposits */
  exclude?: string[] }

/** Replace the unit's Xero income lines with this list. */
export async function saveIncome(unitId: string, list: IncomeInput[]): Promise<R<undefined>> {
  return run(async () => {
    const { supabase, org } = await ownUnit(unitId);
    const rows = (Array.isArray(list) ? list : []).slice(0, 100).map((x, position) => {
      const kw = x.kind === "keyword" ? cleanKeyword(x.ref) : "";
      if (x.kind === "keyword" && kw.length < 3) throw new Error("Use at least 3 letters for the words to look for.");
      const ref = x.kind === "keyword" ? kw : txt(x.ref, 64), name = x.kind === "keyword" ? kw : txt(x.name, 200);
      if (!ref || !name) throw new Error("Refresh the page and try again.");
      return { organisation_id: org.id, unit_id: unitId, position, kind: x.kind === "account" ? "account" : x.kind === "keyword" ? "keyword" : "contact", ref, name,
        share_pct: x.share_pct === undefined || x.share_pct === "" ? 100 : num(x.share_pct, 100), area: txt(x.area, 60) || null,
        exclude_refs: x.kind === "account" && Array.isArray(x.exclude) ? [...new Set(x.exclude.map((c) => txt(c, 64)).filter(Boolean))].slice(0, 50) : [] };
    });
    const { error: dErr } = await supabase.from("sale_income").delete().eq("unit_id", unitId).eq("organisation_id", org.id);
    if (dErr) throw new Error(/sale_income/.test(dErr.message) ? "Run the database update 0139_sale_areas_income.sql first." : dErr.message);
    if (rows.length) { const { error } = await supabase.from("sale_income").insert(rows); if (error) throw new Error(/kind_check/.test(error.message) ? "Run the database update 0142_sale_income_keywords.sql first." : error.message); }
    revalidatePath(`/business-sale/${unitId}`);
    return undefined;
  });
}

export interface KeywordMatch { doc: string; day: string; number: string | null; customer: string | null; account: string; description: string | null; reference: string | null; amount: number;
  /** counted here, or already counted in an income account on this unit (its name) */
  counted: boolean; inAccount: string | null; mentions: boolean }

/** Every Xero invoice (last 3 years) with a line or reference mentioning `keyword`, line by line: counted here, or
 *  already counted in one of `accounts` (income accounts on this unit). */
export async function previewKeyword(unitId: string, keyword: string, accounts: string[]): Promise<R<{ keyword: string; total: number; invoices: number; inAccounts: number; lines: KeywordMatch[] }>> {
  return run(async () => {
    const { supabase, org } = await ownUnit(unitId);
    const kw = cleanKeyword(keyword);
    if (kw.length < 3) throw new Error("Type at least 3 letters to look for.");
    const all: Record<string, unknown>[] = [];
    for (let a = 0; a < 50_000; a += 1000) {
      const { data, error } = await supabase.from("sale_xero_income_lines").select("doc_id, day, month, doc_number, contact_name, account_code, description, reference, amount")
        .eq("organisation_id", org.id).order("id").range(a, a + 999);
      if (error) throw new Error(/sale_xero_income_lines/.test(error.message) ? "Run the database update 0142_sale_income_keywords.sql first, then press “Refresh from Xero”." : error.message);
      all.push(...((data ?? []) as Record<string, unknown>[]));
      if ((data ?? []).length < 1000) break;
    }
    if (!all.length) throw new Error("No Xero invoice lines brought in yet — press “Refresh from Xero” above, then look again.");
    const { data: names } = await supabase.from("sale_xero_income").select("ref, name").eq("organisation_id", org.id).eq("kind", "account");
    const nameOf = new Map(((names ?? []) as { ref: string; name: string }[]).map((x) => [x.ref, x.name]));
    const rows = all.map((x) => ({ ...x, doc_id: (x.doc_id as string | null) ?? null, month: String(x.month), account_code: String(x.account_code), description: (x.description as string | null) ?? null, reference: (x.reference as string | null) ?? null, amount: Number(x.amount) }));
    const acc = [...new Set((Array.isArray(accounts) ? accounts : []).map((a) => txt(a, 64)).filter(Boolean))];
    const r = keywordIncome([...acc.map((ref) => ({ kind: "account" as const, ref, name: ref, share_pct: 100 })), { kind: "keyword", ref: kw, name: kw, share_pct: 100 }], rows);
    const lines: KeywordMatch[] = rows.filter((x) => r.counted.has(x) || r.skipped.has(x)).map((x) => {
      const o = x as unknown as Record<string, unknown>;
      const inAcc = r.skipped.get(x);
      return { doc: String(x.doc_id ?? ""), day: String(o.day), number: (o.doc_number as string | null) ?? null, customer: (o.contact_name as string | null) ?? null, account: nameOf.get(x.account_code) ?? x.account_code,
        description: x.description, reference: x.reference, amount: x.amount, counted: r.counted.has(x), inAccount: inAcc ? (nameOf.get(inAcc) ?? inAcc) : null, mentions: r.mentions.has(x) };
    }).sort((p, q) => (p.day === q.day ? p.doc.localeCompare(q.doc) : p.day < q.day ? 1 : -1));
    const sum = (f: (x: KeywordMatch) => boolean) => Math.round(lines.filter(f).reduce((t, x) => t + x.amount, 0) * 100) / 100;
    return { keyword: kw, total: sum((x) => x.counted), inAccounts: sum((x) => !x.counted), invoices: new Set(lines.map((x) => x.doc)).size, lines };
  });
}

/** Bring in Square sales (carries on from where the last run stopped; call again while `partial`). */
export async function syncSquare(full = false): Promise<R<{ message: string; partial: boolean; done: number; total: number }>> {
  return run(async () => {
    const { supabase, org, user, role } = await managers();
    if (!canManage(role)) throw new Error("Refreshing from Xero or Square is for the owner and managers — it also refreshes automatically every night.");
    const { buildContext } = await import("@/lib/integrations/sync-runner");
    const ctx = await buildContext(supabase, "user", org.id, "square", user.id);
    const { syncSquareSales } = await import("@/lib/sales/square-sync");
    const r = await syncSquareSales(ctx, { full });
    await supabase.from("integrations").update({ status: "connected", last_sync_at: new Date().toISOString(), last_sync_status: r.partial ? "partial" : "success", last_error: null }).eq("id", ctx.integration.id);
    revalidatePath("/business-sale", "layout");
    return { message: r.message, partial: !!r.partial, done: r.done ?? 0, total: r.total ?? 0 };
  });
}

/** Refresh what each Xero supplier was paid per month. */
export async function syncSupplierSpend(): Promise<R<{ message: string }>> {
  return run(async () => {
    const { supabase, org, user, role } = await managers();
    if (!canManage(role)) throw new Error("Refreshing from Xero or Square is for the owner and managers — it also refreshes automatically every night.");
    const { buildContext } = await import("@/lib/integrations/sync-runner");
    const ctx = await buildContext(supabase, "user", org.id, "xero", user.id);
    const { syncXeroSpend } = await import("@/lib/sales/xero-spend");
    // The latest 6 months only: three years in one go is more than a server request can finish in
    // (it timed out and saved nothing). Older months were loaded before and don't change; the
    // nightly sync keeps the last 3 months fresh.
    const r = await syncXeroSpend(ctx, 6);
    // income too (accounts, customers and who paid into each account) — any problem is shown, not hidden
    const { syncXeroIncome } = await import("@/lib/sales/xero-income");
    let incNote = "";
    try { const inc = await syncXeroIncome(ctx, 6); incNote = `, ${inc.accounts} income accounts and ${inc.customers} customers`; }
    catch (e) { incNote = ` — but the income didn't come in: ${e instanceof Error ? e.message : String(e)}`; }
    revalidatePath("/business-sale", "layout");
    return { message: `Updated from Xero: ${r.suppliers} suppliers${incNote} over the last ${r.months} months.` };
  });
}

/** Refresh just the Xero income (accounts, customers and who paid into each account). */
export async function syncIncome(): Promise<R<{ message: string }>> {
  return run(async () => {
    const { supabase, org, user, role } = await managers();
    if (!canManage(role)) throw new Error("Refreshing from Xero or Square is for the owner and managers — it also refreshes automatically every night.");
    const { buildContext } = await import("@/lib/integrations/sync-runner");
    const ctx = await buildContext(supabase, "user", org.id, "xero", user.id);
    const { syncXeroIncome } = await import("@/lib/sales/xero-income");
    const inc = await syncXeroIncome(ctx);
    revalidatePath("/business-sale", "layout");
    return { message: `Xero income updated: ${inc.accounts} income accounts and ${inc.customers} customers, with who paid into each account.` };
  });
}

async function ownListing(id: string) {
  const ctx = await managers();
  if (!UUID.test(id)) throw new Error("That link isn't valid.");
  const { data, error } = await ctx.supabase.from("sale_listings").select("id, unit_id, tour").eq("id", id).eq("organisation_id", ctx.org.id).maybeSingle();
  if (error) throw new Error(/sale_listings/.test(error.message) ? "Run the database update 0111_sale_listing_tour.sql first." : error.message);
  if (!data) throw new Error("That listing doesn't exist, or you can't see it.");
  return { ...ctx, listing: data as { id: string; unit_id: string | null; tour: { id: string; enabled?: boolean }[] } };
}

/** Show or hide rooms of the 360° walkthrough (hidden rooms stay, buyers just don't see them). */
export async function saveTourScenesShown(listingId: string, shown: Record<string, boolean>): Promise<R<undefined>> {
  return run(async () => {
    const { supabase, org, listing } = await ownListing(listingId);
    const tour = (Array.isArray(listing.tour) ? listing.tour : []).map((s) => (s.id in shown ? { ...s, enabled: !!shown[s.id] } : s));
    const { error } = await supabase.from("sale_listings").update({ tour, updated_at: new Date().toISOString() }).eq("id", listingId).eq("organisation_id", org.id);
    if (error) throw new Error(error.message);
    if (listing.unit_id) revalidatePath(`/business-sale/${listing.unit_id}`);
    return undefined;
  });
}

/** Which equipment is included in the sale. */
export async function saveEquipmentIncluded(listingId: string, included: Record<string, boolean>): Promise<R<undefined>> {
  return run(async () => {
    const { supabase, org, listing } = await ownListing(listingId);
    const ids = Object.keys(included).filter((k) => UUID.test(k)).slice(0, 2000);
    const on = ids.filter((k) => included[k]), off = ids.filter((k) => !included[k]);
    for (const [list, v] of [[on, true], [off, false]] as const) {
      if (!list.length) continue;
      const { error } = await supabase.from("sale_equipment").update({ included: v }).eq("listing_id", listingId).eq("organisation_id", org.id).in("id", list);
      if (error) throw new Error(error.message);
    }
    if (listing.unit_id) revalidatePath(`/business-sale/${listing.unit_id}`);
    return undefined;
  });
}

/** Save the whole 360° walkthrough (rooms, arrows, sound clips) from the tour builder. */
export async function saveTour(listingId: string, spaces: unknown): Promise<R<undefined>> {
  return run(async () => {
    const { supabase, org, listing } = await ownListing(listingId);
    if (!Array.isArray(spaces)) throw new Error("Nothing to save.");
    const url = (v: unknown) => { const s = txt(v, 1000); return /^https:\/\//.test(s) ? s : undefined; };
    const deg = (v: unknown) => (v === undefined || v === null || v === "" || !Number.isFinite(Number(v)) ? undefined : ((Math.round(Number(v)) % 360) + 360) % 360);
    const unit = (v: unknown) => Math.min(1, Math.max(0, Number(v) || 0));
    const list = (spaces as Record<string, unknown>[]).slice(0, 120);
    const ids = new Set(list.map((s) => txt(s.id, 80)));
    let start = false;
    const tour = list.map((s) => {
      const isStart = !start && !!s.isStartScene;
      if (isStart) start = true;
      const pins = (Array.isArray(s.pins) ? (s.pins as Record<string, unknown>[]) : []).slice(0, 80).map((p) => {
        const pos = (p.position ?? {}) as { x?: unknown; y?: unknown };
        const type = p.type === "audio" ? "audio" : "navigation";
        const target = txt(p.targetSpaceId, 80);
        return {
          id: txt(p.id, 80) || `pin-${Math.random().toString(36).slice(2, 10)}`, type, title: txt(p.title, 120), description: txt(p.description, 1000),
          position: { x: unit(pos.x), y: unit(pos.y) },
          ...(type === "navigation" && target && ids.has(target) ? { targetSpaceId: target } : {}),
          ...(type === "navigation" && deg(p.targetYaw) !== undefined ? { targetYaw: deg(p.targetYaw) } : {}),
          ...(type === "audio" && url(p.audioUrl) ? { audioUrl: url(p.audioUrl), audioName: txt(p.audioName, 120) || txt(p.title, 120) } : {}),
          ...(p.heightMetres !== undefined && Number.isFinite(Number(p.heightMetres)) ? { heightMetres: Number(p.heightMetres) } : {}),
          requiresNDA: !!p.requiresNDA,
        };
      });
      return {
        id: txt(s.id, 80), name: txt(s.name, 120) || "Room", panoramaUrl: url(s.panoramaUrl) ?? "", isStartScene: isStart,
        ...(deg(s.defaultYaw) !== undefined ? { defaultYaw: deg(s.defaultYaw) } : {}),
        panoramaStartYaw: deg(s.panoramaStartYaw) ?? 0,
        ...(s.groundPitch !== undefined && Number.isFinite(Number(s.groundPitch)) ? { groundPitch: Number(s.groundPitch) } : {}),
        autoPan: !!s.autoPan, ...(s.enabled === false ? { enabled: false } : {}),
        ...(url(s.audioUrl) ? { audioUrl: url(s.audioUrl), audioName: txt(s.audioName, 120) } : {}),
        pins,
      };
    }).filter((s) => s.id);
    if (!start && tour[0]) tour[0].isStartScene = true;
    const { error } = await supabase.from("sale_listings").update({ tour, updated_at: new Date().toISOString() }).eq("id", listingId).eq("organisation_id", org.id);
    if (error) throw new Error(error.message);
    if (listing.unit_id) revalidatePath(`/business-sale/${listing.unit_id}`);
    return undefined;
  });
}

export interface SectionInput { id?: string; key?: string; title: string; subtitle?: string | null; body?: string | null; bullets?: string[]; visibility: "public" | "buyers" | "hidden" }

/** Save one report section (new when it has no id). */
export async function saveSection(listingId: string, s: SectionInput): Promise<R<{ id: string }>> {
  return run(async () => {
    const { supabase, org, listing } = await ownListing(listingId);
    const title = txt(s.title, 160);
    if (!title) throw new Error("Give the section a title.");
    const row = {
      title, subtitle: txt(s.subtitle, 300) || null, body: txt(s.body, 20000) || null,
      bullets: (Array.isArray(s.bullets) ? s.bullets : []).map((b) => txt(b, 500)).filter(Boolean).slice(0, 60),
      visibility: s.visibility === "public" || s.visibility === "hidden" ? s.visibility : "buyers", updated_at: new Date().toISOString(),
    };
    let id = s.id && UUID.test(s.id) ? s.id : null;
    if (id) {
      const { error } = await supabase.from("sale_report_sections").update(row).eq("id", id).eq("listing_id", listingId).eq("organisation_id", org.id);
      if (error) throw new Error(error.message);
    } else {
      const { data: last } = await supabase.from("sale_report_sections").select("position").eq("listing_id", listingId).order("position", { ascending: false }).limit(1).maybeSingle();
      const key = (txt(s.key, 60) || title.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "section") + "_" + Math.random().toString(36).slice(2, 6);
      const { data, error } = await supabase.from("sale_report_sections").insert({ ...row, organisation_id: org.id, listing_id: listingId, key, position: (Number(last?.position) || 0) + 1 }).select("id").single();
      if (error) throw new Error(/sale_report_sections/.test(error.message) ? "Run the database update 0112_sale_report_buyers.sql first." : error.message);
      id = data.id as string;
    }
    if (listing.unit_id) revalidatePath(`/business-sale/${listing.unit_id}`);
    return { id: id! };
  });
}

export async function deleteSection(listingId: string, id: string): Promise<R<undefined>> {
  return run(async () => {
    const { supabase, org, listing } = await ownListing(listingId);
    if (!UUID.test(id)) throw new Error("That section isn't valid.");
    const { error } = await supabase.from("sale_report_sections").delete().eq("id", id).eq("listing_id", listingId).eq("organisation_id", org.id);
    if (error) throw new Error(error.message);
    if (listing.unit_id) revalidatePath(`/business-sale/${listing.unit_id}`);
    return undefined;
  });
}

/** Move a section up or down. */
export async function moveSection(listingId: string, id: string, dir: -1 | 1): Promise<R<undefined>> {
  return run(async () => {
    const { supabase, org, listing } = await ownListing(listingId);
    const { data } = await supabase.from("sale_report_sections").select("id, position").eq("listing_id", listingId).eq("organisation_id", org.id).order("position");
    const rows = (data ?? []) as { id: string; position: number }[];
    const i = rows.findIndex((r) => r.id === id), j = i + dir;
    if (i < 0 || j < 0 || j >= rows.length) return undefined;
    [rows[i], rows[j]] = [rows[j], rows[i]];
    for (let k = 0; k < rows.length; k++) if (rows[k].position !== k + 1) await supabase.from("sale_report_sections").update({ position: k + 1 }).eq("id", rows[k].id);
    if (listing.unit_id) revalidatePath(`/business-sale/${listing.unit_id}`);
    return undefined;
  });
}

/** The listing's public page: its name, web address, public or private, NDA. */
export async function savePageSettings(listingId: string, i: { title: string; slug: string; is_public: boolean; nda_required: boolean; nda_text: string | null }): Promise<R<undefined>> {
  return run(async () => {
    const { supabase, org, listing } = await ownListing(listingId);
    const title = txt(i.title, 160);
    if (title.length < 2) throw new Error("Give the listing a name.");
    const slug = txt(i.slug, 80).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (slug.length < 3) throw new Error("The web address needs at least 3 letters or numbers, e.g. bean-culture-roastery.");
    const { error } = await supabase.from("sale_listings").update({ title, slug, is_public: !!i.is_public, nda_required: !!i.nda_required, nda_text: txt(i.nda_text, 8000) || null, updated_at: new Date().toISOString() }).eq("id", listingId).eq("organisation_id", org.id);
    if (error) throw new Error(/sale_listings_slug|duplicate/.test(error.message) ? "That web address is taken — try another." : /slug|is_public|nda_/.test(error.message) ? "Run the database update 0112_sale_report_buyers.sql first." : error.message);
    if (listing.unit_id) revalidatePath(`/business-sale/${listing.unit_id}`);
    return undefined;
  });
}

/** Give a buyer access: they get their own private link. */
export async function addBuyer(listingId: string, i: { name: string; email?: string; phone?: string; company?: string; notes?: string }): Promise<R<{ id: string }>> {
  return run(async () => {
    const { supabase, org, listing } = await ownListing(listingId);
    const name = txt(i.name, 120);
    if (name.length < 2) throw new Error("Add the buyer's name.");
    const email = txt(i.email, 200).toLowerCase();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("That email doesn't look right.");
    const { randomBytes } = await import("node:crypto");
    const token = randomBytes(24).toString("base64url");
    const { data, error } = await supabase.from("sale_buyers").insert({ organisation_id: org.id, listing_id: listingId, name, email: email || null, phone: txt(i.phone, 40) || null, company: txt(i.company, 160) || null, notes: txt(i.notes, 1000) || null, token }).select("id").single();
    if (error) throw new Error(/sale_buyers/.test(error.message) ? "Run the database update 0112_sale_report_buyers.sql first." : error.message);
    if (listing.unit_id) revalidatePath(`/business-sale/${listing.unit_id}`);
    return { id: data.id as string };
  });
}

/** Approve, turn off (revoke) or turn back on a buyer's link. */
export async function setBuyerStatus(listingId: string, buyerId: string, status: "approved" | "revoked" | "restore" | "invite"): Promise<R<undefined>> {
  return run(async () => {
    const { supabase, org, listing } = await ownListing(listingId);
    if (!UUID.test(buyerId)) throw new Error("That buyer isn't valid.");
    const { data: b } = await supabase.from("sale_buyers").select("nda_signed_at").eq("id", buyerId).eq("listing_id", listingId).maybeSingle();
    if (!b) throw new Error("That buyer doesn't exist.");
    const next = status === "restore" || status === "invite" ? (b.nda_signed_at ? "nda_signed" : "invited") : status;
    const { error } = await supabase.from("sale_buyers").update({ status: next }).eq("id", buyerId).eq("listing_id", listingId).eq("organisation_id", org.id);
    if (error) throw new Error(error.message);
    if (listing.unit_id) revalidatePath(`/business-sale/${listing.unit_id}`);
    return undefined;
  });
}

/** Start a listing (buyer page, tour, report, buyers) for a business or division that doesn't have one. */
export async function createListing(unitId: string): Promise<R<{ id: string }>> {
  return run(async () => {
    const { supabase, org } = await ownUnit(unitId);
    const { data: u } = await supabase.from("sale_units").select("name, kind").eq("id", unitId).single();
    const title = (u?.name as string) || "Business for sale";
    const base = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "for-sale";
    const { data, error } = await supabase.from("sale_listings").insert({ organisation_id: org.id, unit_id: unitId, title, slug: `${base}-${Math.random().toString(36).slice(2, 6)}`, status: "draft",
      // an asset (e.g. a food trailer) has no private figures, so no confidentiality agreement to start with
      ...(u?.kind === "asset" ? { nda_required: false, tour_settings: { display: "slideshow" } } : {}) }).select("id").single();
    if (error) throw new Error(/slug/.test(error.message) ? "Run the database update 0112_sale_report_buyers.sql first." : error.message);
    revalidatePath(`/business-sale/${unitId}`);
    return { id: data.id as string };
  });
}

/** Save how the sales page reads (coffee categories, public numbers, headline, terms of sale, valuation). */
export async function savePageContent(listingId: string, page: unknown): Promise<R<undefined>> {
  return run(async () => {
    const { supabase, org, listing } = await ownListing(listingId);
    const { readPage } = await import("@/lib/sales/page-settings");
    const p = readPage({ page });
    const clean = {
      ...p,
      coffee_categories: p.coffee_categories ? [...new Set(p.coffee_categories.map((c) => txt(c, 120)).filter(Boolean))].slice(0, 100) : null,
      headline: txt(p.headline, 300),
      terms: p.terms.slice(0, 30).map((t) => ({ ...t, id: txt(t.id, 40) || Math.random().toString(36).slice(2, 10), title: txt(t.title, 160), text: txt(t.text, 4000), categories: t.categories.map((c) => txt(c, 120)).filter(Boolean).slice(0, 30) })).filter((t) => t.title || t.text),
      valuation: { ...p.valuation, multiple: Math.min(20, Math.max(0.1, p.valuation.multiple)), addbacks: p.valuation.addbacks.slice(0, 40).map((a) => ({ label: txt(a.label, 160), amount: Math.round(Math.max(-1e9, Math.min(1e9, a.amount))) })) },
    };
    const { data: cur } = await supabase.from("sale_listings").select("details").eq("id", listingId).single();
    const details = { ...((cur?.details as Record<string, unknown>) ?? {}), page: clean };
    const { error } = await supabase.from("sale_listings").update({ details, updated_at: new Date().toISOString() }).eq("id", listingId).eq("organisation_id", org.id);
    if (error) throw new Error(error.message);
    if (listing.unit_id) revalidatePath(`/business-sale/${listing.unit_id}`);
    return undefined;
  });
}

/** Bring in what Xero Payroll paid each person (call again while `partial`). */
export async function syncPayroll(): Promise<R<{ message: string; partial: boolean; done: number; total: number }>> {
  return run(async () => {
    const { supabase, org, user, role } = await managers();
    if (!canManage(role)) throw new Error("Refreshing from Xero or Square is for the owner and managers — it also refreshes automatically every night.");
    const { buildContext } = await import("@/lib/integrations/sync-runner");
    const ctx = await buildContext(supabase, "user", org.id, "xero", user.id);
    const { syncPayrollHistory } = await import("@/lib/sales/payroll-sync");
    const r = await syncPayrollHistory(ctx);
    revalidatePath("/business-sale", "layout");
    return r;
  });
}

/**
 * Build a division's buyer page from the main one: copy the tour rooms it should show (arrows to rooms left out
 * are dropped), the equipment of the chosen divisions, and (optionally) the report sections. Copies, so each
 * listing can then be changed on its own.
 */
export async function copyFromListing(targetId: string, sourceId: string, pick: { rooms: string[]; divisions: string[]; sections: boolean }): Promise<R<{ rooms: number; equipment: number; sections: number }>> {
  return run(async () => {
    const { supabase, org, listing } = await ownListing(targetId);
    if (!UUID.test(sourceId) || sourceId === targetId) throw new Error("Choose the listing to copy from.");
    const { data: src } = await supabase.from("sale_listings").select("id, tour, tour_settings, photos").eq("id", sourceId).eq("organisation_id", org.id).maybeSingle();
    if (!src) throw new Error("That listing doesn't exist.");
    const want = new Set((pick.rooms ?? []).map(String));
    type Room = { id: string; isStartScene?: boolean; pins?: { targetSpaceId?: string; type?: string }[] };
    const rooms = ((src.tour ?? []) as Room[]).filter((s) => want.has(s.id))
      .map((s) => ({ ...s, pins: (s.pins ?? []).filter((p) => p.type !== "navigation" || !p.targetSpaceId || want.has(p.targetSpaceId)) }));
    if (rooms.length && !rooms.some((r) => r.isStartScene)) rooms[0].isStartScene = true;
    let start = false;
    for (const r of rooms) { if (r.isStartScene && !start) start = true; else r.isStartScene = false; }
    const { error } = await supabase.from("sale_listings").update({ tour: rooms, tour_settings: src.tour_settings ?? {}, updated_at: new Date().toISOString() }).eq("id", targetId).eq("organisation_id", org.id);
    if (error) throw new Error(error.message);
    let equipment = 0;
    const divs = (pick.divisions ?? []).map((d) => String(d));
    if (divs.length) {
      const { data: eq } = await supabase.from("sale_equipment").select("name, category, division, brand, condition, secondhand_value, replacement_cost, included, position").eq("listing_id", sourceId);
      const rows = ((eq ?? []) as Record<string, unknown>[]).filter((e) => divs.includes(String(e.division ?? "General")))
        .map((e) => ({ ...e, organisation_id: org.id, listing_id: targetId }));
      await supabase.from("sale_equipment").delete().eq("listing_id", targetId).eq("organisation_id", org.id);
      if (rows.length) { const { error: e2 } = await supabase.from("sale_equipment").insert(rows); if (e2) throw new Error(e2.message); }
      equipment = rows.length;
    }
    let sections = 0;
    if (pick.sections) {
      const { data: secs } = await supabase.from("sale_report_sections").select("key, title, subtitle, body, bullets, table_data, visibility, position, source").eq("listing_id", sourceId);
      const rows = ((secs ?? []) as Record<string, unknown>[]).map((x) => ({ ...x, organisation_id: org.id, listing_id: targetId }));
      if (rows.length) {
        const { error: e3 } = await supabase.from("sale_report_sections").upsert(rows, { onConflict: "listing_id,key", ignoreDuplicates: true });
        if (e3) throw new Error(e3.message);
      }
      sections = rows.length;
    }
    if (listing.unit_id) revalidatePath(`/business-sale/${listing.unit_id}`);
    return { rooms: rooms.length, equipment, sections };
  });
}

export interface EquipmentInput { id?: string; name: string; category?: string | null; division?: string | null; brand?: string | null; condition?: string | null; secondhand_value: number | string; replacement_cost: number | string; included: boolean }

/** Add or change one equipment item (new when it has no id). */
export async function saveEquipmentItem(listingId: string, e: EquipmentInput): Promise<R<undefined>> {
  return run(async () => {
    const { supabase, org, listing } = await ownListing(listingId);
    const name = txt(e.name, 200);
    if (!name) throw new Error("Give the item a name.");
    const row = { name, category: txt(e.category, 80) || null, division: txt(e.division, 80) || null, brand: txt(e.brand, 80) || null, condition: txt(e.condition, 40) || null, secondhand_value: num(e.secondhand_value, 1e8), replacement_cost: num(e.replacement_cost, 1e8), included: !!e.included };
    if (e.id && UUID.test(e.id)) {
      const { error } = await supabase.from("sale_equipment").update(row).eq("id", e.id).eq("listing_id", listingId).eq("organisation_id", org.id);
      if (error) throw new Error(error.message);
    } else {
      const { data: last } = await supabase.from("sale_equipment").select("position").eq("listing_id", listingId).order("position", { ascending: false }).limit(1).maybeSingle();
      const { error } = await supabase.from("sale_equipment").insert({ ...row, organisation_id: org.id, listing_id: listingId, position: (Number(last?.position) || 0) + 1 });
      if (error) throw new Error(error.message);
    }
    if (listing.unit_id) revalidatePath(`/business-sale/${listing.unit_id}`);
    return undefined;
  });
}

export async function deleteEquipmentItem(listingId: string, id: string): Promise<R<undefined>> {
  return run(async () => {
    const { supabase, org, listing } = await ownListing(listingId);
    if (!UUID.test(id)) throw new Error("That item isn't valid.");
    const { error } = await supabase.from("sale_equipment").delete().eq("id", id).eq("listing_id", listingId).eq("organisation_id", org.id);
    if (error) throw new Error(error.message);
    if (listing.unit_id) revalidatePath(`/business-sale/${listing.unit_id}`);
    return undefined;
  });
}

/* ---------- listing basics, gallery, documents (any listing; an asset listing uses only these) ---------- */

export interface ListingBasics {
  askingPrice?: number | string | null; askingPriceMin?: number | string | null; askingPriceMax?: number | string | null;
  description?: string | null; category?: string | null; subcategory?: string | null; suburb?: string | null; state?: string | null;
  /** e.g. Length 4.2 m, Power 3 × 15 A — shown as a table */
  specs?: { label: string; value: string }[];
  /** what it costs to buy new (e.g. from the manufacturer's quote) */
  replacementCost?: number | string | null; replacementNote?: string | null;
  /** the asking price / cost to buy new are plus GST (shown "+ GST") */
  askingPriceGst?: boolean; replacementGst?: boolean;
}

/** Save the listing's headline details (asking price, description, place, specs, cost to buy new). */
export async function saveListingBasics(listingId: string, b: ListingBasics): Promise<R<undefined>> {
  return run(async () => {
    const { supabase, org, listing } = await ownListing(listingId);
    const money = (v: unknown) => (v === null || v === undefined || v === "" ? null : Math.max(0, Math.min(1e10, num(v, 1e10))));
    const { data: cur } = await supabase.from("sale_listings").select("details").eq("id", listingId).single();
    const details: Record<string, unknown> = { ...((cur?.details as Record<string, unknown>) ?? {}) };
    Object.assign(details, {
      askingPrice: money(b.askingPrice), askingPriceMin: money(b.askingPriceMin), askingPriceMax: money(b.askingPriceMax),
      description: txt(b.description, 2000) || null, category: txt(b.category, 80) || null, subcategory: txt(b.subcategory, 80) || null,
      suburb: txt(b.suburb, 80) || null, state: txt(b.state, 20) || null,
      specs: (Array.isArray(b.specs) ? b.specs : []).map((s) => ({ label: txt(s.label, 80), value: txt(s.value, 300) })).filter((s) => s.label || s.value).slice(0, 60),
      replacementCost: money(b.replacementCost), replacementNote: txt(b.replacementNote, 300) || null,
      askingPriceGst: b.askingPriceGst === true, replacementGst: b.replacementGst === true,
    });
    const { error } = await supabase.from("sale_listings").update({ details, updated_at: new Date().toISOString() }).eq("id", listingId).eq("organisation_id", org.id);
    if (error) throw new Error(error.message);
    if (listing.unit_id) revalidatePath(`/business-sale/${listing.unit_id}`);
    return undefined;
  });
}

export interface GalleryPhoto { url: string; caption?: string | null }

/** Save the photo gallery (in order; the first is the cover) and how the top of the buyer page shows. */
export async function saveGallery(listingId: string, photos: GalleryPhoto[], display: GalleryDisplay): Promise<R<undefined>> {
  return run(async () => {
    const { supabase, org, listing } = await ownListing(listingId);
    const { data: cur } = await supabase.from("sale_listings").select("tour_settings, report_images").eq("id", listingId).single();
    // photos already on the listing (e.g. brought in from the old listing site) keep their own details
    const had = new Map(((Array.isArray(cur?.report_images) ? cur.report_images : []) as Record<string, unknown>[]).map((x) => [String(x.url), x]));
    const ok = (u: string) => /^https:\/\/[^\s]+$/.test(u) && (had.has(u) || u.includes("/storage/v1/object/public/sale-media/"));
    const report_images = (Array.isArray(photos) ? photos : []).filter((p) => p && ok(String(p.url))).slice(0, 80)
      .map((p, i) => ({ ...(had.get(String(p.url)) ?? { role: "gallery" }), url: String(p.url), caption: txt(p.caption, 200) || null, primary: i === 0 }));
    const tour_settings = { ...((cur?.tour_settings as Record<string, unknown>) ?? {}), display: galleryDisplay(display) };
    const { error } = await supabase.from("sale_listings").update({ report_images, tour_settings, updated_at: new Date().toISOString() }).eq("id", listingId).eq("organisation_id", org.id);
    if (error) throw new Error(error.message);
    if (listing.unit_id) revalidatePath(`/business-sale/${listing.unit_id}`);
    return undefined;
  });
}

export interface SaleDocument { name: string; path: string; visibility: "public" | "buyers" }

/** Save the documents (files in the private sale-docs bucket; buyers get short-lived links). */
export async function saveDocuments(listingId: string, docs: SaleDocument[]): Promise<R<undefined>> {
  return run(async () => {
    const { supabase, org, listing } = await ownListing(listingId);
    const documents = (Array.isArray(docs) ? docs : []).slice(0, 30).map((d) => ({ name: txt(d.name, 160) || "Document", path: txt(d.path, 300), visibility: d.visibility === "public" ? "public" : "buyers" }))
      .filter((d) => d.path.startsWith(`${org.id}/`));
    const { data: cur } = await supabase.from("sale_listings").select("details").eq("id", listingId).single();
    const details = { ...((cur?.details as Record<string, unknown>) ?? {}), documents };
    const { error } = await supabase.from("sale_listings").update({ details, updated_at: new Date().toISOString() }).eq("id", listingId).eq("organisation_id", org.id);
    if (error) throw new Error(error.message);
    if (listing.unit_id) revalidatePath(`/business-sale/${listing.unit_id}`);
    return undefined;
  });
}
