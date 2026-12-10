"use server";

import { createServiceClient } from "@/lib/integrations/runtime";
import { placeOrder, type PlaceResult } from "@/lib/wholesale/orders";

/** Place an order from a wholesale customer's ordering link (the token is the customer's private link). */
export async function placeWholesaleOrder(token: string, items: { product_id: string; quantity: number }[], note: string, mode?: string, opts?: { deliveryDate?: string | null; venueId?: string | null; poNumber?: string | null; orderedBy?: { name?: string | null; email?: string | null } | null; holidayPlan?: string | null }): Promise<PlaceResult> {
  try {
    if (!Array.isArray(items) || items.length > 200) return { ok: false, error: "Refresh the page and try again." };
    const db = createServiceClient();
    // Someone at the business ordering on the customer's behalf (signed in to EventureOS) — allowed while the portal is off
    const { customerByToken } = await import("@/lib/wholesale/orders");
    const found = await customerByToken(db, String(token));
    let onBehalf: string | null = null;
    if (found) {
      const { staffName } = await import("@/lib/wholesale/portal-gate");
      onBehalf = await staffName(found.org.id);
    }
    return await placeOrder(db, String(token), items.map((i) => ({ product_id: String(i.product_id), quantity: Number(i.quantity) })), typeof note === "string" ? note : null, mode === "pickup" ? "pickup" : "delivery",
      { deliveryDate: typeof opts?.deliveryDate === "string" ? opts.deliveryDate : null, venueId: typeof opts?.venueId === "string" ? opts.venueId : null, poNumber: typeof opts?.poNumber === "string" ? opts.poNumber : null, onBehalf,
        orderedBy: opts?.orderedBy ? { name: typeof opts.orderedBy.name === "string" ? opts.orderedBy.name : null, email: typeof opts.orderedBy.email === "string" ? opts.orderedBy.email : null } : null,
        holidayPlan: opts?.holidayPlan ? (await import("@/lib/wholesale/holiday")).decodePlan(opts.holidayPlan) : null });
  } catch (e) {
    console.error("[wholesale] place order:", e);
    return { ok: false, error: "Couldn't place the order — please try again, or contact us." };
  }
}

/** Star / un-star a product in the customer's favourites (owner or staff link — shared by everyone on the account). */
export async function setFavourite(token: string, productId: string, on: boolean): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    if (!/^[0-9a-f-]{36}$/i.test(productId)) return { ok: false, error: "Refresh and try again." };
    const db = createServiceClient();
    const { customerByToken } = await import("@/lib/wholesale/orders");
    const found = await customerByToken(db, token);
    if (!found) return { ok: false, error: "This link isn't active." };
    const { cleanFavourites, toggleFavourite } = await import("@/lib/wholesale/favourites");
    const { data } = await db.from("wholesale_customers").select("favourites").eq("id", found.customer.id).single();
    const next = toggleFavourite(cleanFavourites(data?.favourites), productId, !!on);
    const { error } = await db.from("wholesale_customers").update({ favourites: next }).eq("id", found.customer.id);
    return error ? { ok: false, error: "Couldn't save that." } : { ok: true };
  } catch { return { ok: false, error: "Couldn't save that." }; }
}
