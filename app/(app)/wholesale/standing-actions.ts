"use server";

import { revalidatePath } from "next/cache";
import { canManage, requireOrg } from "@/lib/context";
import { actorName, logActivity } from "@/lib/activity";
import { cleanLines, cleanRepeat } from "@/lib/wholesale/standing";

/** Standard and standing orders for a wholesale customer (office). */
type R<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
const UUID = /^[0-9a-f-]{36}$/i;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const err = (e: unknown) => (e instanceof Error ? e.message : String(e));
const MISSING = (m: string) => (/wholesale_standing_orders|does not exist/i.test(m) ? "Run the database update 0132_wholesale_po_post_standing.sql first." : m);
async function manager() {
  const ctx = await requireOrg();
  if (!canManage(ctx.role)) throw new Error("Only owners and managers can change this.");
  return ctx;
}

export interface StandingInput { id?: string | null; customer_id: string; name: string; lines: { product_id: string; quantity: number }[]; repeat_weeks: number | null; next_date: string | null; venue_id: string | null; note: string | null; active: boolean }

export async function saveStanding(v: StandingInput): Promise<R<{ id: string }>> {
  try {
    const { supabase, org, user, profile } = await manager();
    if (!UUID.test(v.customer_id)) throw new Error("Refresh and try again.");
    const { data: c } = await supabase.from("wholesale_customers").select("id, name").eq("id", v.customer_id).eq("organisation_id", org.id).maybeSingle();
    if (!c) throw new Error("That customer wasn't found.");
    const lines = cleanLines(v.lines);
    if (!lines.length) throw new Error("Add at least one product.");
    const { data: prods } = await supabase.from("wholesale_products").select("id").eq("organisation_id", org.id).in("id", lines.map((l) => l.product_id));
    if ((prods ?? []).length !== lines.length) throw new Error("One of the products wasn't found — refresh and try again.");
    const repeat = cleanRepeat(v.repeat_weeks);
    const next = v.next_date && ISO.test(v.next_date) ? v.next_date : null;
    if (repeat && !next) throw new Error("Choose the first delivery day for the repeating order.");
    let venue = v.venue_id && UUID.test(v.venue_id) ? v.venue_id : null;
    if (venue) { const { data: ok } = await supabase.from("wholesale_venues").select("id").eq("id", venue).eq("customer_id", c.id).maybeSingle(); if (!ok) venue = null; }
    const row = { name: String(v.name ?? "").trim().slice(0, 80) || "Standard order", lines, repeat_weeks: repeat, next_date: repeat ? next : null, venue_id: venue, note: String(v.note ?? "").trim().slice(0, 900) || null, active: !!v.active, updated_at: new Date().toISOString() };
    const { data, error } = v.id && UUID.test(v.id)
      ? await supabase.from("wholesale_standing_orders").update(row).eq("id", v.id).eq("organisation_id", org.id).select("id").single()
      : await supabase.from("wholesale_standing_orders").insert({ ...row, organisation_id: org.id, customer_id: c.id }).select("id").single();
    if (error || !data) throw new Error(MISSING(error?.message ?? "Couldn't save it."));
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "wholesale.standing_saved", entityType: "wholesale_customer", entityId: c.id, summary: `${actorName(profile)} ${v.id ? "updated" : "set up"} ${repeat ? `a standing order (every ${repeat} week${repeat === 1 ? "" : "s"})` : "a standard order"} "${row.name}" for ${c.name}: ${lines.length} product${lines.length === 1 ? "" : "s"}` });
    revalidatePath(`/wholesale/customers/${c.id}`);
    return { ok: true, data: { id: data.id as string } };
  } catch (e) { return { ok: false, error: MISSING(err(e)) }; }
}

export async function deleteStanding(id: string, customerId: string): Promise<R> {
  try {
    const { supabase, org } = await manager();
    if (!UUID.test(id)) throw new Error("Refresh and try again.");
    const { error } = await supabase.from("wholesale_standing_orders").delete().eq("id", id).eq("organisation_id", org.id);
    if (error) throw new Error(error.message);
    revalidatePath(`/wholesale/customers/${customerId}`);
    return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: MISSING(err(e)) }; }
}
