import "server-only";
import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadSquare } from "@/lib/square/server";
import { cleanGan, orderName, signatureOf, type UseItem } from "./core";

/**
 * Square gift cards for client accounts: find a card by its number, copy its activity (each spend with the order's
 * items and the name on it), and load top-ups. Uses the business's Square connection.
 */
const API = "https://connect.squareup.com/v2";
const VERSION = "2024-10-17";

export const ganHash = (gan: string) => createHash("sha256").update(`gan:${cleanGan(gan)}`).digest("hex");

async function sq<T>(token: string, path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: init?.method ?? "GET",
    headers: { authorization: `Bearer ${token}`, "square-version": VERSION, accept: "application/json", ...(init?.body ? { "content-type": "application/json" } : {}) },
    body: init?.body ? JSON.stringify(init.body) : undefined, cache: "no-store", signal: AbortSignal.timeout(20000),
  });
  const j = (await res.json().catch(() => ({}))) as T & { errors?: { detail?: string; code?: string; category?: string }[] };
  if (!res.ok) {
    const e = j.errors?.[0];
    if (e?.category === "AUTHENTICATION_ERROR" || e?.code === "INSUFFICIENT_SCOPES") throw new Error("Square won't let EventureOS read gift cards — reconnect Square with gift card access (Settings → Integrations → Square).");
    throw new Error(`Square: ${e?.detail ?? e?.code ?? res.status}`);
  }
  return j;
}

export interface SquareCard { id: string; gan: string; balance_cents: number; state: string; currency: string }
type Money = { amount?: number; currency?: string };

export async function squareFor(db: SupabaseClient, orgId: string) {
  const cfg = await loadSquare(db, orgId);
  if (!cfg) throw new Error("Square isn't connected (Settings → Integrations → Square).");
  return cfg;
}

/** Find a Square gift card by the number on it. */
export async function cardByGan(token: string, gan: string): Promise<SquareCard> {
  const r = await sq<{ gift_card?: { id: string; gan: string; state: string; balance_money?: Money } }>(token, "/gift-cards/from-gan", { method: "POST", body: { gan: cleanGan(gan) } });
  if (!r.gift_card) throw new Error("Square has no gift card with that number.");
  const g = r.gift_card;
  return { id: g.id, gan: g.gan, state: g.state, balance_cents: g.balance_money?.amount ?? 0, currency: g.balance_money?.currency ?? "AUD" };
}

export async function cardById(token: string, id: string): Promise<SquareCard> {
  const r = await sq<{ gift_card?: { id: string; gan: string; state: string; balance_money?: Money } }>(token, `/gift-cards/${encodeURIComponent(id)}`);
  const g = r.gift_card!;
  return { id: g.id, gan: g.gan, state: g.state, balance_cents: g.balance_money?.amount ?? 0, currency: g.balance_money?.currency ?? "AUD" };
}

interface Activity {
  id: string; type: string; location_id?: string; created_at: string; gift_card_balance_money?: Money;
  [k: string]: unknown;
}
/** Money in or out of the card for an activity (negative = spent). */
function amountOf(a: Activity): { cents: number; payment: string | null } {
  const d = (k: string) => (a[k] ?? {}) as { amount_money?: Money; payment_id?: string };
  const pos = (k: string) => ({ cents: d(k).amount_money?.amount ?? 0, payment: d(k).payment_id ?? null });
  const neg = (k: string) => ({ cents: -(d(k).amount_money?.amount ?? 0), payment: d(k).payment_id ?? null });
  switch (a.type) {
    case "REDEEM": return neg("redeem_activity_details");
    case "LOAD": return pos("load_activity_details");
    case "ACTIVATE": return pos("activate_activity_details");
    case "REFUND": return pos("refund_activity_details");
    case "UNLINKED_ACTIVITY_REFUND": return pos("unlinked_activity_refund_activity_details");
    case "ADJUST_INCREMENT": return pos("adjust_increment_activity_details");
    case "ADJUST_DECREMENT": return neg("adjust_decrement_activity_details");
    case "CLEAR_BALANCE": return neg("clear_balance_activity_details");
    case "DEACTIVATE": return neg("deactivate_activity_details");
    case "TRANSFER_BALANCE_FROM": return neg("transfer_balance_from_activity_details");
    case "TRANSFER_BALANCE_TO": return pos("transfer_balance_to_activity_details");
    default: return { cents: 0, payment: null };
  }
}

