/**
 * Holiday closure (e.g. Christmas) for wholesale: the dates the roastery is closed, the last delivery before and the
 * first after, and the customer's planner that turns their last 3 months of orders into one bigger order to cover
 * the gap. Pure, so it can be tested.
 *
 * Settings live in organisations.settings.wholesale.holiday.
 */

const ISO = /^\d{4}-\d{2}-\d{2}$/;
export const addDays = (iso: string, n: number) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const weekdayOf = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay();
const iso = (v: unknown) => (typeof v === "string" && ISO.test(v) ? v : null);

/** off: nobody sees it · test: only you (signed in, previewing a customer) · live: every customer */
export type PlannerMode = "off" | "test" | "live";
export interface PublicHoliday { date: string; name: string }
export interface HolidayClosure {
  /** Roastery closed from / to (inclusive). No deliveries in between. */
  from: string | null; to: string | null;
  /** Last delivery before the closure, and the first delivery back. */
  lastDelivery: string | null; resumeDelivery: string | null;
  /**
   * Coffee in the big order that's ready to use straight away covers this many days from delivery; the rest is roasted
   * fresh in the days before and labelled to rest and be used after that.
   */
  readyDays: number;
  /** When the fresh coffee was roasted, as shown on labels and in the planner (e.g. "14–16 Dec"). */
  roastWindow: string;
  /** Public holidays in the gap, offered as tick boxes (ticked = the customer is closed). */
  holidays: PublicHoliday[];
  /** A short note from the business shown at the top of the planner. */
  message: string;
  planner: PlannerMode;
}

/** ACT public holidays over Christmas 2026 (act.gov.au). */
export const ACT_HOLIDAYS_2026: PublicHoliday[] = [
  { date: "2026-12-25", name: "Christmas Day" },
  { date: "2026-12-26", name: "Boxing Day" },
  { date: "2026-12-28", name: "Boxing Day (extra public holiday)" },
  { date: "2027-01-01", name: "New Year's Day" },
];

export function readHoliday(settings: unknown): HolidayClosure {
  const w = ((((settings ?? {}) as Record<string, unknown>).wholesale ?? {}) as Record<string, unknown>);
  const h = ((w.holiday ?? {}) as Record<string, unknown>);
  const rd = Number(h.ready_days);
  const hol = Array.isArray(h.holidays) ? h.holidays : null;
  return {
    from: iso(h.from), to: iso(h.to), lastDelivery: iso(h.last_delivery), resumeDelivery: iso(h.resume_delivery),
    readyDays: Number.isInteger(rd) && rd >= 0 && rd <= 60 ? rd : 7,
    roastWindow: typeof h.roast_window === "string" ? h.roast_window.trim().slice(0, 60) : "",
    holidays: hol ? hol.map((x) => (x && typeof x === "object" ? x : {}) as Record<string, unknown>).filter((x) => iso(x.date)).map((x) => ({ date: x.date as string, name: String(x.name ?? "Public holiday").trim().slice(0, 60) || "Public holiday" })).slice(0, 20) : ACT_HOLIDAYS_2026,
    message: typeof h.message === "string" ? h.message.trim().slice(0, 600) : "",
    planner: h.planner === "live" || h.planner === "test" ? h.planner : "off",
  };
}

/** Is the closure set up enough to use (closed dates and both delivery dates, in a sensible order)? */
export function closureReady(c: HolidayClosure): boolean {
  return !!(c.from && c.to && c.lastDelivery && c.resumeDelivery && c.from <= c.to && c.lastDelivery < c.from && c.resumeDelivery > c.to);
}

/** No deliveries while the roastery is closed. */
export function deliveryClosed(date: string, c: HolidayClosure | null | undefined): boolean {
  return !!(c && c.from && c.to && date >= c.from && date <= c.to);
}

/** Weekly delivery dates starting `first`, skipping any in the closure, `count` of them. */
export function openDeliveryDates(first: string, count: number, c: HolidayClosure | null | undefined): string[] {
  const out: string[] = [];
  for (let d = first, guard = 0; out.length < count && guard < 60; d = addDays(d, 7), guard++) if (!deliveryClosed(d, c)) out.push(d);
  return out;
}

/** Is the planner showing now: live for everyone, test only for the business previewing. Hidden after the last delivery. */
export function plannerVisible(c: HolidayClosure, today: string, staffPreview: boolean): boolean {
  if (!closureReady(c) || c.planner === "off") return false;
  if (c.lastDelivery && today > c.lastDelivery) return false;
  return c.planner === "live" || staffPreview;
}

/**
 * The stretch the holiday order has to last for a customer: from its delivery day to the day before the first
 * delivery back. A customer on another delivery weekday gets their own last delivery (on or before the business's)
 * and first one back (on or after).
 */
export function coverPeriod(c: HolidayClosure, weekday?: number | null): { delivery: string; until: string; resume: string } | null {
  if (!closureReady(c)) return null;
  let delivery = c.lastDelivery!, resume = c.resumeDelivery!;
  if (weekday != null && weekday >= 0 && weekday <= 6) {
    while (weekdayOf(delivery) !== weekday) delivery = addDays(delivery, -1);
    while (weekdayOf(resume) !== weekday || deliveryClosed(resume, c)) resume = addDays(resume, 1);
  }
  return { delivery, until: addDays(resume, -1), resume };
}

/** Every date from `from` to `to` inclusive. */
export function daysBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to && out.length < 400; d = addDays(d, 1)) out.push(d);
  return out;
}

