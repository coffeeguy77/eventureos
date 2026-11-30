/**
 * Equipment hire — charged by the week from the start date until the item is returned, on a weekly hire invoice.
 * Rates are before GST; GST (10%) is added. Each hire week is charged when it begins (a week that has started is
 * charged in full, including the week it's returned in). Pure, so it can be tested.
 */

export interface HireRate { name: string; weekly: number }
/** Starting list (Wholesale → Settings), ex GST per week. */
export const DEFAULT_HIRE_RATES: HireRate[] = [
  { name: "San Remo Zoe Competition 2-group coffee machine", weekly: 110 },
  { name: "San Remo Cafe Racer coffee machine", weekly: 275 },
  { name: "La Marzocco GB5 3-group coffee machine", weekly: 275 },
  { name: "La Marzocco PB 3-group coffee machine", weekly: 275 },
  { name: "Coffee grinder", weekly: 70 },
];
export const HIRE_GST_RATE = 10;

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const addDays = (iso: string, n: number) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

export function readHireRates(settings: unknown): HireRate[] {
  const w = (((settings ?? {}) as Record<string, unknown>).wholesale ?? {}) as Record<string, unknown>;
  if (!Array.isArray(w.hire_rates)) return DEFAULT_HIRE_RATES;
  return cleanHireRates(w.hire_rates);
}
export function cleanHireRates(v: unknown): HireRate[] {
  return (Array.isArray(v) ? v : []).slice(0, 50).map((r) => {
    const o = (r && typeof r === "object" ? r : {}) as Record<string, unknown>;
    return { name: String(o.name ?? "").trim().slice(0, 160), weekly: Math.round(Math.max(0, Number(o.weekly) || 0) * 100) / 100 };
  }).filter((r) => r.name);
}

/** The hire weeks (each 7 days from the start date) to invoice now: begun by `today`, before the return date, not yet billed. */
export function hireWeeksDue(h: { start_date: string; returned_on: string | null; billed_through: string | null }, today: string, maxWeeks = 26): { from: string; to: string }[] {
  if (!ISO.test(h.start_date) || !ISO.test(today)) return [];
  const out: { from: string; to: string }[] = [];
  for (let k = 0; k < 1000 && out.length < maxWeeks; k++) {
    const from = addDays(h.start_date, 7 * k);
    if (from > today) break;
    if (h.returned_on && from >= h.returned_on) break;     // returned before this week began
    const to = addDays(from, 6);
    if (h.billed_through && to <= h.billed_through) continue;
    out.push({ from, to });
  }
  return out;
}

/** Totals for a hire invoice: rates are ex GST, GST added on top. */
export function hireTotals(lines: { amount: number }[]): { subtotal: number; gst: number; total: number } {
  const subtotal = Math.round(lines.reduce((t, l) => t + l.amount, 0) * 100) / 100;
  const gst = Math.round(subtotal * HIRE_GST_RATE) / 100;
  return { subtotal, gst, total: Math.round((subtotal + gst) * 100) / 100 };
}
