"use server";

import { revalidatePath } from "next/cache";
import { canManage, requireOrg } from "@/lib/context";
import { actorName, logActivity } from "@/lib/activity";
import { researchPrices, roundPrice } from "@/lib/signage/review";

/** The annual price review (office): research → proposed changes → a manager approves which → a draft price book to publish. */
type R<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
const UUID = /^[0-9a-f-]{36}$/i;
const err = (e: unknown) => (e instanceof Error ? e.message : String(e));
async function manager() {
  const ctx = await requireOrg();
  if (!canManage(ctx.role)) throw new Error("Only owners, admins and managers can run the price review.");
  return ctx;
}

/** Run the research and store the proposals (one per checked price that has a price). */
export async function runReview(): Promise<R<{ id: string }>> {
  try {
    const { supabase, org, user, profile } = await manager();
    const { data: live } = await supabase.from("sg_price_versions").select("id").eq("organisation_id", org.id).eq("status", "published").maybeSingle();
    if (!live) throw new Error("Publish a price book first.");
    const rows: { key: string; label: string; grp: string | null; retail_cents: number | null; reviewed: boolean }[] = [];
    for (let from = 0; ; from += 1000) {
      const { data } = await supabase.from("sg_prices").select("key, label, grp, retail_cents, reviewed").eq("version_id", live.id).range(from, from + 999);
      rows.push(...((data ?? []) as typeof rows));
      if (!data || data.length < 1000) break;
    }
    const priced = rows.filter((r) => r.retail_cents != null && r.reviewed && r.key !== "roll:width");
    if (!priced.length) throw new Error("There are no checked prices to review yet — check prices in Prices first.");
    const byGroup = new Map<string, typeof priced>();
    for (const r of priced) byGroup.set(r.grp ?? "Other", [...(byGroup.get(r.grp ?? "Other") ?? []), r]);
    const { data: last } = await supabase.from("sg_reviews").select("created_at").eq("organisation_id", org.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
    const res = await researchPrices({ business: org.name, lastReview: last?.created_at?.slice(0, 10) ?? null,
      groups: [...byGroup].map(([group, rs]) => ({ group, count: rs.length, sample: rs.slice(0, 3).map((r) => `${r.label} $${((r.retail_cents ?? 0) / 100).toFixed(2)}`).join("; ") })) });
    const change = new Map(res.changes.map((c) => [c.group, c]));
    const proposals = priced.flatMap((r) => {
      const c = change.get(r.grp ?? "Other");
      if (!c || !c.change_pct) return [];
      const to = roundPrice(Math.round((r.retail_cents as number) * (1 + c.change_pct / 100)));
      return to === r.retail_cents ? [] : [{ key: r.key, label: r.label, group: r.grp ?? "Other", from_cents: r.retail_cents, to_cents: to, change_pct: c.change_pct, reason: c.reason, accepted: true }];
    });
    const { data: rv, error } = await supabase.from("sg_reviews").insert({ organisation_id: org.id, status: "ready", summary: res.summary, findings: res.findings, proposals }).select("id").single();
    if (error) throw new Error(error.message);
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "signage.review_run", entityType: "sg_reviews", entityId: rv.id, summary: `${actorName(profile)} ran the annual price review: ${proposals.length} proposed changes` });
    revalidatePath("/printing/review");
    return { ok: true, data: { id: rv.id as string } };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Approve the chosen changes: they go into a draft price book (not live until it's published in Prices). */
export async function approveReview(id: string, acceptedKeys: string[]): Promise<R<{ versionId: string; n: number }>> {
  try {
    const { supabase, org, user, profile } = await manager();
    if (!UUID.test(id)) throw new Error("Refresh and try again.");
    const { data: rv } = await supabase.from("sg_reviews").select("id, status, proposals").eq("id", id).eq("organisation_id", org.id).maybeSingle();
    if (!rv || rv.status !== "ready") throw new Error("This review has already been decided.");
    const keep = new Set((Array.isArray(acceptedKeys) ? acceptedKeys : []).map(String));
    const props = (rv.proposals as { key: string; to_cents: number }[]).filter((p) => keep.has(p.key));
    if (!props.length) throw new Error("Tick at least one change, or reject the review.");
    const { data: open } = await supabase.from("sg_price_versions").select("id").eq("organisation_id", org.id).in("status", ["draft", "proposed"]).maybeSingle();
    if (open) throw new Error("There's already a draft price book — publish or discard it in Prices first.");
    const { data: live } = await supabase.from("sg_price_versions").select("id").eq("organisation_id", org.id).eq("status", "published").single();
    const { data: max } = await supabase.from("sg_price_versions").select("number").eq("organisation_id", org.id).order("number", { ascending: false }).limit(1).single();
    const { data: v, error } = await supabase.from("sg_price_versions").insert({ organisation_id: org.id, number: ((max?.number as number) ?? 0) + 1, status: "proposed", source: "review", note: `Annual price review ${new Date().toISOString().slice(0, 10)}` }).select("id, number").single();
    if (error) throw new Error(error.message);
    const to = new Map(props.map((p) => [p.key, p.to_cents]));
    for (let from = 0; ; from += 500) {
      const { data: rows } = await supabase.from("sg_prices").select("key, label, grp, variant, unit, supplier_cost_cents, labour_rate_cents, margin_pct, retail_cents, minimum_cents, reviewed, meta").eq("version_id", live!.id).order("key").range(from, from + 499);
      if (!rows?.length) break;
      // a changed price arrives checked: the manager approved this exact figure
      await supabase.from("sg_prices").insert(rows.map((r) => ({ ...r, organisation_id: org.id, version_id: v.id, ...(to.has(r.key as string) ? { retail_cents: to.get(r.key as string), reviewed: true } : {}) })));
      if (rows.length < 500) break;
    }
    await supabase.from("sg_reviews").update({ status: "approved", version_id: v.id, decided_by: user.id, decided_at: new Date().toISOString(),
      proposals: (rv.proposals as { key: string }[]).map((p) => ({ ...p, accepted: keep.has(p.key) })) }).eq("id", id);
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "signage.review_approved", entityType: "sg_reviews", entityId: id, summary: `${actorName(profile)} approved ${props.length} price changes into price book ${v.number} (not published yet)` });
    revalidatePath("/printing/review"); revalidatePath("/printing/prices");
    return { ok: true, data: { versionId: v.id as string, n: props.length } };
  } catch (e) { return { ok: false, error: err(e) }; }
}

export async function rejectReview(id: string): Promise<R> {
  try {
    const { supabase, org, user, profile } = await manager();
    if (!UUID.test(id)) throw new Error("Refresh and try again.");
    const { error } = await supabase.from("sg_reviews").update({ status: "rejected", decided_by: user.id, decided_at: new Date().toISOString() }).eq("id", id).eq("organisation_id", org.id).eq("status", "ready");
    if (error) throw new Error(error.message);
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "signage.review_rejected", entityType: "sg_reviews", entityId: id, summary: `${actorName(profile)} rejected the price review` });
    revalidatePath("/printing/review");
    return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}
