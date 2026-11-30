import Link from "next/link";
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

/** The customer's own orders (newest first) with delivery and payment status. */
export default async function OrderHistoryPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = createServiceClient();
  const found = await customerByToken(db, token);
  if (!found) notFound();
  const { customer: c, org } = found;
  const { data } = await db.from("wholesale_orders").select("id, number, status, order_date, delivery_date, total, payment_status, due_date, lines:wholesale_order_lines(name, quantity)")
    .eq("customer_id", c.id).eq("organisation_id", org.id).neq("status", "pending").order("order_date", { ascending: false }).limit(100);
  type O = { id: string; number: string; status: string; order_date: string; delivery_date: string | null; total: number; payment_status: string | null; due_date: string | null; lines: { name: string; quantity: number }[] };
  const orders = (data ?? []) as unknown as O[];
  const owing = orders.filter((o) => o.status !== "cancelled" && o.payment_status !== "paid" && o.payment_status !== "n/a");
  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-10">
      <h1 className="text-[2rem] font-bold leading-tight tracking-tight text-ink sm:text-[2.75rem]">Order history</h1>
      <p className="mt-1 text-[1.125rem] text-ink-muted">{c.name}</p>
      {c.payment_mode === "invoice" && owing.length > 0 && (
        <p className="mt-5 rounded-2xl bg-surface px-5 py-4 text-[0.9375rem] text-ink ring-1 ring-line">
          <span className="font-semibold">{owing.length} order{owing.length === 1 ? "" : "s"} on your account not marked paid yet</span> · {money(owing.reduce((t, o) => t + Number(o.total), 0), org.currency, { cents: true })}.
          <span className="block text-[0.8125rem] text-ink-muted">If you&apos;ve already paid, it may still be updating on our side.</span>
        </p>
      )}
      {orders.length === 0 ? <p className="mt-8 text-ink-muted">No orders yet. <Link href={`/order/${token}`} className="font-semibold text-[var(--pb)] hover:underline">Place your first order</Link></p> : (
        <ul className="mt-6 space-y-3">
          {orders.map((o) => {
            const s = STATUS[o.status] ?? STATUS.placed;
            const paid = o.payment_status === "paid";
            return (
              <li key={o.id} className="rounded-2xl bg-surface p-4 ring-1 ring-line sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="flex flex-wrap items-center gap-2 text-[1.0625rem] font-semibold text-ink">{o.number}<span className={`rounded-full px-2 py-0.5 text-[0.75rem] font-medium ring-1 ring-inset ${s.cls}`}>{s.label}</span></p>
                    <p className="mt-0.5 text-[0.875rem] text-ink-muted">Ordered {fmtDate(o.order_date)}{o.delivery_date && o.status !== "cancelled" ? ` · ${o.status === "delivered" ? "delivered" : "delivery"} ${fmtDate(o.delivery_date, "weekday")}` : ""}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[1.0625rem] font-bold tabular-nums text-ink">{money(o.total, org.currency, { cents: true })}</p>
                    {o.status !== "cancelled" && <p className={`text-[0.8125rem] ${paid ? "text-emerald-700" : "text-ink-muted"}`}>{paid ? "Paid" : o.payment_status === "n/a" ? "" : o.due_date ? `Due ${fmtDate(o.due_date)}` : "Not paid yet"}</p>}
                  </div>
                </div>
                <p className="mt-2 text-[0.875rem] text-ink">{o.lines.map((l) => `${Number(l.quantity)} × ${l.name}`).join(", ")}</p>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
