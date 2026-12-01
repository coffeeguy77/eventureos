"use server";

import { revalidatePath } from "next/cache";
import { canManage, requireOrg } from "@/lib/context";
import { actorName, logActivity } from "@/lib/activity";
import { importFlags, importRow, type RawRow } from "@/lib/printing/guide";
import guideRows from "@/lib/printing/data/price-guide-2026.json";
import guideCats from "@/lib/printing/data/price-guide-categories.json";

/** The sign price guide (office): search it while quoting, check and edit prices, import the guide. */
type R<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
const UUID = /^[0-9a-f-]{36}$/i;
const MISSING = (m: string) => (/print_price_|does not exist|could not find/i.test(m) ? "The price guide needs its database update first (0134_print_price_guide.sql)." : m);
const err = (e: unknown) => MISSING(e instanceof Error ? e.message : String(e));
async function manager() {
  const ctx = await requireOrg();
  if (!canManage(ctx.role)) throw new Error("Only owners, admins and managers can use Printing.");
  return ctx;
}

export interface GuideRow { id: string; ref: string; category: string; product: string; variant: string | null; unit: string; price_cents: number | null; minimum_cents: number | null; reviewed: boolean; enabled: boolean; flag: string | null }
const COLS = "id, ref, category, product, variant, unit, price_cents, minimum_cents, reviewed, enabled, flag";

/** Find price guide rows while quoting (every word must match). Unreviewed rows are included and marked. */
export async function searchGuide(q: string, category?: string | null): Promise<R<GuideRow[]>> {
  try {
    const { supabase, org } = await manager();
    let query = supabase.from("print_price_items").select(COLS).eq("organisation_id", org.id).order("category").order("position").limit(60);
    if (category) query = query.eq("category", category);
    for (const w of String(q ?? "").trim().toLowerCase().replace(/[%_,()*]/g, " ").split(/\s+/).filter(Boolean).slice(0, 5)) {
      query = query.or(`product.ilike.%${w}%,variant.ilike.%${w}%,category.ilike.%${w}%,ref.ilike.%${w}%`);
    }
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return { ok: true, data: (data ?? []) as GuideRow[] };
  } catch (e) { return { ok: false, error: err(e) }; }
}

const toCents = (v: unknown): number | null | undefined => {
  if (v === undefined) return undefined;
  if (v === null || v === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > 1_000_000) throw new Error("Enter a price in dollars, e.g. 140.40");
  return Math.round(n * 100);
};

/** Change a row: price / minimum / cost (dollars, ex GST), reviewed, shown to customers. Logged with before → after. */
export async function saveGuideItem(id: string, input: { price?: string | number | null; minimum?: string | number | null; cost?: string | number | null; reviewed?: boolean; enabled?: boolean }): Promise<R<GuideRow>> {
  try {
    const { supabase, org, user, profile } = await manager();
    if (!UUID.test(id)) throw new Error("Refresh and try again.");
    const { data: old, error: e0 } = await supabase.from("print_price_items").select(`${COLS}, cost_cents`).eq("id", id).eq("organisation_id", org.id).maybeSingle();
    if (e0) throw new Error(e0.message);
    if (!old) throw new Error("That price wasn't found.");
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    const p = toCents(input.price), m = toCents(input.minimum), c = toCents(input.cost);
    if (p !== undefined) patch.price_cents = p;
    if (m !== undefined) patch.minimum_cents = m;
    if (c !== undefined) patch.cost_cents = c;
    if (input.reviewed !== undefined) patch.reviewed = !!input.reviewed;
    if (input.enabled !== undefined) patch.enabled = !!input.enabled;
    const reviewed = (patch.reviewed ?? old.reviewed) as boolean, price = (patch.price_cents !== undefined ? patch.price_cents : old.price_cents) as number | null;
    if ((patch.enabled ?? old.enabled) && (!reviewed || price == null)) throw new Error("Check the price and tick Reviewed before showing it to customers.");
    if (!reviewed) patch.enabled = false;
    if (/job example/i.test(old.unit as string) && patch.enabled) throw new Error("Worked examples can't be sold as items.");
    const { data, error } = await supabase.from("print_price_items").update(patch).eq("id", id).eq("organisation_id", org.id).select(COLS).single();
    if (error) throw new Error(error.message);
    const changes: Record<string, [unknown, unknown]> = {};
    for (const k of ["price_cents", "minimum_cents", "cost_cents", "reviewed", "enabled"]) if (k in patch && (old as Record<string, unknown>)[k] !== patch[k]) changes[k] = [(old as Record<string, unknown>)[k], patch[k]];
    if (Object.keys(changes).length) await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "printing.price_changed", entityType: "print_price_item", entityId: id, changes,
      summary: `${actorName(profile)} updated ${old.ref} ${old.product}${old.variant ? ` (${old.variant})` : ""}: ${Object.keys(changes).map((k) => k.replace("_cents", "")).join(", ")}` });
    revalidatePath("/printing/price-list");
    return { ok: true, data: data as GuideRow };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Add the price guide rows this business doesn't have yet (never changes rows already there). Preview first with apply=false. */
export async function importGuide(apply: boolean): Promise<R<{ total: number; adding: number; already: number; flagged: number; shells: number }>> {
  try {
    const { supabase, org, user, profile } = await manager();
    const rows = guideRows as unknown as RawRow[];
    const seen = new Set<string>();
    for (const r of rows) { if (!/^WC-\d{5}$/.test(r.id) || seen.has(r.id)) throw new Error(`The guide file has a bad or repeated id: ${r.id}`); seen.add(r.id); }
    const { data: have, error } = await supabase.from("print_price_items").select("ref").eq("organisation_id", org.id).limit(5000);
    if (error) throw new Error(error.message);
    const existing = new Set(((have ?? []) as { ref: string }[]).map((h) => h.ref));
    const flags = importFlags(rows);
    const fresh = rows.map((r, i) => ({ r, i })).filter(({ r }) => !existing.has(r.id));
    const cats = (guideCats as { category: string; products: { name: string; pricing_mode?: string }[] }[]).flatMap((c, ci) => c.products.map((p, pi) => ({ organisation_id: org.id, category: c.category, product: p.name, enabled: false, pricing_mode: p.pricing_mode || "manual_review", position: ci * 100 + pi })));
    const summary = { total: rows.length, adding: fresh.length, already: rows.length - fresh.length, flagged: fresh.filter(({ r }) => flags.has(r.id)).length, shells: cats.length };
    if (!apply) return { ok: true, data: summary };
    for (let k = 0; k < fresh.length; k += 200) {
      const { error: e } = await supabase.from("print_price_items").upsert(fresh.slice(k, k + 200).map(({ r, i }) => ({ organisation_id: org.id, ...importRow(r, i, flags) })), { onConflict: "organisation_id,ref", ignoreDuplicates: true });
      if (e) throw new Error(e.message);
    }
    await supabase.from("print_price_categories").upsert(cats, { onConflict: "organisation_id,category,product", ignoreDuplicates: true });
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "printing.guide_imported", entityType: "print_price_item", summary: `${actorName(profile)} imported the sign price guide: ${summary.adding} new rows (all off until reviewed), ${summary.already} already there` });
    revalidatePath("/printing/price-list");
    return { ok: true, data: summary };
  } catch (e) { return { ok: false, error: err(e) }; }
}
