import { money } from "@/lib/format";
import type { Bucket, ShopStats } from "@/lib/shop/stats";

/** Shop sales at a glance on the Orders page: this/last week, this/last month, 12 weeks and 12 months. */
export function SalesStats({ stats, currency }: { stats: ShopStats; currency: string }) {
  const m = (n: number) => money(n, currency);
  const change = (now: Bucket, before: Bucket, sofar: string) => before.total > 0 ? `${now.total >= before.total ? "up" : "down"} ${Math.abs(Math.round(((now.total - before.total) / before.total) * 100))}% on ${sofar}` : null;
  const tiles: { label: string; b: Bucket; hint?: string | null }[] = [
    { label: "This week", b: stats.thisWeek, hint: change(stats.thisWeek, stats.lastWeek, "all of last week") },
    { label: "Last week", b: stats.lastWeek },
    { label: "This month", b: stats.thisMonth, hint: change(stats.thisMonth, stats.lastMonth, "all of last month") },
    { label: "Last month", b: stats.lastMonth },
    { label: "Last 12 months", b: stats.year },
  ];
  return (
    <section aria-label="Sales" className="mb-5 grid gap-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-2xl bg-surface p-4 ring-1 ring-line">
            <p className="text-[0.8125rem] text-ink-muted">{t.label}</p>
            <p className="mt-1 text-[1.375rem] font-semibold leading-tight tracking-tight text-ink">{m(t.b.total)}</p>
            <p className="mt-0.5 text-[0.75rem] text-ink-muted">{t.b.orders} order{t.b.orders === 1 ? "" : "s"}{t.hint ? ` · ${t.hint}` : ""}</p>
          </div>
        ))}
      </div>
      <details className="rounded-2xl bg-surface ring-1 ring-line">
        <summary className="cursor-pointer select-none px-4 py-3 text-[0.875rem] font-medium text-ink">Week by week and month by month</summary>
        <div className="grid gap-6 px-4 pb-4 lg:grid-cols-2">
          <Bars title="Last 12 weeks (Monday to Sunday)" rows={stats.weeks} m={m} />
          <Bars title="Last 12 months" rows={stats.months} m={m} />
        </div>
        <p className="px-4 pb-4 text-[0.75rem] text-ink-muted">Order totals including postage, for paid orders. Cancelled, refunded, failed and test orders are left out.</p>
      </details>
    </section>
  );
}

function Bars({ title, rows, m }: { title: string; rows: Bucket[]; m: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.total));
  return (
    <div className="min-w-0">
      <p className="mb-2 text-[0.8125rem] font-medium text-ink">{title}</p>
      <ul className="grid gap-1.5">
        {[...rows].reverse().map((r) => (
          <li key={r.key} className="grid grid-cols-[7.5rem_1fr_auto] items-center gap-2 text-[0.8125rem]">
            <span className="truncate text-ink-muted">{r.label}</span>
            <span className="h-3 rounded-full bg-canvas"><span className="block h-3 rounded-full bg-ink/70" style={{ width: `${r.total > 0 ? Math.max(2, (r.total / max) * 100) : 0}%` }} /></span>
            <span className="whitespace-nowrap text-right tabular-nums text-ink">{m(r.total)} <span className="text-ink-muted">· {r.orders}</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}
