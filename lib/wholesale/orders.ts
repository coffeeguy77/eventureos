import "server-only";
import { holidayLineNames, openDeliveryDates, readHoliday, splitQuantity, type HolidayClosure } from "./holiday";
import type { SupabaseClient } from "@supabase/supabase-js";
import { StripeError, chargeSavedCard, createCheckout, toCents, type CheckoutSession } from "@/lib/payments/stripe";
import { loadStripe } from "@/lib/payments/service";
import { appBaseUrl } from "@/lib/integrations/registry";
import { emailConfigured, sendEmail } from "@/lib/email/send";
import { wholesaleLinkEmail, wholesaleOrderEmail } from "@/lib/email/templates";
import { fmtDate, money } from "@/lib/format";
import { WEEKDAYS, checkoutLines, cleanFulfilment, deliveryDateFor, orderFulfilment, orderTotals, priceFor, type CustomerFulfilment, type GroupPrice, type OrderFulfilment } from "./rules";
import { readWholesale } from "./settings";

/**
 * Direct wholesale orders: the customer's ordering link (their prices), placing an order, card payment through the
 * business's Stripe, and the confirmation. Used by /order/[token] and the Stripe webhook.
 */

export interface WsCustomer {
  id: string; organisation_id: string; name: string; email: string | null; billing_email: string | null; price_group: string | null;
  payment_mode: "card" | "invoice"; payment_terms_days: number; delivery_weekday: number | null; min_order: number; active: boolean; order_token: string;
  fulfilment: CustomerFulfilment;
}
export interface WsOrg { id: string; name: string; slug: string; currency: string; timezone: string; brand_colour: string | null; logo_url: string | null; contact_email: string | null; settings: Record<string, unknown> | null }
export interface CatalogueItem { id: string; sku: string | null; name: string; description: string | null; category: string | null; price: number; tax_rate: number; min_qty: number; image_url?: string | null; weight_kg?: number | null; sold_out?: boolean }

const CUST_COLS = "id, organisation_id, name, email, billing_email, price_group, payment_mode, payment_terms_days, delivery_weekday, min_order, active, order_token";

/** Pickup needs migration 0097 — until it's run, everything behaves as delivery. Remembered once it's there. */
let pickupOn = false;
export async function pickupReady(db: SupabaseClient): Promise<boolean> {
  if (pickupOn) return true;
  const { error } = await db.from("wholesale_orders").select("fulfilment, collected_at").limit(1);
  pickupOn = !error;
  return pickupOn;
}

/** Who opened the portal: the customer's own link ("owner") or a staff link they shared ("staff" — no contract). */
export interface PortalAccess { role: "owner" | "staff"; id: string | null; name: string | null }

export async function customerByToken(db: SupabaseClient, token: string) {
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const pickup = await pickupReady(db);
  const cols = pickup ? `${CUST_COLS}, fulfilment` : CUST_COLS;
  let access: PortalAccess = { role: "owner", id: null, name: null };
  let { data: raw } = await db.from("wholesale_customers").select(cols).eq("order_token", token).maybeSingle();
  if (!raw) {
    // A staff link the customer shared (0130) — quietly nothing before that migration
    const { data: a } = await db.from("wholesale_customer_access").select("id, name, customer_id, revoked_at").eq("token", token).maybeSingle();
    if (!a || a.revoked_at) return null;
    ({ data: raw } = await db.from("wholesale_customers").select(cols).eq("id", a.customer_id).maybeSingle());
    if (!raw) return null;
    access = { role: "staff", id: a.id as string, name: a.name as string };
    void db.from("wholesale_customer_access").update({ last_used_at: new Date().toISOString() }).eq("id", a.id).then(() => null, () => null);
  }
  const c = { ...(raw as unknown as WsCustomer), fulfilment: cleanFulfilment((raw as { fulfilment?: unknown }).fulfilment) };
  const { data: org } = await db.from("organisations").select("id, name, slug, currency, timezone, brand_colour, logo_url, contact_email, settings").eq("id", c.organisation_id).single();
  return { customer: c as WsCustomer, org: org as WsOrg, access };
}

