/**
 * Standard and standing orders. A standard order is a saved order the customer places with one tap. When it repeats
 * (repeat_weeks set) it's a standing order: placed automatically STANDING_LEAD_DAYS before each delivery day
 * (next_date), then next_date moves on by repeat_weeks. Pure, so it can be tested.
 */

export interface StandingLine { product_id: string; quantity: number }
/** Days before the delivery day that a standing order is placed (Monday for a Thursday delivery). */
export const STANDING_LEAD_DAYS = 3;

const UUID = /^[0-9a-f-]{36}$/i;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
export const addDays = (iso: string, n: number) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/** Product lines with whole quantities 1–1000, one line per product (later lines replace earlier ones). */
export function cleanLines(v: unknown): StandingLine[] {
  const out = new Map<string, number>();
  for (const r of Array.isArray(v) ? v.slice(0, 200) : []) {
    const o = (r && typeof r === "object" ? r : {}) as Record<string, unknown>;
    const id = String(o.product_id ?? "");
    const q = Math.round(Number(o.quantity));
    if (!UUID.test(id) || !Number.isFinite(q)) continue;
    if (q <= 0) out.delete(id); else out.set(id, Math.min(q, 1000));
  }
  return [...out].map(([product_id, quantity]) => ({ product_id, quantity }));
}

export function cleanRepeat(v: unknown): number | null {
  const n = Math.round(Number(v));
  return v === null || v === "" || v === undefined || !Number.isFinite(n) || n < 1 ? null : Math.min(n, 12);
}

/** Whether a standing order should be placed today. */
export function standingDue(s: { active: boolean; repeat_weeks: number | null; next_date: string | null }, today: string): boolean {
  return !!(s.active && s.repeat_weeks && s.next_date && ISO.test(s.next_date) && ISO.test(today) && addDays(s.next_date, -STANDING_LEAD_DAYS) <= today);
}

/** The delivery day after this one. If the job missed some (e.g. it was paused), skips past ones so it isn't placed for a day already gone. */
export function nextStandingDate(nextDate: string, repeatWeeks: number, today: string): string {
  let d = addDays(nextDate, 7 * repeatWeeks);
  for (let k = 0; k < 100 && addDays(d, -STANDING_LEAD_DAYS) < today && d < today; k++) d = addDays(d, 7 * repeatWeeks);
  return d;
}
