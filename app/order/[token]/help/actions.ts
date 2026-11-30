"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/integrations/runtime";
import { customerByToken } from "@/lib/wholesale/orders";
import { addTicketMessage, createTicket } from "@/lib/wholesale/tickets";

const UUID = /^[0-9a-f-]{36}$/i;

/** Report a problem from the portal (owner or staff link). Messaging stays in the app. */
export async function raiseTicket(token: string, input: { orderId: string | null; venueId: string | null; kind: string; message: string; name: string }): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  try {
    const db = createServiceClient();
    const found = await customerByToken(db, token);
    if (!found) return { ok: false, error: "This link isn't active — please contact us." };
    const { customer: c, org, access } = found;
    const r = await createTicket(db, {
      orgId: org.id, customerId: c.id, customerName: c.name, orderId: input.orderId && UUID.test(input.orderId) ? input.orderId : null,
      venueId: input.venueId && UUID.test(input.venueId) ? input.venueId : null, kind: input.kind, message: input.message,
      raisedBy: String(input.name ?? "").trim() || access.name, accessId: access.id,
    });
    if (!r.ok) return r;
    revalidatePath(`/order/${token}/help`);
    return { ok: true, id: r.id };
  } catch (e) {
    console.error("[wholesale] raise ticket:", e);
    return { ok: false, error: "Couldn't send that — please try again." };
  }
}

export async function replyTicket(token: string, ticketId: string, message: string, name: string): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    if (!UUID.test(ticketId)) return { ok: false, error: "Refresh the page and try again." };
    const db = createServiceClient();
    const found = await customerByToken(db, token);
    if (!found) return { ok: false, error: "This link isn't active — please contact us." };
    const { customer: c, org, access } = found;
    const { data: t } = await db.from("wholesale_tickets").select("id, number").eq("id", ticketId).eq("customer_id", c.id).maybeSingle();
    if (!t) return { ok: false, error: "That request wasn't found." };
    const r = await addTicketMessage(db, { orgId: org.id, ticketId, from: "customer", authorName: String(name ?? "").trim() || access.name || c.name, message, customerName: c.name, number: t.number as number });
    if (r.ok) revalidatePath(`/order/${token}/help/${ticketId}`);
    return r;
  } catch (e) {
    console.error("[wholesale] reply ticket:", e);
    return { ok: false, error: "Couldn't send that — please try again." };
  }
}