type SqOrder = {
  id: string; ticket_name?: string; customer_id?: string;
  line_items?: { name?: string; quantity?: string; variation_name?: string; modifiers?: { name?: string }[] }[];
  fulfillments?: { pickup_details?: { recipient?: { display_name?: string } }; delivery_details?: { recipient?: { display_name?: string } }; shipment_details?: { recipient?: { display_name?: string } } }[];
};
const itemsOf = (o: SqOrder | undefined): UseItem[] => (o?.line_items ?? []).map((l) => {
  const v = l.variation_name && !/^regular$/i.test(l.variation_name) ? `${l.variation_name} ` : "";
  const mods = (l.modifiers ?? []).map((m) => m.name).filter(Boolean);
  return { name: `${v}${l.name ?? "Item"}${mods.length ? ` (${mods.join(", ")})` : ""}`.trim().slice(0, 120), qty: Math.max(1, Math.round(Number(l.quantity ?? 1))) };
});

/**
 * Copy a card's activity into giftcard_uses. New spends get their order looked up (items + name), a few hundred per
 * run until the deadline; the rest are picked up next time. The client's own name corrections are never touched.
 */
export async function syncAccount(db: SupabaseClient, orgId: string, accountId: string, opts: { deadlineMs?: number } = {}): Promise<{ added: number; lookedUp: number; more: boolean; balance_cents: number }> {
  const deadline = Date.now() + (opts.deadlineMs ?? 45_000);
  const { data: acct } = await db.from("giftcard_accounts").select("id, square_gift_card_id").eq("id", accountId).eq("organisation_id", orgId).single();
  if (!acct?.square_gift_card_id) throw new Error("This account has no Square gift card linked.");
  const cfg = await squareFor(db, orgId);
  const card = await cardById(cfg.token, acct.square_gift_card_id as string);

  // activity since a little before the latest we have (or the last 13 months the first time)
  const { data: last } = await db.from("giftcard_uses").select("at").eq("account_id", accountId).order("at", { ascending: false }).limit(1).maybeSingle();
  const begin = last?.at ? new Date(Date.parse(last.at as string) - 2 * 86400e3) : new Date(Date.now() - 395 * 86400e3);
  const rows: Record<string, unknown>[] = [];
  // Square rejects long time ranges ("Time range provided is not valid"), so walk it in 30-day windows
  const WINDOW = 30 * 86400e3;
  let calls = 0;
  for (let from = begin.getTime(); from < Date.now() && Date.now() < deadline; from += WINDOW) {
  const to = Math.min(from + WINDOW, Date.now() + 60e3);
  let cursor: string | undefined;
  for (let i = 0; i < 100 && calls < 300 && Date.now() < deadline; i++, calls++) {
    const qs = new URLSearchParams({ gift_card_id: card.id, begin_time: new Date(from).toISOString(), end_time: new Date(to).toISOString(), limit: "100", sort_order: "ASC" });
    if (cursor) qs.set("cursor", cursor);
    const r = await sq<{ gift_card_activities?: Activity[]; cursor?: string }>(cfg.token, `/gift-cards/activities?${qs}`);
    for (const a of r.gift_card_activities ?? []) {
      const { cents, payment } = amountOf(a);
      rows.push({ id: a.id, organisation_id: orgId, account_id: accountId, at: a.created_at, type: a.type, amount_cents: cents,
        balance_cents: a.gift_card_balance_money?.amount ?? null, location_id: a.location_id ?? null, payment_id: payment });
    }
    cursor = r.cursor;
    if (!cursor) break;
  }
  }
  let added = 0;
  for (let i = 0; i < rows.length; i += 500) {
    const { data, error } = await db.from("giftcard_uses").upsert(rows.slice(i, i + 500), { onConflict: "id", ignoreDuplicates: true }).select("id");
    if (error) throw new Error(`Couldn't save card activity: ${error.message}`);
    added += data?.length ?? 0;
  }

  // look up orders for spends we haven't looked at yet (order_id null = not yet; '' = looked, no order)
  let lookedUp = 0, more = false;
  const { data: todo } = await db.from("giftcard_uses").select("id, payment_id").eq("account_id", accountId).is("order_id", null).not("payment_id", "is", null).order("at", { ascending: false }).limit(400);
  const custCache = new Map<string, string | null>();
  const pending = (todo ?? []) as { id: string; payment_id: string }[];
  for (let i = 0; i < pending.length; i += 50) {
    if (Date.now() > deadline) { more = true; break; }
    const chunk = pending.slice(i, i + 50);
    const pays = await Promise.all(chunk.map((u) => sq<{ payment?: { order_id?: string; note?: string; customer_id?: string } }>(cfg.token, `/payments/${encodeURIComponent(u.payment_id)}`).then((r) => r.payment ?? null, () => null)));
    const orderIds = [...new Set(pays.map((p) => p?.order_id).filter(Boolean) as string[])];
    const orders = new Map<string, SqOrder>();
    if (orderIds.length) {
      const r = await sq<{ orders?: SqOrder[] }>(cfg.token, "/orders/batch-retrieve", { method: "POST", body: { order_ids: orderIds } }).catch(() => ({ orders: [] as SqOrder[] }));
      for (const o of r.orders ?? []) orders.set(o.id, o);
    }
    for (let k = 0; k < chunk.length; k++) {
      const p = pays[k];
      const o = p?.order_id ? orders.get(p.order_id) : undefined;
      const custId = o?.customer_id || p?.customer_id || null;
      let customer: string | null = null;
      if (custId) {
        if (!custCache.has(custId)) {
          const c = await sq<{ customer?: { given_name?: string; family_name?: string; nickname?: string; company_name?: string } }>(cfg.token, `/customers/${encodeURIComponent(custId)}`).then((r) => r.customer ?? null, () => null);
          custCache.set(custId, c ? ([c.given_name, c.family_name].filter(Boolean).join(" ") || c.nickname || null) : null);
        }
        customer = custCache.get(custId) ?? null;
      }
      const f = o?.fulfillments?.[0];
      const recipient = f?.pickup_details?.recipient?.display_name ?? f?.delivery_details?.recipient?.display_name ?? f?.shipment_details?.recipient?.display_name ?? null;
      const n = orderName({ recipient, ticket: o?.ticket_name ?? null, customer, note: p?.note ?? null });
      const items = itemsOf(o);
      await db.from("giftcard_uses").update({ order_id: p?.order_id ?? "", name: n.name, name_source: n.source, items, signature: signatureOf(items) }).eq("id", chunk[k].id);
      lookedUp++;
    }
  }
  if (pending.length === 400) more = true;
  await db.from("giftcard_accounts").update({ balance_cents: card.balance_cents, balance_at: new Date().toISOString(), synced_at: new Date().toISOString(), sync_error: null, updated_at: new Date().toISOString() }).eq("id", accountId);
  return { added, lookedUp, more, balance_cents: card.balance_cents };
}

/** Put money on the card after the client has paid us (by card through Stripe). Square charges a load fee. */
export async function loadCard(db: SupabaseClient, orgId: string, giftCardId: string, cents: number, ref: { paymentId: string; reference: string }): Promise<string> {
  const cfg = await squareFor(db, orgId);
  if (!cfg.locationId) throw new Error("Choose your Square location in Settings → Integrations → Square first.");
  const r = await sq<{ gift_card_activity?: { id: string } }>(cfg.token, "/gift-cards/activities", { method: "POST", body: {
    idempotency_key: `eos-load-${ref.paymentId}`.slice(0, 45),
    gift_card_activity: { type: "LOAD", location_id: cfg.locationId, gift_card_id: giftCardId,
      load_activity_details: { amount_money: { amount: cents, currency: "AUD" }, buyer_payment_instrument_ids: [ref.paymentId.slice(0, 40)], reference_id: ref.reference.slice(0, 40) } },
  } });
  if (!r.gift_card_activity?.id) throw new Error("Square didn't confirm the top-up.");
  return r.gift_card_activity.id;
}
