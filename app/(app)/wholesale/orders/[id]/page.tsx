import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, MapPin } from "lucide-react";
import { requireOrg } from "@/lib/context";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { OrderEdit } from "@/components/wholesale/order-edit";
import { OrderTracking } from "@/components/wholesale/order-tracking";
import { wholesaleInvoiceLink } from "@/lib/wholesale/invoice";
import { fmtDate, fmtDateTime, money } from "@/lib/format";
import { accuracyWords, mapPin } from "@/lib/wholesale/deliveries";

export const dynamic = "force-dynamic";

export default async function WholesaleOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase, org } = await requireOrg();
  const { data: o } = await supabase.from("wholesale_orders")
    .select("*, customer:wholesale_customers(id, name, business_name, phone, email, address1, address2, suburb, state, postcode, delivery_instructions), lines:wholesale_order_lines(name, sku, quantity, unit_price, tax_rate, line_total, comment, position)")
    .eq("id", id).eq("organisation_id", org.id).maybeSingle();
  if (!o) notFound();
  const c = o.customer as { id: string; name: string; business_name: string | null; phone: string | null; email: string | null; address1: string | null; address2: string | null; suburb: string | null; state: string | null; postcode: string | null; delivery_instructions: string | null } | null;
  const lines = ((o.lines ?? []) as { name: string; sku: string | null; quantity: number; unit_price: number; tax_rate: number; line_total: number; comment: string | null; position: number }[]).sort((a, b) => a.position - b.position);
  const cur = org.currency;
  // Delivery proof from the driver's staff app (works before migration 0096 — the card just doesn't show)
  const { data: dlog } = await supabase.from("wholesale_delivery_log").select("id, action, at, by_name, lat, lng, accuracy_m, geo_error, device_time, note").eq("organisation_id", org.id).eq("order_id", o.id).order("at", { ascending: false }).limit(20);
  const proof = (dlog ?? []) as { id: string; action: "delivered" | "undone"; at: string; by_name: string; lat: number | null; lng: number | null; accuracy_m: number | null; geo_error: string | null; device_time: string | null; note: string | null }[];
  const direct = o.source === "eventureos";
  return (
    <div>
      <div className="mb-5">
        <p className="mb-1 text-[0.75rem] text-ink-faint"><Link href="/wholesale/orders" className="hover:text-ink">Orders</Link> / {o.number}</p>
        <h1 className="flex flex-wrap items-center gap-2 text-[1.375rem] font-semibold tracking-tight text-ink">{o.number}<span className="font-normal text-ink-muted">· {c?.name ?? "Unknown customer"}</span></h1>
        <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.8125rem] text-ink-muted">
          <Badge tone={direct ? "brand" : "slate"}>{direct ? "Ordered here" : "Ordermentum"}</Badge>
          {o.fulfilment === "pickup" && <Badge tone="amber">Pickup</Badge>}{o.fulfilment === "post" && <Badge tone="blue">Posted by courier</Badge>}
          {o.collected_at && <span>Collected {fmtDateTime(o.collected_at as string, org.timezone)}{o.collected_by ? ` · handed over by ${o.collected_by}` : ""}</span>}
          {o.fulfilment === "pickup" && <a href={`/order/pickup/${o.view_token}`} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-700 hover:underline print:hidden">Pickup pass</a>}
          <span>Ordered {fmtDate(o.order_date, "long")}</span>
          {o.delivery_date && <Link href={`/wholesale?run=${o.delivery_date}`} className="hover:underline">Delivery {fmtDate(o.delivery_date, "long")}</Link>}
          {direct && <span>{o.payment_status === "paid" ? `Paid${o.paid_at ? ` ${fmtDateTime(o.paid_at, org.timezone)}` : ""}` : o.payment_mode === "invoice" ? `On account${o.due_date ? `, due ${fmtDate(o.due_date)}` : ""}` : "Not paid"}</span>}
          {!direct && <span>Payment handled by Ordermentum</span>}
          <span className="flex gap-3 print:hidden"><Link href={`/print/wholesale-labels?order=${o.id}&size=4x6`} className="font-medium text-brand-700 hover:underline">Labels 4×6</Link><Link href={`/print/wholesale-labels?order=${o.id}&size=a4`} className="font-medium text-brand-700 hover:underline">Labels A4</Link></span>
        </p>
      </div>
      {o.needs_check && <div className="mb-4 flex gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-[0.8125rem] text-amber-900 ring-1 ring-inset ring-amber-200"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />Check this order: {o.needs_check}</div>}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Items" subtitle="Prices ex GST" />
          <table className="w-full text-[0.8438rem]">
            <thead><tr className="border-y border-line text-left text-[0.7188rem] uppercase tracking-wide text-ink-faint"><th className="px-5 py-2 font-medium">Item</th><th className="px-2 py-2 text-right font-medium">Qty</th><th className="px-2 py-2 text-right font-medium">Price</th><th className="px-5 py-2 text-right font-medium">Total</th></tr></thead>
            <tbody className="divide-y divide-line">
              {lines.map((l, i) => (
                <tr key={i}><td className="px-5 py-2 text-ink">{l.name}{Number(l.tax_rate) > 0 && <span className="ml-1 text-[0.6875rem] text-ink-faint">GST</span>}{l.comment && <span className="block text-[0.75rem] text-ink-muted">{l.comment}</span>}</td><td className="px-2 py-2 text-right tabular">{Number(l.quantity)}</td><td className="px-2 py-2 text-right tabular text-ink-muted">{money(l.unit_price, cur, { cents: true })}</td><td className="px-5 py-2 text-right tabular text-ink">{money(l.line_total, cur, { cents: true })}</td></tr>
              ))}
            </tbody>
          </table>
          <dl className="space-y-1 border-t border-line px-5 py-3 text-[0.8125rem]">
            <div className="flex justify-between text-ink-muted"><dt>Subtotal</dt><dd className="tabular">{money(o.subtotal, cur, { cents: true })}</dd></div>
            {Number(o.freight) > 0 && <div className="flex justify-between text-ink-muted"><dt>Freight</dt><dd className="tabular">{money(o.freight, cur, { cents: true })}</dd></div>}
            {Number(o.discount) > 0 && <div className="flex justify-between text-ink-muted"><dt>Discount</dt><dd className="tabular">−{money(o.discount, cur, { cents: true })}</dd></div>}
            <div className="flex justify-between text-ink-muted"><dt>GST</dt><dd className="tabular">{money(o.gst, cur, { cents: true })}</dd></div>
            <div className="flex justify-between pt-1 text-[0.9375rem] font-semibold text-ink"><dt>Total</dt><dd className="tabular">{money(o.total, cur, { cents: true })}</dd></div>
          </dl>
          {(o.po_number || o.fulfilment === "post") && <p className="mx-5 mb-3 text-[0.875rem] text-ink">{o.po_number ? <>Purchase order: <span className="font-semibold">{o.po_number}</span></> : null}{o.po_number && o.fulfilment === "post" ? " · " : ""}{o.fulfilment === "post" ? "Post it by courier" : ""}{o.ordered_by_name || o.ordered_by_email ? ` · Ordered by ${[o.ordered_by_name, o.ordered_by_email].filter(Boolean).join(", ")}` : ""}</p>}
          {o.customer_note && <p className="mx-5 mb-4 rounded-md bg-amber-50 px-3 py-2 text-[0.8125rem] text-amber-900 ring-1 ring-inset ring-amber-100">Customer note: {o.customer_note}</p>}
        </Card>
        <div className="space-y-6">
          <Card className="p-5"><OrderEdit id={o.id} status={o.status} delivery={o.delivery_date} payment={o.payment_status} note={o.office_note} needsCheck={o.needs_check} direct={direct} /></Card>
          {direct && o.status !== "pending" && o.status !== "cancelled" && (
            <Card className="p-5"><OrderTracking id={o.id} invoiceUrl={wholesaleInvoiceLink(o.view_token as string)} sentAt={(o.invoice_sent_at as string | null) ?? null} showTracking={o.fulfilment === "post" || !!o.tracking_number}
              initial={{ carrier: (o.tracking_carrier as string | null) ?? "", number: (o.tracking_number as string | null) ?? "", url: (o.tracking_url as string | null) ?? "", shipped_at: (o.shipped_at as string | null) ?? "" }} /></Card>
          )}
          {proof.length > 0 && (
            <Card>
              <CardHeader title="Delivery proof" subtitle="Ticked off in the driver's staff app — time and phone location" />
              <ul className="divide-y divide-line border-t border-line">
                {proof.map((p) => (
                  <li key={p.id} className="px-5 py-3 text-[0.8125rem]">
                    <p className="font-medium text-ink">{p.action === "delivered" ? "Delivered" : "Tick undone"} · {fmtDateTime(p.at, org.timezone)} · {p.by_name}</p>
                    {p.action === "delivered" && (p.lat != null && p.lng != null
                      ? <a href={mapPin({ lat: p.lat, lng: p.lng })} target="_blank" rel="noopener noreferrer" className="mt-0.5 inline-flex items-center gap-1 text-brand-700 hover:underline"><MapPin className="h-3.5 w-3.5" />Show on map ({accuracyWords(p.accuracy_m)})</a>
                      : <p className="mt-0.5 text-rose-700">No location — {p.geo_error ?? "the phone didn't share it"}</p>)}
                    {p.note && <p className="mt-0.5 text-ink-muted">Note: {p.note}</p>}
                    {p.device_time && Math.abs(Date.parse(p.device_time) - Date.parse(p.at)) > 5 * 60_000 && <p className="mt-0.5 text-[0.75rem] text-ink-faint">Phone clock said {fmtDateTime(p.device_time, org.timezone)}</p>}
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {c && (
            <Card>
              <CardHeader title={<Link href={`/wholesale/customers/${c.id}`} className="hover:text-brand-700">{c.name}</Link>} subtitle={c.business_name ?? undefined} />
              <div className="space-y-1 px-5 pb-5 text-[0.8125rem] text-ink-muted">
                {(o.ship_to as { text?: string } | null)?.text ? <p>Deliver to: {(o.ship_to as { text: string }).text}</p> : <p>{[c.address1, c.address2, [c.suburb, c.state, c.postcode].filter(Boolean).join(" ")].filter(Boolean).join(", ") || "No address"}</p>}
                {c.phone && <p>{c.phone}</p>}{c.email && <p>{c.email}</p>}
                {c.delivery_instructions && <p className="text-sky-800">Delivery: {c.delivery_instructions}</p>}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