export async function catalogueFor(db: SupabaseClient, c: Pick<WsCustomer, "organisation_id" | "price_group">): Promise<CatalogueItem[]> {
  const [{ data: ps }, { data: gp }] = await Promise.all([
    db.from("wholesale_products").select("id, sku, name, description, category, unit_price, tax_rate, min_qty, weight_kg, image_url, sold_out").eq("organisation_id", c.organisation_id).eq("active", true).order("category").order("position"),
    c.price_group ? db.from("wholesale_group_prices").select("product_id, price_group, unit_price").eq("organisation_id", c.organisation_id).eq("price_group", c.price_group) : Promise.resolve({ data: [] }),
  ]);
  const groups = ((gp ?? []) as GroupPrice[]).map((g) => ({ ...g, unit_price: Number(g.unit_price) }));
  return ((ps ?? []) as { id: string; sku: string | null; name: string; description: string | null; category: string | null; unit_price: number; tax_rate: number; min_qty: number; weight_kg: number | null; image_url: string | null; sold_out: boolean | null }[])
    .map((p) => ({ id: p.id, sku: p.sku, name: p.name, description: p.description, category: p.category, price: priceFor({ id: p.id, unit_price: Number(p.unit_price), tax_rate: Number(p.tax_rate) }, c.price_group, groups), tax_rate: Number(p.tax_rate), min_qty: p.min_qty,
      weight_kg: p.weight_kg == null ? null : Number(p.weight_kg), image_url: p.image_url && /^https:\/\//.test(p.image_url) ? p.image_url : null, sold_out: !!p.sold_out }));
}

export const todayIn = (tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz || "Australia/Sydney" }).format(new Date());

export function orderLink(token: string) { return `${appBaseUrl()}/order/${token}`; }
/** The pickup pass: the customer shows its QR at the counter; staff scanning it see the verified order (no sign-in). */
export function pickupPassLink(viewToken: string) { return `${appBaseUrl()}/order/pickup/${viewToken}`; }

export type PlaceResult = { ok: true; redirect?: string; number: string } | { ok: false; error: string };

/** Place an order from the ordering link. Card customers go to Stripe; account customers' orders go straight through. */
/** The delivery days a customer can choose: the next run and the {count - 1} after it (same weekday). */
/** The next `count` delivery days for this weekday, skipping any while the roastery is closed for a holiday. */
export function deliveryChoices(today: string, weekday: number, count = 6, closure?: HolidayClosure | null): string[] {
  return openDeliveryDates(deliveryDateFor(today, weekday), count, closure);
}

/** A customer's venues with the address each one is delivered to (a venue can be delivered to another venue). */
export async function venuesFor(db: SupabaseClient, customerId: string): Promise<{ id: string; name: string; deliverTo: string; address: string[] }[]> {
  const { data, error } = await db.from("wholesale_venues").select("id, name, address1, address2, suburb, state, postcode, deliver_to, active").eq("customer_id", customerId).order("position").order("name");
  if (error) return [];
  type V = { id: string; name: string; address1: string | null; address2: string | null; suburb: string | null; state: string | null; postcode: string | null; deliver_to: string | null; active: boolean };
  const all = (data ?? []) as V[];
  const byId = new Map(all.map((v) => [v.id, v]));
  const addr = (v: V) => [v.address1, v.address2, [v.suburb, v.state, v.postcode].filter(Boolean).join(" ")].filter(Boolean) as string[];
  return all.filter((v) => v.active).map((v) => { const to = (v.deliver_to && byId.get(v.deliver_to)) || v; return { id: v.id, name: v.name, deliverTo: to.name, address: addr(to) }; });
}

export interface PlaceOpts {
  deliveryDate?: string | null; venueId?: string | null;
  /** Purchase order number for this order (else the account's current PO) */ poNumber?: string | null;
  /** Placed by someone at the business on the customer's behalf (their name) — allowed while the portal is off */ onBehalf?: string | null;
  /** Placed automatically from a standing order */ standing?: string | null;
  /** Who placed it (their invoice goes to them too) */ orderedBy?: { name?: string | null; email?: string | null } | null;
  /** Holiday order from the planner: per product [ready to use, fresh roast] — each line is split in two, labelled */ holidayPlan?: Record<string, [number, number]> | null;
}

export async function placeOrder(db: SupabaseClient, token: string, items: { product_id: string; quantity: number }[], note: string | null, chosen?: string | null, opts?: PlaceOpts): Promise<PlaceResult> {
  const found = await customerByToken(db, token);
  if (!found || !found.customer.active) return { ok: false, error: "This ordering link isn't active — please contact us." };
  return placeOrderFor(db, found.customer, found.org, items, note, chosen, opts);
}

/** Place an order for a customer (from their portal, by the business on their behalf, or from a standing order). */
export async function placeOrderFor(db: SupabaseClient, c: WsCustomer, org: WsOrg, items: { product_id: string; quantity: number }[], note: string | null, chosen?: string | null, opts?: PlaceOpts): Promise<PlaceResult> {
  const ws = readWholesale(org.settings);
  const how: OrderFulfilment = orderFulfilment(c.fulfilment, chosen);
  const pickup = how === "pickup";
  const post = how === "post";
  if (!opts?.onBehalf && !opts?.standing && (!ws.ordering || !ws.portalLive)) return { ok: false, error: `Online ordering isn't open yet — please contact ${org.name}.` };
  // Purchase orders and this customer's own delivery fee (0132 — quietly nothing before it)
  const { data: acct } = await db.from("wholesale_customers").select("po_number, requires_po, freight_override").eq("id", c.id).maybeSingle();
  const po = (opts?.poNumber ?? "").trim().slice(0, 60) || (acct?.po_number as string | null) || null;
  const byEmail = String(opts?.orderedBy?.email ?? "").trim().toLowerCase().slice(0, 200);
  if (byEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(byEmail)) return { ok: false, error: "Check your email address — it doesn't look right." };
  const by = { name: String(opts?.orderedBy?.name ?? "").trim().slice(0, 120) || null, email: byEmail || null };
  if (acct?.requires_po && !po) return { ok: false, error: "Enter your purchase order number." };
  const cat = new Map((await catalogueFor(db, c)).map((p) => [p.id, p]));
  const lines = [];
  for (const it of items) {
    const q = Math.round(Number(it.quantity));
    if (!q) continue;
    const p = cat.get(String(it.product_id));
    if (!p) return { ok: false, error: "Something on your order isn't available any more — refresh the page and try again." };
    if (p.sold_out) return { ok: false, error: `${p.name} is sold out at the moment — take it off and try again.` };
    if (q < 0 || q > 1000) return { ok: false, error: `${p.name}: choose a number from ${p.min_qty} to 1,000.` };
    if (q < p.min_qty) return { ok: false, error: `${p.name}: the minimum is ${p.min_qty}.` };
    lines.push({ p, q });
  }
  if (!lines.length) return { ok: false, error: "Add something to your order first." };
  const goods = lines.reduce((t, l) => t + l.q * l.p.price, 0);
  if (!pickup && c.min_order > 0 && goods < c.min_order) return { ok: false, error: `The minimum order is ${money(c.min_order, org.currency)} (before GST).` };
  // Pickup: no delivery charge (and no minimum, above)
  const override = acct?.freight_override != null ? Number(acct.freight_override) : null;
  const freight = pickup ? 0 : override != null ? override : ws.freight > 0 && !(ws.freeFreightOver > 0 && goods >= ws.freeFreightOver) ? ws.freight : 0;
  const t = orderTotals(lines.map((l) => ({ quantity: l.q, unit_price: l.p.price, tax_rate: l.p.tax_rate })), freight);
  const today = todayIn(org.timezone);
  // The customer can pick a later delivery day (same weekday, up to 6 runs ahead); anything else falls back to the next run
  const choices = deliveryChoices(today, c.delivery_weekday ?? ws.deliveryWeekday, 6, readHoliday(org.settings));
  // Posted orders are sent as soon as they're received (dispatched today); a standing order uses its own date
  const delivery = post ? today : opts?.standing && opts.deliveryDate ? opts.deliveryDate : opts?.deliveryDate && choices.includes(opts.deliveryDate) ? opts.deliveryDate : choices[0];
  const venues = await venuesFor(db, c.id);
  const venue = opts?.venueId ? venues.find((v) => v.id === opts.venueId) ?? null : venues.length === 1 ? venues[0] : null;
  if (venues.length > 1 && !venue) return { ok: false, error: "Choose which venue this order is for." };

  // Card customers need a card on file before ordering (customers on an approved account don't)
  let savedCard: { customer: string; pm: string } | null = null;
  if (c.payment_mode === "card") {
    const { data: k } = await db.from("wholesale_customers").select("stripe_customer_id, card_payment_method").eq("id", c.id).maybeSingle();
    if (!k?.stripe_customer_id || !k?.card_payment_method) return { ok: false, error: "Add a card in Account first — it's charged when you place each order." };
    savedCard = { customer: k.stripe_customer_id as string, pm: k.card_payment_method as string };
  }

  const { data: seq, error: sErr } = await db.rpc("wholesale_next_seq", { p_org: org.id });
  if (sErr) return { ok: false, error: "Couldn't place the order — please try again." };
  const number = `W-${seq}`;
  const card = c.payment_mode === "card";
  const due = new Date(`${today}T00:00:00Z`); due.setUTCDate(due.getUTCDate() + (card ? 0 : c.payment_terms_days));
  const { data: order, error } = await db.from("wholesale_orders").insert({
    organisation_id: org.id, customer_id: c.id, number, seq, source: "eventureos", status: card ? "pending" : "placed",
    order_date: today, delivery_date: delivery, subtotal: t.subtotal, freight: t.freight, gst: t.gst, total: t.total,
    payment_mode: c.payment_mode, payment_status: "unpaid", due_date: due.toISOString().slice(0, 10), customer_note: note?.trim().slice(0, 1000) || null,
    ...(pickup ? { fulfilment: "pickup" } : post ? { fulfilment: "post" } : {}),
    ...(po ? { po_number: po } : {}),
    ...(by.name ? { ordered_by_name: by.name } : {}), ...(by.email ? { ordered_by_email: by.email } : {}),
    ...(opts?.onBehalf || opts?.standing || opts?.holidayPlan ? { office_note: [opts?.holidayPlan && Object.keys(opts.holidayPlan).length ? "Christmas order from the planner — pack and label ready-to-use and fresh-roast coffee separately" : null, opts?.onBehalf ? `Placed by ${opts.onBehalf} for the customer` : opts?.standing ? `From standing order: ${opts.standing}` : null].filter(Boolean).join(" · ") } : {}),
    // the run sheet, labels and driver app read ship_to.text — a venue with an address replaces the customer's address
    ...(venue ? { venue_id: venue.id, ship_to: { ...(venue.address.length ? { text: `${venue.deliverTo} — ${venue.address.join(", ")}` } : {}), venue: venue.name, deliver_to: venue.deliverTo } } : {}),
  }).select("id, view_token").single();
  if (error) return { ok: false, error: error.code === "23505" ? "Someone else just ordered — please press the button again." : "Couldn't place the order — please try again." };
  // Holiday order: each planned coffee line goes in as two lines — ready to use (use first) and freshly roasted (rest) —
  // so the box labels, packing list and invoice show which is which. Totals are the same.
  const plan = opts?.holidayPlan && Object.keys(opts.holidayPlan).length ? opts.holidayPlan : null;
  const closure = plan ? readHoliday(org.settings) : null;
  const rows: { name: string; q: number; p: CatalogueItem; comment: string | null }[] = [];
  for (const l of lines) {
    const pl = plan?.[l.p.id];
    if (!pl || !closure) { rows.push({ name: l.p.name, q: l.q, p: l.p, comment: null }); continue; }
    const sp = splitQuantity(l.q, { readyNow: pl[0], fresh: pl[1] });
    const n = holidayLineNames(l.p.name, closure, delivery);
    if (sp.readyNow > 0) rows.push({ name: n.ready, q: sp.readyNow, p: l.p, comment: "holiday:ready" });
    if (sp.fresh > 0) rows.push({ name: n.fresh, q: sp.fresh, p: l.p, comment: "holiday:fresh" });
  }
  await db.from("wholesale_order_lines").insert(rows.map((l, i) => ({
    organisation_id: org.id, order_id: order.id, product_id: l.p.id, sku: l.p.sku, name: l.name, quantity: l.q, unit_price: l.p.price, tax_rate: l.p.tax_rate,
    line_total: Math.round(l.q * l.p.price * 100) / 100, position: i, ...(l.comment ? { comment: l.comment } : {}),
  })));

  if (!card) { await orderPlaced(db, org, order.id as string, "account"); return { ok: true, number }; }

  // Card customers: charge the card on file now. The order is only placed if the charge goes through.
  const remove = async () => { await db.from("wholesale_order_lines").delete().eq("order_id", order.id); await db.from("wholesale_orders").delete().eq("id", order.id); };
  try {
    const cfg = await loadStripe(db, org.id);
    if (!cfg) { await remove(); return { ok: false, error: `Card payments aren't set up yet — please contact ${org.name}.` }; }
    const pi = await chargeSavedCard(cfg.secretKey, {
      amountCents: toCents(t.total), currency: org.currency, customer: savedCard!.customer, paymentMethod: savedCard!.pm,
      description: `${org.name} order ${number}: ${lines.map((l) => `${l.q} × ${l.p.name}`).join(", ")}`.slice(0, 900),
      metadata: { eventureos_wholesale_order: order.id as string, eventureos_org_id: org.id }, idempotencyKey: `wholesale-charge-${order.id}`, account: cfg.account, email: c.billing_email || c.email,
    });
    if (pi.status !== "succeeded") {
      await remove();
      return { ok: false, error: pi.status === "requires_action" ? "Your bank wants to confirm this payment, so the order wasn't placed. Add your card again in Account (your bank will check it), then order." : "The card payment didn't go through, so the order wasn't placed. Check the card in Account and try again." };
    }
    await db.from("wholesale_orders").update({ status: "placed", payment_status: "paid", paid_at: new Date().toISOString(), stripe_payment_intent: pi.id }).eq("id", order.id);
    await orderPlaced(db, org, order.id as string, "card");
    return { ok: true, number };
  } catch (e) {
    await remove();
    const msg = e instanceof StripeError ? e.message : "the payment couldn't be made";
    return { ok: false, error: `Your card was declined (${msg.replace(/\.$/, "")}), so the order wasn't placed. Update the card in Account, or contact ${org.name}.` };
  }
}

/** Card paid (Stripe webhook, or the return page if the webhook is slow). Safe to call twice. */
export async function settleWholesaleCheckout(db: SupabaseClient, orgId: string, orderId: string, s: (CheckoutSession & { id: string }) | null): Promise<string> {
  const { data: upd } = await db.from("wholesale_orders").update({ status: "placed", payment_status: "paid", paid_at: new Date().toISOString(), stripe_session_id: s?.id ?? undefined, stripe_payment_intent: s?.payment_intent ?? null })
    .eq("id", orderId).eq("organisation_id", orgId).eq("status", "pending").select("id, number");
  if (!upd?.length) return "already settled";
  const { data: org } = await db.from("organisations").select("id, name, slug, currency, timezone, brand_colour, logo_url, contact_email, settings").eq("id", orgId).single();
  await orderPlaced(db, org as WsOrg, orderId, "card");
  return `wholesale order ${upd[0].number} paid`;
}

export async function settleFromReturn(db: SupabaseClient, orgId: string, viewToken: string) {
  const { data: o } = await db.from("wholesale_orders").select("id, status, stripe_session_id").eq("organisation_id", orgId).eq("view_token", viewToken).maybeSingle();
  if (!o || o.status !== "pending" || !o.stripe_session_id) return;
  try {
    const cfg = await loadStripe(db, orgId);
    if (!cfg) return;
    const { getCheckoutSession } = await import("@/lib/payments/stripe");
    const s = await getCheckoutSession(cfg.secretKey, o.stripe_session_id as string, cfg.account);
    if (s.payment_status === "paid" && s.metadata?.eventureos_wholesale_order === o.id) await settleWholesaleCheckout(db, orgId, o.id as string, s as CheckoutSession & { id: string });
  } catch (e) { console.error("[wholesale] settle from return:", e); }
}

async function orderPlaced(db: SupabaseClient, org: WsOrg, orderId: string, how: "card" | "account") {
  const pickupCols = (await pickupReady(db)) ? ", fulfilment" : "";
  const { data: o } = await db.from("wholesale_orders").select(`number, total, delivery_date, due_date, view_token${pickupCols}, customer:wholesale_customers(name, email, billing_email, order_token), lines:wholesale_order_lines(name, quantity, line_total, position)`).eq("id", orderId).single<Record<string, unknown> & { number: string; total: number; delivery_date: string | null; due_date: string | null; view_token: string; fulfilment?: string }>();
  if (!o) return;
  const pickup = o.fulfilment === "pickup";
  const cust = o.customer as unknown as { name: string; email: string | null; billing_email: string | null; order_token: string } | null;
  const lines = ((o.lines ?? []) as { name: string; quantity: number; line_total: number; position: number }[]).sort((a, b) => a.position - b.position);
  const delivery = pickup
    ? (o.delivery_date ? `pickup — ready from ${fmtDate(o.delivery_date as string, "long")}` : "pickup")
    : o.delivery_date ? fmtDate(o.delivery_date as string, "long") : "on the next run";
  await db.from("notifications").insert({
    organisation_id: org.id, type: "wholesale.order", title: `Wholesale order ${o.number} — ${cust?.name ?? ""}`.slice(0, 200),
    body: `${lines.map((l) => `${Number(l.quantity)} × ${l.name}`).join(", ")} · ${money(o.total, org.currency)}${how === "card" ? " paid by card" : " on account"}`.slice(0, 500),
    link: `/wholesale/orders/${orderId}`, entity_type: "wholesale_order", entity_id: orderId,
  }).then(() => null, () => null);
  await db.from("activity_logs").insert({ organisation_id: org.id, actor_type: "customer", actor_label: cust?.name ?? "Wholesale customer", action: "wholesale.order_placed", entity_type: "wholesale_order", entity_id: orderId,
    summary: `${cust?.name ?? "A customer"} placed wholesale order ${o.number} (${money(o.total, org.currency)}${how === "card" ? ", paid by card" : ", on account"}) for ${delivery}` }).then(() => null, () => null);
  // Customers set to get their tax invoice by email: the invoice (PDF) goes to the account and whoever ordered
  const { data: inv } = await db.from("wholesale_orders").select("customer:wholesale_customers(email_invoice)").eq("id", orderId).maybeSingle();
  if ((inv?.customer as unknown as { email_invoice?: boolean } | null)?.email_invoice && emailConfigured()) {
    const { emailWholesaleInvoice } = await import("./invoice");
    await emailWholesaleInvoice(db, orderId).catch((e) => console.error("[wholesale] invoice email:", e));
    return;
  }
  const to = cust?.billing_email || cust?.email;
  if (to && cust && emailConfigured()) {
    const m = wholesaleOrderEmail({
      businessName: org.name, customerName: cust.name, number: o.number as string, delivery, lines: lines.map((l) => `${Number(l.quantity)} × ${l.name} — ${money(l.line_total, org.currency, { cents: true })}`),
      total: money(o.total, org.currency, { cents: true }), paidNote: how === "card" ? "Paid by card — thank you." : `On your account${o.due_date ? `, due ${fmtDate(o.due_date as string, "long")}` : ""}.`,
      url: orderLink(cust.order_token), brand: org.brand_colour, logoUrl: org.logo_url,
      pickupUrl: pickup ? pickupPassLink(o.view_token) : null,
    });
    await sendEmail({ to, ...m, replyTo: org.contact_email, fromName: org.name }).catch((e) => console.error("[wholesale] confirmation email:", e));
  }
}

/** Email a customer their ordering link (only when the business clicks the button). */
export async function emailOrderingLink(db: SupabaseClient, customerId: string, opts: { welcome?: boolean } = {}) {
  const pickupCol = (await pickupReady(db)) ? ", fulfilment" : "";
  const { data: c } = await db.from("wholesale_customers").select(`name, email, billing_email, order_token, delivery_weekday, organisation_id, payment_mode, payment_terms_days${pickupCol}`).eq("id", customerId).single<Record<string, unknown> & { name: string; email: string | null; billing_email: string | null; order_token: string; delivery_weekday: number | null; organisation_id: string; payment_mode: string; payment_terms_days: number; fulfilment?: string }>();
  if (!c) throw new Error("Customer not found.");
  const to = c.email || c.billing_email;
  if (!to) throw new Error(`${c.name} has no email address.`);
  if (!emailConfigured()) throw new Error("Email isn't set up.");
  const { data: org } = await db.from("organisations").select("name, brand_colour, logo_url, contact_email, settings").eq("id", c.organisation_id).single();
  const ws = readWholesale(org?.settings);
  const m = wholesaleLinkEmail({ businessName: org!.name as string, customerName: c.name as string, deliveryDay: WEEKDAYS[(c.delivery_weekday as number | null) ?? ws.deliveryWeekday], url: orderLink(c.order_token as string), brand: org?.brand_colour as string | null, logoUrl: org?.logo_url as string | null,
    pickup: cleanFulfilment(c.fulfilment), welcome: opts.welcome !== false,
    pays: c.payment_mode === "invoice" ? `Orders go on your account — pay within ${c.payment_terms_days} day${c.payment_terms_days === 1 ? "" : "s"}.` : "Orders are paid with the card you save in Account (secure, through Stripe)." });
  await sendEmail({ to: to as string, ...m, replyTo: org?.contact_email as string | null, fromName: org!.name as string });
  return to as string;
}
