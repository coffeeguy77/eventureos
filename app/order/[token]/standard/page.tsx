import { notFound } from "next/navigation";
import { readHoliday } from "@/lib/wholesale/holiday";
import { createServiceClient } from "@/lib/integrations/runtime";
import { catalogueFor, customerByToken, deliveryChoices, todayIn, venuesFor } from "@/lib/wholesale/orders";
import { readWholesale } from "@/lib/wholesale/settings";
import { cleanLines } from "@/lib/wholesale/standing";
import { staffName } from "@/lib/wholesale/portal-gate";
import { fmtDate } from "@/lib/format";
import { StandardOrders, type StandardView } from "./standard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Standard order", robots: { index: false, follow: false } };

/** The customer's standard order(s): place with one tap, change quantities, and pause a repeating one. */
export default async function StandardOrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = createServiceClient();
  const found = await customerByToken(db, token);
  if (!found) notFound();
  const { customer: c, org, access } = found;
  const ws = readWholesale(org.settings);
  const { data: rows, error } = await db.from("wholesale_standing_orders").select("id, name, lines, venue_id, repeat_weeks, next_date, active, note").eq("customer_id", c.id).order("created_at");
  const items = await catalogueFor(db, c);
  const byId = new Map(items.map((i) => [i.id, i]));
  const venues = await venuesFor(db, c.id);
  const { data: acct } = await db.from("wholesale_customers").select("po_number, requires_po, email_invoice").eq("id", c.id).maybeSingle();
  const today = todayIn(org.timezone);
  const business = await staffName(org.id);
  const list: StandardView[] = ((error ? [] : rows ?? []) as { id: string; name: string; lines: unknown; venue_id: string | null; repeat_weeks: number | null; next_date: string | null; active: boolean; note: string | null }[]).map((s) => ({
    id: s.id, name: s.name, note: s.note, active: s.active, repeatWeeks: s.repeat_weeks,
    nextLabel: s.next_date ? fmtDate(s.next_date, "long") : null,
    venue: s.venue_id ? venues.find((v) => v.id === s.venue_id)?.name ?? null : null,
    lines: cleanLines(s.lines).map((l) => { const p = byId.get(l.product_id); return { product_id: l.product_id, quantity: l.quantity, name: p?.name ?? "No longer available", price: p?.price ?? 0, available: !!p && !p.sold_out, min: p?.min_qty ?? 1 }; }),
  }));
  const dates = deliveryChoices(today, c.delivery_weekday ?? ws.deliveryWeekday, 6, readHoliday(org.settings)).map((iso) => ({ iso, label: fmtDate(iso, "long") }));
  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:px-8 sm:py-10">
      <h1 className="text-[2rem] font-bold leading-tight tracking-tight text-ink sm:text-[2.75rem]">Standard order</h1>
      <p className="mt-1 text-[1.125rem] text-ink-muted">{c.name}</p>
      {business && <p role="status" className="mt-4 rounded-2xl bg-sky-50 px-5 py-3 text-[0.9375rem] text-sky-900 ring-1 ring-inset ring-sky-200">You&apos;re signed in to {org.name} — orders you place here are recorded as placed by {business} for {c.name}.</p>}
      {list.length === 0
        ? <div className="mt-6 rounded-3xl bg-surface p-6 text-[1rem] text-ink ring-1 ring-line">You don&apos;t have a standard order yet. {org.name} can set one up for you{org.contact_email ? <> — email <a href={`mailto:${org.contact_email}`} className="font-medium text-[var(--pb)] underline">{org.contact_email}</a></> : ""}, or use <a href={`/order/${token}`} className="font-medium text-[var(--pb)] underline">Order coffee</a>.</div>
        : <StandardOrders token={token} list={list} currency={org.currency} fulfilment={c.fulfilment} dates={dates} poNumber={(acct?.po_number as string | null) ?? ""} requiresPo={!!acct?.requires_po} canEdit={access.role === "owner" || !!business} askOrderer={!!acct?.email_invoice || !!acct?.requires_po} ordererName={access.role === "staff" ? access.name ?? "" : ""} />}
    </main>
  );
}
