"use server";

import { revalidatePath } from "next/cache";
import { canManage, requireOrg } from "@/lib/context";
import { actorName, logActivity } from "@/lib/activity";

/**
 * Signage price books (office). Customers are only ever quoted from the published book. Changes are made in a
 * draft copy, checked, then published — the old book is kept (retired), and every quote keeps the book it was priced
 * from, so publishing never changes a quote already given.
 */
type R<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
const UUID = /^[0-9a-f-]{36}$/i;
const err = (e: unknown) => (e instanceof Error ? e.message : String(e));
async function manager() {
  const ctx = await requireOrg();
  if (!canManage(ctx.role)) throw new Error("Only owners, admins and managers can change prices.");
  return ctx;
}
const done = () => revalidatePath("/printing/prices");

async function draftOf(supabase: Awaited<ReturnType<typeof requireOrg>>["supabase"], orgId: string, versionId: string) {
  if (!UUID.test(versionId)) throw new Error("Refresh and try again.");
  const { data } = await supabase.from("sg_price_versions").select("id, number, status").eq("id", versionId).eq("organisation_id", orgId).maybeSingle();
  if (!data) throw new Error("That price book wasn't found.");
  if (data.status !== "draft" && data.status !== "proposed") throw new Error("Published price books can't be changed — start a draft first.");
  return data as { id: string; number: number; status: string };
}

/** Start a draft: a copy of the published price book (or the existing draft, if there is one). */
export async function startDraft(): Promise<R<{ id: string }>> {
  try {
    const { supabase, org, user, profile } = await manager();
    const { data: open } = await supabase.from("sg_price_versions").select("id").eq("organisation_id", org.id).eq("status", "draft").maybeSingle();
    if (open) return { ok: true, data: { id: open.id as string } };
    const { data: live } = await supabase.from("sg_price_versions").select("id").eq("organisation_id", org.id).eq("status", "published").maybeSingle();
    const { data: max } = await supabase.from("sg_price_versions").select("number").eq("organisation_id", org.id).order("number", { ascending: false }).limit(1).maybeSingle();
    const { data: v, error } = await supabase.from("sg_price_versions").insert({ organisation_id: org.id, number: ((max?.number as number) ?? 0) + 1, status: "draft", source: "manual", note: "Draft" }).select("id, number").single();
    if (error) throw new Error(error.message);
    if (live) {
      for (let from = 0; ; from += 500) {
        const { data: rows } = await supabase.from("sg_prices").select("key, label, grp, variant, unit, supplier_cost_cents, labour_rate_cents, margin_pct, retail_cents, minimum_cents, reviewed, meta").eq("version_id", live.id).order("key").range(from, from + 499);
        if (!rows?.length) break;
        const { error: e } = await supabase.from("sg_prices").insert(rows.map((r) => ({ ...r, organisation_id: org.id, version_id: v.id })));
        if (e) throw new Error(e.message);
        if (rows.length < 500) break;
      }
    }
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "signage.prices_draft", entityType: "sg_price_versions", entityId: v.id, summary: `${actorName(profile)} started price book ${v.number} (draft)` });
    done();
    return { ok: true, data: { id: v.id as string } };
  } catch (e) { return { ok: false, error: err(e) }; }
}

const cents = (v: unknown): number | null | undefined => {
  if (v === undefined) return undefined;
  if (v === null || v === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > 1_000_000) throw new Error("Enter an amount in dollars, e.g. 140.40");
  return Math.round(n * 100);
};

/** Change one price in a draft. Retail can be worked out from supplier cost + margin. Logged with before → after. */
export async function savePrice(versionId: string, id: string, input: { supplier_cost?: string | null; labour_rate?: string | null; margin_pct?: string | null; retail?: string | null; minimum?: string | null; reviewed?: boolean; fromMargin?: boolean }): Promise<R> {
  try {
    const { supabase, org, user, profile } = await manager();
    const v = await draftOf(supabase, org.id, versionId);
    if (!UUID.test(id)) throw new Error("Refresh and try again.");
    const { data: old } = await supabase.from("sg_prices").select("key, label, supplier_cost_cents, labour_rate_cents, margin_pct, retail_cents, minimum_cents, reviewed").eq("id", id).eq("version_id", v.id).maybeSingle();
    if (!old) throw new Error("That price wasn't found.");
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    const sc = cents(input.supplier_cost), lr = cents(input.labour_rate), rt = cents(input.retail), mn = cents(input.minimum);
    if (sc !== undefined) patch.supplier_cost_cents = sc;
    if (lr !== undefined) patch.labour_rate_cents = lr;
    if (rt !== undefined) patch.retail_cents = rt;
    if (mn !== undefined) patch.minimum_cents = mn;
    if (input.margin_pct !== undefined) {
      if (input.margin_pct === null || input.margin_pct === "") patch.margin_pct = null;
      else { const m = Number(input.margin_pct); if (!(m >= 0 && m <= 1000)) throw new Error("Margin is a percentage, e.g. 45"); patch.margin_pct = m; }
    }
    if (input.fromMargin) {
      const cost = (patch.supplier_cost_cents ?? old.supplier_cost_cents) as number | null, m = (patch.margin_pct ?? old.margin_pct) as number | null;
      if (cost == null || m == null) throw new Error("Add the supplier cost and margin first.");
      patch.retail_cents = Math.round(cost * (1 + Number(m) / 100));
    }
    if (input.reviewed !== undefined) {
      const retail = (patch.retail_cents !== undefined ? patch.retail_cents : old.retail_cents) as number | null;
      if (input.reviewed && retail == null && !/^roll:width$/.test(old.key as string)) throw new Error("Add the price before marking it checked.");
      patch.reviewed = !!input.reviewed;
    } else if (patch.retail_cents !== undefined && patch.retail_cents !== old.retail_cents) patch.reviewed = false; // a changed price needs checking again
    const { error } = await supabase.from("sg_prices").update(patch).eq("id", id).eq("version_id", v.id);
    if (error) throw new Error(error.message);
    const changes: Record<string, [unknown, unknown]> = {};
    for (const k of ["supplier_cost_cents", "labour_rate_cents", "margin_pct", "retail_cents", "minimum_cents", "reviewed"]) if (k in patch && (old as Record<string, unknown>)[k] !== patch[k]) changes[k] = [(old as Record<string, unknown>)[k], patch[k]];
    if (Object.keys(changes).length) await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "signage.price_changed", entityType: "sg_prices", entityId: id, changes, summary: `${actorName(profile)} changed ${old.label} in price book ${v.number}` });
    done();
    return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Mark a whole group checked (only rows that have a price). */
