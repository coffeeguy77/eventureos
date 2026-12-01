"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/integrations/runtime";
import { customerByToken, placeOrderFor, type PlaceResult } from "@/lib/wholesale/orders";
import { cleanLines } from "@/lib/wholesale/standing";
import { staffName } from "@/lib/wholesale/portal-gate";

type R = { ok: true } | { ok: false; error: string };
const UUID = /^[0-9a-f-]{36}$/i;

async function load(token: string, id: string) {
  if (!UUID.test(id)) return null;
  const db = createServiceClient();
  const found = await customerByToken(db, String(token));
  if (!found || !found.customer.active) return null;
  const { data: s } = await db.from("wholesale_standing_orders").select("id, name, lines, venue_id, note, active").eq("id", id).eq("customer_id", found.customer.id).maybeSingle();
  return s ? { db, found, s } : null;
}

/** Place the standard order now, with any quantity changes made on the page (not saved to the standard order). */
export async function placeStandard(token: string, id: string, lines: { product_id: string; quantity: number }[], poNumber: string | null, mode?: string, deliveryDate?: string | null, orderedBy?: { name?: string | null; email?: string | null } | null): Promise<PlaceResult> {
  try {
    const x = await load(token, id);
    if (!x) return { ok: false, error: "This standard order wasn't found — refresh and try again." };
    const onBehalf = await staffName(x.found.org.id);
    return await placeOrderFor(x.db, x.found.customer, x.found.org, cleanLines(lines), x.s.note as string | null, mode === "pickup" ? "pickup" : "delivery", {
      poNumber: typeof poNumber === "string" ? poNumber : null, venueId: x.s.venue_id as string | null, deliveryDate: typeof deliveryDate === "string" ? deliveryDate : null, onBehalf,
      orderedBy: orderedBy ? { name: typeof orderedBy.name === "string" ? orderedBy.name : null, email: typeof orderedBy.email === "string" ? orderedBy.email : null } : null,
    });
  } catch (e) { console.error("[wholesale] standard order:", e); return { ok: false, error: "Couldn't place the order — please try again, or contact us." }; }
}

/** Save new quantities to the standard order (account holder, or the business). */
export async function saveStandardLines(token: string, id: string, lines: { product_id: string; quantity: number }[]): Promise<R> {
  try {
    const x = await load(token, id);
    if (!x) return { ok: false, error: "Refresh and try again." };
    if (x.found.access.role !== "owner" && !(await staffName(x.found.org.id))) return { ok: false, error: "Only the account holder can change the standard order." };
    const clean = cleanLines(lines);
    if (!clean.length) return { ok: false, error: "Keep at least one item on it." };
    const { error } = await x.db.from("wholesale_standing_orders").update({ lines: clean, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) return { ok: false, error: "Couldn't save that." };
    revalidatePath(`/order/${token}/standard`);
    return { ok: true };
  } catch { return { ok: false, error: "Couldn't save that." }; }
}

/** Pause or restart a repeating standing order (account holder, or the business). */
export async function setStandingActive(token: string, id: string, active: boolean): Promise<R> {
  try {
    const x = await load(token, id);
    if (!x) return { ok: false, error: "Refresh and try again." };
    if (x.found.access.role !== "owner" && !(await staffName(x.found.org.id))) return { ok: false, error: "Only the account holder can change this." };
    const { error } = await x.db.from("wholesale_standing_orders").update({ active: !!active, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) return { ok: false, error: "Couldn't save that." };
    await x.db.from("notifications").insert({ organisation_id: x.found.org.id, type: "wholesale.standing_changed", title: `${x.found.customer.name} ${active ? "restarted" : "paused"} their standing order`.slice(0, 200), body: String(x.s.name ?? "").slice(0, 140), link: `/wholesale/customers/${x.found.customer.id}?tab=standing`, entity_type: "wholesale_customer", entity_id: x.found.customer.id }).then(() => null, () => null);
    revalidatePath(`/order/${token}/standard`);
    return { ok: true };
  } catch { return { ok: false, error: "Couldn't save that." }; }
}

/** The customer updates their purchase order number (used on every order until it changes). */
export async function updatePoNumber(token: string, po: string): Promise<R> {
  try {
    const db = createServiceClient();
    const found = await customerByToken(db, String(token));
    if (!found) return { ok: false, error: "This link isn't active." };
    const v = String(po ?? "").trim().slice(0, 60) || null;
    const { error } = await db.from("wholesale_customers").update({ po_number: v }).eq("id", found.customer.id);
    if (error) return { ok: false, error: "Couldn't save that." };
    await db.from("notifications").insert({ organisation_id: found.org.id, type: "wholesale.po_updated", title: `${found.customer.name} updated their purchase order`.slice(0, 200), body: v ? `New PO: ${v}` : "PO number removed", link: `/wholesale/customers/${found.customer.id}?tab=details`, entity_type: "wholesale_customer", entity_id: found.customer.id }).then(() => null, () => null);
    revalidatePath(`/order/${token}`, "layout");
    return { ok: true };
  } catch { return { ok: false, error: "Couldn't save that." }; }
}
