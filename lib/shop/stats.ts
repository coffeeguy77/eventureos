/**
 * Shop sales figures for the Orders page: this week / last week / this month / last month, the last 12 weeks and
 * the last 12 months. Pure — give it the paid orders (any order that wasn't cancelled, refunded, failed or unpaid).
 * Weeks run Monday to Sunday in the business's own time zone.
 */
export interface SaleRow { at: string; total: number }
export interface Bucket { key: string; label: string; total: number; orders: number }
export interface ShopStats { thisWeek: Bucket; lastWeek: Bucket; thisMonth: Bucket; lastMonth: Bucket; year: Bucket; weeks: Bucket[]; months: Bucket[] }

export const SALE_STATUSES = ["paid", "roasting", "packed", "shipped", "completed"];

const dayIn = (iso: string | Date, tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(typeof iso === "string" ? new Date(iso) : iso);
const addDays = (day: string, n: number) => { const d = new Date(`${day}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/** The Monday of the week a day falls in. */
export const weekStart = (day: string) => addDays(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));
const addMonths = (ym: string, n: number) => { const d = new Date(`${ym}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
const short = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-AU", { day: "numeric", month: "short", timeZone: "UTC" });
const monthName = (ym: string) => new Date(`${ym}-01T00:00:00Z`).toLocaleDateString("en-AU", { month: "short", year: "2-digit", timeZone: "UTC" });

export function shopStats(rows: SaleRow[], tz: string, now: Date = new Date()): ShopStats {
  const today = dayIn(now, tz);
  const w0 = weekStart(today), m0 = today.slice(0, 7);
  const weeks: Bucket[] = Array.from({ length: 12 }, (_, i) => { const k = addDays(w0, -7 * (11 - i)); return { key: k, label: `${short(k)} – ${short(addDays(k, 6))}`, total: 0, orders: 0 }; });
  const months: Bucket[] = Array.from({ length: 12 }, (_, i) => { const k = addMonths(m0, -(11 - i)); return { key: k, label: monthName(k), total: 0, orders: 0 }; });
  const wk = new Map(weeks.map((b) => [b.key, b])), mo = new Map(months.map((b) => [b.key, b]));
  for (const r of rows) {
    const day = dayIn(r.at, tz), t = Number(r.total) || 0;
    const w = wk.get(weekStart(day)); if (w) { w.total += t; w.orders++; }
    const m = mo.get(day.slice(0, 7)); if (m) { m.total += t; m.orders++; }
  }
  const round = (b: Bucket) => { b.total = Math.round(b.total * 100) / 100; return b; };
  weeks.forEach(round); months.forEach(round);
  const year = round({ key: "12m", label: "Last 12 months", total: months.reduce((t, b) => t + b.total, 0), orders: months.reduce((t, b) => t + b.orders, 0) });
  return { thisWeek: weeks[11], lastWeek: weeks[10], thisMonth: months[11], lastMonth: months[10], year, weeks, months };
}
