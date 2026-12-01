"use server";

import { revalidatePath } from "next/cache";
import { requireOrg } from "@/lib/context";
import { actorName, logActivity } from "@/lib/activity";
import { createServiceClient } from "@/lib/integrations/runtime";

/** Courier tracking and the tax invoice email for a wholesale order (office). */
type R<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
const UUID = /^[0-9a-f-]{36}$/i;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const err = (e: unknown) => (e instanceof Error ? e.message : String(e));
async function staff() {
  const ctx = await requireOrg();
  if (ctx.role === "staff" || ctx.role === "customer") throw new Error("You don't have access to wholesale.");
  return ctx;
}

export async function saveTracking(id: string, t: { carrier: string; number: string; url: string; shipped_at: string | null }): Promise<R> {
  try {
    const { supabase, org, user, profile } = await staff();
    if (!UUID.test(id)) throw new Error("Refresh and try again.");
    const url = String(t.url ?? "").trim().slice(0, 500);
    if (url && !/^https?:\/\//i.test(url)) throw new Error("The tracking link should start with https://");
    const row = {
      tracking_carrier: String(t.carrier ?? "").trim().slice(0, 80) || null, tracking_number: String(t.number ?? "").trim().slice(0, 120) || null,
      tracking_url: url || null, shipped_at: t.shipped_at && ISO.test(t.shipped_at) ? t.shipped_at : null,
    };
    const { data: o, error } = await supabase.from("wholesale_orders").update(row).eq("id", id).eq("organisation_id", org.id).select("number").single();
    if (error || !o) throw new Error(/tracking_|does not exist/i.test(error?.message ?? "") ? "Run the database update 0133_wholesale_tracking_orderer.sql first." : error?.message ?? "Order not found.");
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "wholesale.tracking", entityType: "wholesale_order", entityId: id, summary: `${actorName(profile)} recorded ${row.shipped_at ? `posting on ${row.shipped_at}` : "tracking"}${row.tracking_number ? ` (${row.tracking_carrier ?? "tracking"} ${row.tracking_number})` : ""} for order ${o.number}` });
    revalidatePath(`/wholesale/orders/${id}`);
    return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Email the tax invoice PDF to the customer's account email(s) and whoever placed the order. */
export async function emailInvoice(id: string): Promise<R<string>> {
  try {
    const { supabase, org, user, profile } = await staff();
    if (!UUID.test(id)) throw new Error("Refresh and try again.");
    const { data: o } = await supabase.from("wholesale_orders").select("id, number").eq("id", id).eq("organisation_id", org.id).maybeSingle();
    if (!o) throw new Error("Order not found.");
    const { emailWholesaleInvoice } = await import("@/lib/wholesale/invoice");
    const r = await emailWholesaleInvoice(createServiceClient(), id);
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "wholesale.invoice_emailed", entityType: "wholesale_order", entityId: id, summary: `${actorName(profile)} emailed tax invoice ${o.number} to ${r.sentTo.join(", ")}` });
    revalidatePath(`/wholesale/orders/${id}`);
    return { ok: true, data: r.sentTo.join(", ") };
  } catch (e) { return { ok: false, error: err(e) }; }
}
