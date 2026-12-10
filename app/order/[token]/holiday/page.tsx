import { notFound } from "next/navigation";
import { createServiceClient } from "@/lib/integrations/runtime";
import { catalogueFor, customerByToken, todayIn } from "@/lib/wholesale/orders";
import { readWholesale } from "@/lib/wholesale/settings";
import { addDays, coverPeriod, plannerVisible, readHoliday } from "@/lib/wholesale/holiday";
import { staffName } from "@/lib/wholesale/portal-gate";
import { fmtDate } from "@/lib/format";
import { HolidayPlanner } from "./planner";

export const dynamic = "force-dynamic";
export const metadata = { title: "Christmas planner", robots: { index: false, follow: false } };

/** How many days of past orders the planner averages over. */
const HISTORY_DAYS = 90;

export default async function HolidayPlannerPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = createServiceClient();
  const found = await customerByToken(db, token);
  if (!found) notFound();
  const { customer: c, org } = found;
  const ws = readWholesale(org.settings);
  const closure = readHoliday(org.settings);
  const today = todayIn(org.timezone);
  const preview = !!(await staffName(org.id));
  const cover = coverPeriod(closure, c.delivery_weekday ?? ws.deliveryWeekday);

  const shell = (children: React.ReactNode) => (
    <main className="mx-auto max-w-[90rem] px-4 py-6 sm:px-8 sm:py-10">
      <header className="mb-6">
        <h1 className="text-[2rem] font-bold leading-tight tracking-tight text-ink sm:text-[2.75rem]">Christmas planner</h1>
        <p className="mt-1 text-[1.125rem] text-ink-muted sm:text-[1.375rem]">{c.name}</p>
      </header>
      {children}
    </main>
  );
  if (!plannerVisible(closure, today, preview) || !cover) {
    return shell(<div className="max-w-2xl rounded-3xl bg-surface p-6 ring-1 ring-line"><p className="text-[0.9375rem] text-ink">The Christmas planner isn&apos;t open right now. <a href={`/order/${token}`} className="font-semibold text-[var(--pb)] underline">Place a normal order</a>.</p></div>);
  }

  // Their last 3 months of orders (each product's total), from this portal and from Ordermentum
  const historyFrom = addDays(today, -HISTORY_DAYS);
  const historyTo = addDays(today, -1);
  const { data: orders } = await db.from("wholesale_orders").select("order_date, lines:wholesale_order_lines(product_id, quantity)")
    .eq("customer_id", c.id).eq("kind", "order").not("status", "in", "(cancelled,pending)").gte("order_date", historyFrom).lte("order_date", historyTo).limit(500);
  const history = ((orders ?? []) as { lines: { product_id: string | null; quantity: number }[] }[])
    .flatMap((o) => o.lines ?? []).filter((l) => l.product_id).map((l) => ({ product_id: l.product_id!, quantity: Number(l.quantity) }));
  const items = await catalogueFor(db, c);
  const products = items.map((i) => ({ id: i.id, name: i.name, min_qty: i.min_qty, weight_kg: i.weight_kg ?? null, sold_out: !!i.sold_out, price: i.price }));
  const holidays = closure.holidays.filter((h) => h.date >= cover.delivery && h.date <= cover.until);

  return shell(
    <>
      {closure.planner === "test" && <p role="status" className="mb-4 rounded-2xl bg-sky-50 px-5 py-3 text-[0.9375rem] text-sky-900 ring-1 ring-inset ring-sky-200 dark:bg-sky-950/40 dark:text-sky-100 dark:ring-sky-800">Test mode — only you can see this planner. Customers will see it when you switch it to Live in Wholesale → Settings.</p>}
      <HolidayPlanner
        token={token} currency={org.currency} brandName={org.name}
        closure={{ from: closure.from!, to: closure.to!, readyDays: closure.readyDays, roastWindow: closure.roastWindow, message: closure.message }}
        cover={cover} coverLabels={{ delivery: fmtDate(cover.delivery, "long"), resume: fmtDate(cover.resume, "long") }}
        holidays={holidays} history={history} historyFrom={historyFrom} historyTo={historyTo} historyDays={HISTORY_DAYS} products={products}
      />
    </>,
  );
}