/** Days the customer trades in a stretch: their open weekdays, minus the dates they've said they're closed. */
export function tradingDays(from: string, to: string, openWeekdays: number[], closed: Iterable<string> = []): string[] {
  const shut = new Set(closed);
  const open = new Set(openWeekdays);
  return daysBetween(from, to).filter((d) => open.has(weekdayOf(d)) && !shut.has(d));
}

export interface HistoryLine { product_id: string; quantity: number }
export interface PlanProduct { id: string; name: string; min_qty: number; weight_kg?: number | null; sold_out?: boolean }
export interface PlanLine {
  product_id: string; name: string;
  /** What they used over the history window, and per trading day */
  history: number; perDay: number;
  /** Before rounding: what the gap needs with the buffer */
  need: number;
  /** Whole units to order, split into ready-to-use (use first) and freshly roasted (rest, use later) */
  quantity: number; readyNow: number; fresh: number;
}

/**
 * Recommend quantities for the gap.
 * - perDay = units ordered in the history window ÷ the customer's trading days in that window
 * - need = perDay × trading days in the gap × (1 + buffer)
 * - rounded up to whole units (and at least the product's minimum when anything's needed)
 * - readyNow covers the trading days in the first `readyDays` from delivery; the rest is fresh roast
 */
export function planHoliday(o: {
  history: HistoryLine[]; products: PlanProduct[];
  historyFrom: string; historyTo: string;
  gapFrom: string; gapTo: string;
  openWeekdays: number[]; closed?: Iterable<string>;
  bufferPct: number; readyDays: number;
}): { lines: PlanLine[]; historyDays: number; gapDays: number; readyDays: number } {
  const closed = [...(o.closed ?? [])];
  const histDays = tradingDays(o.historyFrom, o.historyTo, o.openWeekdays).length;
  const gap = tradingDays(o.gapFrom, o.gapTo, o.openWeekdays, closed);
  const readyEnd = addDays(o.gapFrom, Math.max(0, o.readyDays) - 1);
  const readyShare = gap.length ? gap.filter((d) => d <= readyEnd).length / gap.length : 0;
  const used = new Map<string, number>();
  for (const h of o.history) if (h.product_id && Number(h.quantity) > 0) used.set(h.product_id, (used.get(h.product_id) ?? 0) + Number(h.quantity));
  const buffer = 1 + Math.max(0, Math.min(200, Number(o.bufferPct) || 0)) / 100;
  const lines: PlanLine[] = [];
  for (const p of o.products) {
    const history = used.get(p.id) ?? 0;
    if (!history || p.sold_out) continue;
    const perDay = histDays ? history / histDays : 0;
    const need = perDay * gap.length * buffer;
    let quantity = need > 0 ? Math.ceil(need - 1e-9) : 0;
    if (quantity > 0 && quantity < (p.min_qty || 1)) quantity = p.min_qty || 1;
    const readyNow = Math.min(quantity, Math.round(quantity * readyShare));
    lines.push({ product_id: p.id, name: p.name, history, perDay, need, quantity, readyNow, fresh: quantity - readyNow });
  }
  lines.sort((a, b) => b.quantity - a.quantity || a.name.localeCompare(b.name));
  return { lines, historyDays: histDays, gapDays: gap.length, readyDays: gap.filter((d) => d <= readyEnd).length };
}

/** Split a final quantity the same way the plan did (the customer can change quantities in the cart). */
export function splitQuantity(q: number, plan: { readyNow: number; fresh: number } | null | undefined): { readyNow: number; fresh: number } {
  const total = (plan?.readyNow ?? 0) + (plan?.fresh ?? 0);
  if (!plan || total <= 0 || q <= 0) return { readyNow: Math.max(0, q), fresh: 0 };
  const readyNow = Math.min(q, Math.round((q * plan.readyNow) / total));
  return { readyNow, fresh: q - readyNow };
}

/** Plan carried from the planner to the order form in the URL: {product: [readyNow, fresh]}. */
export function encodePlan(plan: Record<string, [number, number]>): string {
  // ids and numbers only (plain ASCII), so btoa is safe — works in the browser and on the server
  return btoa(JSON.stringify(plan)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function decodePlan(v: unknown): Record<string, [number, number]> {
  if (typeof v !== "string" || v.length > 8000) return {};
  try {
    const b64 = v.replace(/-/g, "+").replace(/_/g, "/");
    const o = JSON.parse(atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4))) as Record<string, unknown>;
    const out: Record<string, [number, number]> = {};
    for (const [k, val] of Object.entries(o ?? {})) {
      if (!/^[0-9a-f-]{36}$/i.test(k) || !Array.isArray(val)) continue;
      const a = Math.max(0, Math.min(1000, Math.round(Number(val[0]) || 0))), b = Math.max(0, Math.min(1000, Math.round(Number(val[1]) || 0)));
      if (a + b > 0) out[k] = [a, b];
    }
    return out;
  } catch { return {}; }
}

/** Line names for the two halves of a holiday line (they print on the box labels and the invoice). */
export function holidayLineNames(name: string, c: HolidayClosure, delivery: string): { ready: string; fresh: string } {
  const restUntil = addDays(delivery, Math.max(0, c.readyDays));
  const d = new Date(`${restUntil}T00:00:00Z`);
  const when = `${d.getUTCDate()} ${d.toLocaleString("en-AU", { month: "short", timeZone: "UTC" })}`;
  return {
    ready: `${name} — READY TO USE (use first)`,
    fresh: `${name} — FRESH ROAST${c.roastWindow ? ` ${c.roastWindow}` : ""} (rest, use from ${when})`,
  };
}