export async function checkGroup(versionId: string, grp: string, reviewed: boolean): Promise<R<{ n: number }>> {
  try {
    const { supabase, org, user, profile } = await manager();
    const v = await draftOf(supabase, org.id, versionId);
    let q = supabase.from("sg_prices").update({ reviewed, updated_at: new Date().toISOString() }).eq("version_id", v.id).eq("grp", String(grp).slice(0, 200));
    if (reviewed) q = q.not("retail_cents", "is", null);
    const { data, error } = await q.select("id");
    if (error) throw new Error(error.message);
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "signage.prices_checked", entityType: "sg_price_versions", entityId: v.id, summary: `${actorName(profile)} marked ${data?.length ?? 0} ${grp} prices ${reviewed ? "checked" : "unchecked"} in price book ${v.number}` });
    done();
    return { ok: true, data: { n: data?.length ?? 0 } };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Bring in changes made in the staff sign price list (prices, minimums, costs, checked) for rows from that list. */
export async function syncFromPriceList(versionId: string): Promise<R<{ n: number }>> {
  try {
    const { supabase, org, user, profile } = await manager();
    const v = await draftOf(supabase, org.id, versionId);
    const { data: items } = await supabase.from("print_price_items").select("ref, price_cents, minimum_cents, cost_cents, reviewed").eq("organisation_id", org.id).limit(5000);
    const { data: rows } = await supabase.from("sg_prices").select("id, key, retail_cents, minimum_cents, supplier_cost_cents, reviewed").eq("version_id", v.id).like("key", "WC-%").limit(5000);
    const byRef = new Map(((items ?? []) as { ref: string; price_cents: number | null; minimum_cents: number | null; cost_cents: number | null; reviewed: boolean }[]).map((i) => [i.ref, i]));
    let n = 0;
    for (const r of (rows ?? []) as { id: string; key: string; retail_cents: number | null; minimum_cents: number | null; supplier_cost_cents: number | null; reviewed: boolean }[]) {
      const i = byRef.get(r.key);
      if (!i || (i.price_cents === r.retail_cents && i.minimum_cents === r.minimum_cents && i.cost_cents === r.supplier_cost_cents && i.reviewed === r.reviewed)) continue;
      await supabase.from("sg_prices").update({ retail_cents: i.price_cents, minimum_cents: i.minimum_cents, supplier_cost_cents: i.cost_cents, reviewed: i.reviewed, updated_at: new Date().toISOString() }).eq("id", r.id);
      n++;
    }
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "signage.prices_synced", entityType: "sg_price_versions", entityId: v.id, summary: `${actorName(profile)} brought ${n} changes from the sign price list into price book ${v.number}` });
    done();
    return { ok: true, data: { n } };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Publish a draft: it becomes the price book customers are quoted from; the old one is kept as retired. */
export async function publishDraft(versionId: string, note: string): Promise<R> {
  try {
    const { supabase, org, user, profile } = await manager();
    const v = await draftOf(supabase, org.id, versionId);
    const now = new Date().toISOString();
    const { error: e1 } = await supabase.from("sg_price_versions").update({ status: "retired" }).eq("organisation_id", org.id).eq("status", "published");
    if (e1) throw new Error(e1.message);
    const { error: e2 } = await supabase.from("sg_price_versions").update({ status: "published", published_at: now, published_by: user.id, note: String(note ?? "").trim().slice(0, 300) || `Price book ${v.number}` }).eq("id", v.id);
    if (e2) throw new Error(e2.message);
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "signage.prices_published", entityType: "sg_price_versions", entityId: v.id, summary: `${actorName(profile)} published price book ${v.number}` });
    done();
    return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Throw a draft away. */
export async function discardDraft(versionId: string): Promise<R> {
  try {
    const { supabase, org, user, profile } = await manager();
    const v = await draftOf(supabase, org.id, versionId);
    const { error } = await supabase.from("sg_price_versions").delete().eq("id", v.id);
    if (error) throw new Error(error.message);
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "signage.prices_discarded", entityType: "sg_price_versions", summary: `${actorName(profile)} discarded draft price book ${v.number}` });
    done();
    return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}
