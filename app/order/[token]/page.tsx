import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { createServiceClient } from "@/lib/integrations/runtime";
import QRCode from "qrcode";
import { catalogueFor, customerByToken, deliveryChoices, pickupPassLink, pickupReady, settleFromReturn, todayIn, venuesFor } from "@/lib/wholesale/orders";
import { deliveryDateFor } from "@/lib/wholesale/rules";
import { readWholesale } from "@/lib/wholesale/settings";
import { coverPeriod, decodePlan, encodePlan, plannerVisible, readHoliday } from "@/lib/wholesale/holiday";
import { cleanFavourites, favouriteList, readDefaultFavourites, regularProducts } from "@/lib/wholesale/favourites";
import { fmtDate, money } from "@/lib/format";
import { staffName } from "@/lib/wholesale/portal-gate";
import { OrderForm } from "./order-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Place an order", robots: { index: false, follow: false } };

const safeColour = (c?: string | null) => (c && /^#[0-9a-f]{6}$/i.test(c) ? c : "#6028EC");

export default async function WholesaleOrderPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ placed?: string; ok?: string; cancelled?: string; repeat?: string; holiday?: string }> }) {
  const { token } = await params;
  const sp = await searchParams;
  const db = createServiceClient();
  const found = await customerByToken(db, token);
  if (!found) notFound();
  const { customer: c, org } = found;
  const ws = readWholesale(org.settings);
  const brand = safeColour(org.brand_colour);
  const today = todayIn(org.timezone);
  const delivery = deliveryDateFor(today, c.delivery_weekday ?? ws.deliveryWeekday);

  // Back from Stripe: settle now if the webhook hasn't yet, then show the order
  let done: { number: string; total: number; delivery_date: string | null; paid: boolean; pickup: boolean; viewToken: string; lines: { name: string; quantity: number }[] } | null = null;
  const cols = `number, total, delivery_date, payment_status, status, view_token${(await pickupReady(db)) ? ", fulfilment" : ""}, lines:wholesale_order_lines(name, quantity)`;
  type DoneRow = { number: string; total: number; delivery_date: string | null; payment_status: string; view_token: string; fulfilment?: string; lines: { name: string; quantity: number }[] };
  let row: DoneRow | null = null;
  if (sp.placed && /^[0-9a-f]{48}$/.test(sp.placed)) {
    await settleFromReturn(db, org.id, sp.placed);
    ({ data: row } = await db.from("wholesale_orders").select(cols).eq("organisation_id", org.id).eq("customer_id", c.id).eq("view_token", sp.placed).maybeSingle<DoneRow>());
  } else if (sp.ok && /^W-\d+$/.test(sp.ok)) {
    ({ data: row } = await db.from("wholesale_orders").select(cols).eq("organisation_id", org.id).eq("customer_id", c.id).eq("number", sp.ok).maybeSingle<DoneRow>());
  }
  if (row) done = { number: row.number, total: Number(row.total), delivery_date: row.delivery_date, paid: row.payment_status === "paid", pickup: row.fulfilment === "pickup", viewToken: row.view_token, lines: row.lines ?? [] };
  // Pickup orders that are paid (or on account) get a pass: a QR the counter staff scan to see the verified order
  const passUrl = done?.pickup && (done.paid || c.payment_mode === "invoice") ? pickupPassLink(done.viewToken) : null;
  const passQr = passUrl ? await QRCode.toDataURL(passUrl, { margin: 1, width: 480 }) : null;

  const shell = (children: React.ReactNode, title = "Order coffee") => (
    <main className="mx-auto max-w-[90rem] px-4 py-6 sm:px-8 sm:py-10">
      <header className="mb-6">
        <h1 className="text-[2rem] font-bold leading-tight tracking-tight text-ink sm:text-[2.75rem]">{title}</h1>
        <p className="mt-1 text-[1.125rem] text-ink-muted sm:text-[1.375rem]">{c.name}</p>
      </header>
      {children}
    </main>
  );

  if (done) {
    return shell(
      <div className="mx-auto max-w-2xl rounded-3xl bg-surface p-6 text-center ring-1 ring-line sm:p-8">
        <CheckCircle2 className="mx-auto h-10 w-10" style={{ color: brand }} />
        <h2 className="mt-3 text-[1.375rem] font-bold text-ink">Order {done.number} is in</h2>
        <p className="mt-1 text-[0.9375rem] text-ink-muted">{done.pickup ? (done.delivery_date ? `Pickup — ready from ${fmtDate(done.delivery_date, "long")}` : "Pickup") : done.delivery_date ? `Delivery ${fmtDate(done.delivery_date, "long")}` : "We'll deliver it on the next run"} · {money(done.total, org.currency, { cents: true })} {done.paid ? "paid" : c.payment_mode === "invoice" ? "on your account" : "— payment still processing"}</p>
        {passQr && passUrl && (
          <div className="mx-auto mt-5 max-w-xs rounded-2xl bg-[#ffffff] p-4 ring-1 ring-line">
            <p className="text-[0.875rem] font-semibold text-[#18181b]">Your pickup pass</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={passQr} alt={`Pickup QR code for order ${done.number}`} className="mx-auto mt-2 h-56 w-56" />
            <p className="mt-2 text-[0.8125rem] text-[#52525b]">Show this at the counter when you collect. It&apos;s also in your confirmation email.</p>
            <a href={passUrl} className="mt-2 inline-block text-[0.8125rem] font-medium underline" style={{ color: brand }}>Open the pass</a>
          </div>
        )}
        {done.pickup && !passQr && <p className="mt-4 text-[0.8125rem] text-ink-muted">Your pickup pass (QR code) will be emailed as soon as the payment goes through.</p>}
        <ul className="mx-auto mt-4 max-w-sm text-left text-[0.875rem] text-ink">{done.lines.map((l, i) => <li key={i} className="border-t border-line py-1.5">{Number(l.quantity)} × {l.name}</li>)}</ul>
        <p className="mt-4 text-[0.8125rem] text-ink-muted">A confirmation is on its way by email. Need to change something? Just reply to it.</p>
        <a href={`/order/${token}`} className="mt-5 inline-flex h-12 items-center rounded-xl bg-[var(--pb)] px-6 text-[0.9375rem] font-semibold text-white hover:brightness-95">Place another order</a>
      </div>,
    );
  }
  if (!c.active || !ws.ordering) {
    return shell(<div className="max-w-2xl rounded-3xl bg-surface p-6 ring-1 ring-line"><p className="text-[0.9375rem] text-ink">Online ordering isn&apos;t open {c.active ? "yet" : "for this account"}. Please contact {org.name}{org.contact_email ? <> at <a href={`mailto:${org.contact_email}`} className="underline">{org.contact_email}</a></> : null} to order.</p></div>);
  }

  const items = await catalogueFor(db, c);
  const { data: lastOrder } = await db.from("wholesale_orders").select("id, lines:wholesale_order_lines(product_id, quantity)").eq("customer_id", c.id).neq("status", "cancelled").neq("status", "pending").order("order_date", { ascending: false }).limit(1).maybeSingle();
  // summed per product (a holiday order has two lines per coffee: ready to use + fresh roast)
  const sumLines = (ls: { product_id: string | null; quantity: number }[]) => ls.reduce<Record<string, number>>((m, l) => { if (l.product_id) m[l.product_id] = (m[l.product_id] ?? 0) + Number(l.quantity); return m; }, {});
  const last = sumLines((lastOrder?.lines ?? []) as { product_id: string | null; quantity: number }[]);
  // Favourites: the business's defaults + what they starred + what they buy regularly (3+ orders in 6 months)
  const since = new Date(Date.now() - 183 * 86_400_000).toISOString().slice(0, 10);
  const { data: recent } = await db.from("wholesale_orders").select("lines:wholesale_order_lines(product_id)").eq("customer_id", c.id).eq("kind", "order").neq("status", "cancelled").neq("status", "pending").gte("order_date", since).limit(300);
  const { data: favRow } = await db.from("wholesale_customers").select("favourites").eq("id", c.id).maybeSingle();
  const favourites = favouriteList(readDefaultFavourites(org.settings), cleanFavourites(favRow?.favourites), regularProducts((recent ?? []) as { lines: { product_id: string | null }[] }[]));
  const { data: addr } = await db.from("wholesale_customers").select("address1, address2, suburb, state, postcode").eq("id", c.id).maybeSingle();
  const address = addr ? [addr.address1, addr.address2, [addr.suburb, addr.state, addr.postcode].filter(Boolean).join(" ")].filter(Boolean) as string[] : [];
  // "Order these again" from an order's page: start with that order's quantities (things still on sale)
  let prefill: Record<string, number> = {};
  if (sp.repeat && /^[0-9a-f-]{36}$/i.test(sp.repeat)) {
    const { data: rep } = await db.from("wholesale_orders").select("lines:wholesale_order_lines(product_id, quantity)").eq("id", sp.repeat).eq("customer_id", c.id).maybeSingle();
    const ok = new Set(items.filter((i) => !i.sold_out).map((i) => i.id));
    prefill = Object.fromEntries(Object.entries(sumLines(((rep?.lines ?? []) as { product_id: string | null; quantity: number }[]).filter((l) => l.product_id && ok.has(l.product_id)))).map(([k, v]) => [k, Math.round(v)]));
  }
  // Christmas planner: its quantities (ready to use + fresh roast) start the order, on the last delivery before the closure
  const closure = readHoliday(org.settings);
  const staffPreview = !!(await staffName(org.id));
  const showPlanner = plannerVisible(closure, today, staffPreview);
  const cover = showPlanner ? coverPeriod(closure, c.delivery_weekday ?? ws.deliveryWeekday) : null;
  let holidayPlan: string | null = null;
  if (showPlanner && cover && sp.holiday) {
    const okIds = new Set(items.filter((i) => !i.sold_out).map((i) => i.id));
    const plan = Object.fromEntries(Object.entries(decodePlan(sp.holiday)).filter(([k]) => okIds.has(k)));
    if (Object.keys(plan).length) { prefill = Object.fromEntries(Object.entries(plan).map(([k, [a, b]]) => [k, a + b])); holidayPlan = encodePlan(plan); }
  }
  const deliveryDates = deliveryChoices(today, c.delivery_weekday ?? ws.deliveryWeekday, 6, readHoliday(org.settings)).map((iso) => ({ iso, label: fmtDate(iso, "long") }));
  const venues = await venuesFor(db, c.id);
  const { data: k } = c.payment_mode === "card" ? await db.from("wholesale_customers").select("card_brand, card_last4, card_payment_method").eq("id", c.id).maybeSingle() : { data: null };
  const cardLabel = k?.card_payment_method ? `${k.card_brand ? String(k.card_brand)[0].toUpperCase() + String(k.card_brand).slice(1) : "Card"} ending ${k.card_last4 ?? "…"}` : null;
  const noCard = c.payment_mode === "card" && !cardLabel;
  const { data: poRow } = await db.from("wholesale_customers").select("po_number, requires_po, freight_override, email_invoice").eq("id", c.id).maybeSingle();
  const fee = poRow?.freight_override != null ? Number(poRow.freight_override) : null;
  const onBehalf = await staffName(org.id);
  const payNote = c.payment_mode === "card" ? (cardLabel ? `Charged to your ${cardLabel} when you place the order. If it doesn't go through, the order isn't placed.` : "Add a card in Account to order.") : c.payment_terms_days > 0 ? `Goes on your account — pay within ${c.payment_terms_days} day${c.payment_terms_days === 1 ? "" : "s"}.` : "Goes on your account.";
  return shell(
    <>
      {onBehalf && <p role="status" className="mb-4 rounded-2xl bg-sky-50 px-5 py-3 text-[0.9375rem] text-sky-900 ring-1 ring-inset ring-sky-200">You&apos;re signed in to {org.name}, so you&apos;re seeing exactly what {c.name} sees. Orders you place here are recorded as placed by {onBehalf} for them{c.payment_mode === "card" ? " and charged to their card on file" : ""}.</p>}
      {noCard && <p role="status" className="mb-4 rounded-2xl bg-amber-50 px-5 py-4 text-[0.9375rem] text-amber-900 ring-1 ring-inset ring-amber-200">Orders are paid with the card on your account. {found.access.role === "owner" ? <><a href={`/order/${token}/account`} className="font-semibold underline">Add a card in Account</a> to start ordering.</> : "Ask the account holder to add a card in Account to start ordering."}</p>}
      {showPlanner && cover && !holidayPlan && (
        <a href={`/order/${token}/holiday`} className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface px-5 py-4 ring-1 ring-line hover:ring-[var(--pb)]">
          <span className="text-[0.9375rem] text-ink"><span className="font-semibold">Closed for Christmas {fmtDate(closure.from!, "short")} – {fmtDate(closure.to!, "short")}.</span> Last delivery {fmtDate(cover.delivery, "long")}, back {fmtDate(cover.resume, "long")}.{closure.planner === "test" ? " (Test — only you can see this.)" : ""}</span>
          <span className="rounded-xl bg-[var(--pb)] px-4 py-2 text-[0.875rem] font-semibold text-white">Plan my Christmas order</span>
        </a>
      )}
      {sp.cancelled && <p role="status" className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-[0.875rem] text-amber-800 ring-1 ring-amber-100">Card payment was cancelled — your order wasn&apos;t placed.</p>}
      {items.length === 0 ? <p className="text-ink-muted">Nothing is available to order right now.</p>
        : <OrderForm token={token} items={items} currency={org.currency} last={last} favourites={favourites} payNote={payNote} freight={fee ?? ws.freight} freeOver={fee != null ? 0 : ws.freeFreightOver} minOrder={Number(c.min_order)}
            fulfilment={c.fulfilment} address={address} deliveryDates={deliveryDates} venues={venues} prefill={prefill} holidayPlan={holidayPlan} startDate={holidayPlan ? cover?.delivery ?? null : null}
            holidayNote={holidayPlan && cover ? `Your Christmas order for ${fmtDate(cover.delivery, "long")}. We'll roast it to order and label every box: "Ready to use" coffee is for straight away; "Fresh roast" coffee is roasted${closure.roastWindow ? ` ${closure.roastWindow}` : " just before delivery"} — store it sealed and use it after the ready-to-use coffee. You can still change the quantities below.` : null} blocked={noCard} pickupHours={ws.pickupHours} pickupPlace={org.name} poNumber={(poRow?.po_number as string | null) ?? ""} requiresPo={!!poRow?.requires_po} onBehalf={onBehalf} askOrderer={!!poRow?.email_invoice || !!poRow?.requires_po} ordererName={found.access.role === "staff" ? found.access.name ?? "" : ""} />}
    </>,
  );
}
