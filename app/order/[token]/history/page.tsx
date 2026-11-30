import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { notFound } from "next/navigation";
import { createServiceClient } from "@/lib/integrations/runtime";
import { customerByToken } from "@/lib/wholesale/orders";
import { fmtDate, money } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Order history", robots: { index: false, follow: false } };

const STATUS: Record<string, { label: string; cls: string }> = {
  placed: { label: "Placed", cls: "bg-sky-50 text-sky-700 ring-sky-100" },
  packed: { label: "Packed", cls: "bg-amber-50 text-amber-800 ring-amber-100" },
  delivered: { label: "Delivered", cls: "bg-emerald-50 text-emerald-700 ring-emerald-100" },
  cancelled: { label: "Cancelled", cls: "bg-zinc-100 text-zinc-600 ring-zinc-200" },
};

/** The customer's own orders (newest first, latest 30 unless ?all=1) with delivery status and Paid where we know it.
 * Unpaid totals are not shown: imported history doesn't reliably say what has been paid. */
export default async function OrderHistoryPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ all?: string }> }) {
  const { token } = await params;
  const all = (await searchParams).all === "1";
  const LIMIT = all ? 500 : 30;
  const db = createServiceClient();
  const found = await customerByToken(db, token);
  if (!found) notFound();
  const { customer: c, org } = found;
  const { data } = await db.from("wholesale_orders").select("*, lines:wholesale_order_lines(name, quantity)")
    .eq("customer_id", c.id).eq("organisation_id", org.id).neq("status", "pending").order("order_date", { ascending: false }).limit(LIMIT + 1);
  type O = { kind?: string; id: string; number: string; status: string; order_date: string; delivery_date: string | null; total: number; payment_status: string | null; due_date: string | null; lines: { name: string; quantity: number }[] };
  const rows = (data ?? []) as unknown as O[];
  const more = rows.length > LIMIT;
  const orders = rows.slice(0, LIMIT);
  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-10">
      <h1 className="text-[2rem] font-bold leading-tight tracking-tight text-ink sm:text-[2.75rem]">Order history</h1>
      <p className="mt-1 text-[1.125rem] text-ink-muted">{c.name}</p>
      {orders.length === 0 ? <p className="mt-8 text-ink-muted">No orders yet. <Link href={`/order/${token}`} className="font-semibold text-[var(--pb)] hover:underline">Place your first order</Link></p> : (
        <ul className="mt-6 space-y-3">
          {orders.map((o) => {
            const s = o.kind === "hire" ? { label: "Hire invoice", cls: "bg-violet-50 text-violet-700 ring-violet-100" } : STATUS[o.status] ?? STATUS.placed;
            const paid = o.payment_status === "paid";
            return (
              <li key={o.id}><Link href={`/order/${token}/history/${o.id}`} className="block rounded-2xl bg-surface p-4 ring-1 ring-line hover:ring-line-strong sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="flex flex-wrap items-center gap-2 text-[1.0625rem] font-semibold text-ink">{o.number}<span className={`rounded-full px-2 py-0.5 text-[0.75rem] font-medium ring-1 ring-inset ${s.cls}`}>{s.label}</span></p>
                    <p className="mt-0.5 text-[0.875rem] text-ink-muted">Ordered {fmtDate(o.order_date)}{o.delivery_date && o.status !== "cancelled" ? ` · ${o.status === "delivered" ? "delivered" : "delivery"} ${fmtDate(o.delivery_date, "weekday")}` : ""}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[1.0625rem] font-bold tabular-nums text-ink">{money(o.total, org.currency, { cents: true })}</p>
                    {o.status !== "cancelled" && paid && <p className="text-[0.8125rem] text-emerald-700">Paid</p>}
                  </div>
                </div>
                <p className="mt-2 flex items-end justify-between gap-3 text-[0.875rem] text-ink"><span>{o.lines.map((l) => `${Number(l.quantity)} × ${l.name}`).join(", ")}</span><span className="inline-flex shrink-0 items-center gap-0.5 font-medium text-[var(--pb)]">Details<ChevronRight className="h-4 w-4" /></span></p>
              </Link></li>
            );
          })}
        </ul>
      )}
      {more && <p className="mt-6 text-center"><Link href={`/order/${token}/history?all=1`} className="font-semibold text-[var(--pb)] hover:underline">Show older orders</Link></p>}
    </main>
  );
}
