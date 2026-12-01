import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText, LifeBuoy, Package, RotateCcw } from "lucide-react";
import { wholesaleInvoiceLink } from "@/lib/wholesale/invoice";
import { createServiceClient } from "@/lib/integrations/runtime";
import { customerByToken } from "@/lib/wholesale/orders";
import { fmtDate, money } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Order", robots: { index: false, follow: false } };

const STATUS: Record<string, string> = { placed: "Placed", packed: "Packed", delivered: "Delivered", cancelled: "Cancelled" };

/** One past order or hire invoice: what was on it, delivery, totals — and report a problem or order it again. */
export default async function PortalOrderPage({ params }: { params: Promise<{ token: string; id: string }> }) {
  const { token, id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = createServiceClient();
  const found = await customerByToken(db, token);
  if (!found) notFound();
  const { customer: c, org } = found;
  const { data: o } = await db.from("wholesale_orders").select("*, lines:wholesale_order_lines(name, quantity, unit_price, tax_rate, line_total, position, product_id)").eq("id", id).eq("customer_id", c.id).neq("status", "pending").maybeSingle();
  if (!o) notFound();
  const lines = ((o.lines ?? []) as { name: string; quantity: number; unit_price: number; tax_rate: number; line_total: number; position: number; product_id: string | null }[]).sort((a, b) => a.position - b.position);
  const venue = o.venue_id ? (await db.from("wholesale_venues").select("name").eq("id", o.venue_id).maybeSingle()).data : null;
  const hire = o.kind === "hire";
  const cur = org.currency;
  const m = (n: number) => money(Number(n), cur, { cents: true });
  const paid = o.payment_status === "paid";
  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:px-8 sm:py-10">
      <Link href={`/order/${token}/history`} className="inline-flex items-center gap-1.5 text-[0.875rem] font-medium text-ink-muted hover:text-ink"><ArrowLeft className="h-4 w-4" />Order history</Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[2rem] font-bold leading-tight tracking-tight text-ink">{hire ? "Hire invoice" : "Order"} {o.number as string}</h1>
          <p className="mt-1 text-[0.9375rem] text-ink-muted">{hire ? "Issued" : "Ordered"} {fmtDate(o.order_date as string, "long")}{!hire && o.fulfilment === "post" ? (o.shipped_at ? ` · posted ${fmtDate(o.shipped_at as string, "long")}` : " · posted by courier when it's ready") : !hire && o.status !== "cancelled" && o.delivery_date ? ` · ${o.status === "delivered" ? "delivered" : o.fulfilment === "pickup" ? "pickup" : "delivery"} ${fmtDate(o.delivery_date as string, "long")}` : ""}{venue ? ` · ${venue.name}` : ""}</p>
        </div>
        <span className="rounded-full bg-zinc-100 px-3 py-1 text-[0.8125rem] font-medium text-ink">{hire ? (paid ? "Paid" : "Invoice") : o.fulfilment === "post" && o.shipped_at && o.status !== "cancelled" ? "Posted" : STATUS[o.status as string] ?? (o.status as string)}{!hire && paid ? " · Paid" : ""}</span>
      </div>

      <section className="mt-6 overflow-hidden rounded-3xl bg-surface ring-1 ring-line">
        <ul className="divide-y divide-line">
          {lines.map((l, i) => (
            <li key={i} className="flex items-start justify-between gap-4 px-5 py-3.5">
              <div className="min-w-0"><p className="text-[0.9375rem] font-medium text-ink">{Number(l.quantity)} × {l.name}</p>
                <p className="text-[0.8125rem] text-ink-muted">{m(l.unit_price)} each{Number(l.tax_rate) > 0 ? " + GST" : ""}</p></div>
              <p className="shrink-0 text-[0.9375rem] tabular-nums text-ink">{m(l.line_total)}</p>
            </li>
          ))}
        </ul>
        <dl className="space-y-1.5 border-t border-line bg-zinc-50/60 px-5 py-4 text-[0.9375rem]">
          <div className="flex justify-between text-ink"><dt>Subtotal</dt><dd className="tabular-nums">{m(o.subtotal as number)}</dd></div>
          {Number(o.freight) > 0 && <div className="flex justify-between text-ink"><dt>Delivery</dt><dd className="tabular-nums">{m(o.freight as number)}</dd></div>}
          <div className="flex justify-between text-ink"><dt>GST</dt><dd className="tabular-nums">{m(o.gst as number)}</dd></div>
          <div className="flex justify-between border-t border-line pt-2 text-[1.0625rem] font-bold text-ink"><dt>Total</dt><dd className="tabular-nums">{m(o.total as number)}</dd></div>
        </dl>
      </section>
      {(o.po_number || o.tracking_number) && (
        <div className="mt-4 space-y-1 rounded-2xl bg-surface px-5 py-3 text-[0.9375rem] text-ink ring-1 ring-line">
          {o.po_number && <p><span className="font-semibold">Purchase order:</span> {o.po_number as string}</p>}
          {o.tracking_number && <p className="flex flex-wrap items-center gap-x-2"><Package className="h-4 w-4 text-ink-muted" /><span className="font-semibold">Tracking:</span> {o.tracking_carrier ? `${o.tracking_carrier} ` : ""}{o.tracking_url ? <a href={o.tracking_url as string} target="_blank" rel="noopener noreferrer" className="font-medium text-[var(--pb)] underline">{o.tracking_number as string}</a> : (o.tracking_number as string)}</p>}
        </div>
      )}
      {o.customer_note && <p className="mt-4 rounded-2xl bg-surface px-5 py-3 text-[0.9375rem] text-ink ring-1 ring-line"><span className="font-semibold">Your note:</span> {o.customer_note as string}</p>}

      <div className="mt-6 flex flex-wrap gap-3">
        {o.status !== "cancelled" && <a href={wholesaleInvoiceLink(o.view_token as string)} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 rounded-xl px-5 text-[0.9375rem] font-semibold text-ink ring-1 ring-inset ring-line-strong hover:bg-zinc-50"><FileText className="h-5 w-5" />Tax invoice (PDF)</a>}
        <Link href={`/order/${token}/help/new?order=${o.id}`} className="inline-flex h-12 items-center gap-2 rounded-xl px-5 text-[0.9375rem] font-semibold text-ink ring-1 ring-inset ring-line-strong hover:bg-zinc-50"><LifeBuoy className="h-5 w-5" />Report a problem with this {hire ? "invoice" : "order"}</Link>
        {!hire && lines.some((l) => l.product_id) && <Link href={`/order/${token}?repeat=${o.id}`} className="inline-flex h-12 items-center gap-2 rounded-xl bg-[var(--pb)] px-5 text-[0.9375rem] font-semibold text-white hover:brightness-95"><RotateCcw className="h-5 w-5" />Order these again</Link>}
      </div>
    </main>
  );
}
