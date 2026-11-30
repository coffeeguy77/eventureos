import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
export { TICKET_KINDS, TICKET_STATUS, type TicketKind } from "./ticket-kinds";
import { TICKET_KINDS, type TicketKind } from "./ticket-kinds";

/**
 * Wholesale help requests — raised in the customer's portal (usually about an order: something missing, damaged,
 * the wrong quantity), answered in the office. All messaging stays in the app; the office gets an in-app notification.
 */

const clean = (s: unknown, max: number) => String(s ?? "").replace(/\r\n?/g, "\n").trim().slice(0, max);

export async function createTicket(db: SupabaseClient, a: {
  orgId: string; customerId: string; customerName: string; orderId: string | null; venueId: string | null; kind: string; message: string;
  raisedBy: string | null; accessId: string | null;
}): Promise<{ ok: true; id: string; number: number } | { ok: false; error: string }> {
  const kind = (Object.keys(TICKET_KINDS).includes(a.kind) ? a.kind : "other") as TicketKind;
  const body = clean(a.message, 5000);
  if (body.length < 3) return { ok: false, error: "Tell us what happened." };
  let orderNo: string | null = null;
  if (a.orderId) {
    const { data: o } = await db.from("wholesale_orders").select("id, number").eq("id", a.orderId).eq("customer_id", a.customerId).maybeSingle();
    if (!o) return { ok: false, error: "That order wasn't found — pick it again." };
    orderNo = o.number as string;
  }
  if (a.venueId) {
    const { data: v } = await db.from("wholesale_venues").select("id").eq("id", a.venueId).eq("customer_id", a.customerId).maybeSingle();
    if (!v) a.venueId = null;
  }
  const subject = `${TICKET_KINDS[kind]}${orderNo ? ` — order ${orderNo}` : ""}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data: last } = await db.from("wholesale_tickets").select("number").eq("organisation_id", a.orgId).order("number", { ascending: false }).limit(1).maybeSingle();
    const number = Number(last?.number ?? 0) + 1;
    const { data: t, error } = await db.from("wholesale_tickets").insert({
      organisation_id: a.orgId, customer_id: a.customerId, number, order_id: a.orderId, venue_id: a.venueId, kind, subject,
      raised_by: clean(a.raisedBy, 120) || null, access_id: a.accessId, office_unread: true, customer_unread: false,
    }).select("id").single();
    if (error?.code === "23505") continue;           // two at once — take the next number
    if (error || !t) return { ok: false, error: /wholesale_tickets|does not exist/i.test(error?.message ?? "") ? "Help requests aren't switched on yet — please contact us." : "Couldn't send that — please try again." };
    await db.from("wholesale_ticket_messages").insert({ organisation_id: a.orgId, ticket_id: t.id, author_kind: "customer", author_name: clean(a.raisedBy, 120) || a.customerName, body });
    await db.from("notifications").insert({ organisation_id: a.orgId, type: "wholesale.ticket", title: `Help #${number}: ${a.customerName} — ${subject}`.slice(0, 200), body: body.slice(0, 140), link: `/wholesale/help/${t.id}`, entity_type: "wholesale_ticket", entity_id: t.id }).then(() => null, () => null);
    return { ok: true, id: t.id as string, number };
  }
  return { ok: false, error: "Couldn't send that — please try again." };
}

/** A message on a ticket from the customer (portal) or staff (office). Re-opens a resolved ticket when the customer writes. */
export async function addTicketMessage(db: SupabaseClient, a: { orgId: string; ticketId: string; from: "customer" | "staff"; authorName: string; authorId?: string | null; message: string; customerName?: string; number?: number }): Promise<{ ok: true } | { ok: false; error: string }> {
  const body = clean(a.message, 5000);
  if (!body) return { ok: false, error: "Write a message first." };
  const { error } = await db.from("wholesale_ticket_messages").insert({ organisation_id: a.orgId, ticket_id: a.ticketId, author_kind: a.from, author_name: a.authorName.slice(0, 120), author_id: a.authorId ?? null, body });
  if (error) return { ok: false, error: "Couldn't send that — please try again." };
  const now = new Date().toISOString();
  await db.from("wholesale_tickets").update(a.from === "customer"
    ? { office_unread: true, last_message_at: now, status: "open", resolved_at: null }
    : { customer_unread: true, last_message_at: now, status: "waiting_customer" }).eq("id", a.ticketId).eq("organisation_id", a.orgId);
  if (a.from === "customer") await db.from("notifications").insert({ organisation_id: a.orgId, type: "wholesale.ticket", title: `Help #${a.number ?? ""}: reply from ${a.customerName ?? a.authorName}`.slice(0, 200), body: body.slice(0, 140), link: `/wholesale/help/${a.ticketId}`, entity_type: "wholesale_ticket", entity_id: a.ticketId }).then(() => null, () => null);
  return { ok: true };
}
