/**
 * Business Sales P&L (pure): a unit's monthly sales from Square, its standard crew's wages, and its expenses
 * (Xero suppliers' actual spend × share, or typed-in yearly amounts) → monthly profit for the chosen months.
 * Everything is ex GST. Wages include super.
 */
export interface StaffLine {
  role: string; headcount: number; pay_type: "annual" | "hourly";
  annual: number | null; hourly: number | null; hours_per_shift: number | null; shifts_per_week: number | null; weeks_per_year: number | null;
  super_pct: number | null;
  /** 'xero' = a real person from Xero Payroll: their actual pay (× share) for the period, not the typed-in rate */
  source?: "manual" | "xero"; xero_employee_id?: string | null; share_pct?: number;
  /** a job a buyer could do themselves (e.g. the chef): its wages are an addback */
  addback?: boolean;
  /** the part of the business it belongs to (e.g. "Coffee Roastery"); none = shared */
  area?: string | null;
}
/** One person in one posted pay run (from Xero Payroll). */
export interface PayrollRow { employee_id: string; period_start: string | null; period_end: string; wages: number; super: number }

const DAY = 86400_000;
const dms = (d: string) => Date.parse(`${d}T00:00:00Z`);
/** Pay (wages + super) for one person that falls inside from..to (inclusive), spread evenly over each pay period's days. */
export function payrollBetween(rows: PayrollRow[], employeeId: string, from: string, to: string): number {
  let t = 0;
  const a = dms(from), b = dms(to);
  for (const r of rows) {
    if (r.employee_id !== employeeId) continue;
    const ps = dms(r.period_start ?? r.period_end), pe = dms(r.period_end);
    const len = Math.round((pe - ps) / DAY) + 1;
    const lo = Math.max(ps, a), hi = Math.min(pe, b);
    if (hi < lo) continue;
    t += (Number(r.wages) + Number(r.super)) * ((Math.round((hi - lo) / DAY) + 1) / len);
  }
  return t;
}
export type ExpenseKind = "cogs" | "wages" | "overhead";
/** label: the seller's own name for the line's group (e.g. "Rent", "Chef"); addback: a cost a buyer wouldn't have */
export interface ExpenseLine { kind: ExpenseKind; source: "xero" | "manual"; xero_contact_id: string | null; name: string; share_pct: number; annual: number | null; label?: string | null; addback?: boolean; area?: string | null }
/** Income from Xero: an income account (ref = account code) or a customer (ref = contact id), all of it or a share */
export interface IncomeLine { kind: "account" | "contact" | "keyword"; ref: string; name: string; share_pct: number; area?: string | null;
  /** account lines: customers (contact ids) left out — e.g. the Square deposits, already counted from Square */
  exclude?: string[] }
/** kind "split": an account's income from one customer, ref "accountCode|contactId" */
export interface IncomeRow { kind: "account" | "contact" | "split" | "keyword"; ref: string; month: string; amount: number }
/** Income and costs of one part of the business for the period ("" = shared / not in an area) */
export interface AreaTotals { area: string; income: number; cogs: number; wages: number; overheads: number }
const areaOf = (a: string | null | undefined) => (a ?? "").trim();
export const expenseKind = (v: unknown): ExpenseKind => (v === "cogs" ? "cogs" : v === "wages" ? "wages" : "overhead");
export interface DailyRow { location_id: string; day: string; category: string; sales: number; orders: number }
export interface SpendRow { contact_id: string; month: string; amount: number }

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Wages for one crew line per year, before super. */
export function yearlyPay(s: StaffLine): number {
  const n = Math.max(0, Number(s.headcount) || 0);
  if (s.pay_type === "annual") return n * Math.max(0, Number(s.annual) || 0);
  const weeks = s.weeks_per_year == null ? 52 : Math.max(0, Number(s.weeks_per_year) || 0);
  return n * Math.max(0, Number(s.hourly) || 0) * Math.max(0, Number(s.hours_per_shift) || 0) * Math.max(0, Number(s.shifts_per_week) || 0) * weeks;
}
/** Wages + super for one crew line per year. */
export function yearlyCost(s: StaffLine, unitSuper: number): number {
  const sp = s.super_pct == null ? unitSuper : Number(s.super_pct) || 0;
  return r2(yearlyPay(s) * (1 + Math.max(0, sp) / 100));
}

/** The last `count` calendar months ending with the month of `today` (YYYY-MM-01, oldest first). */
export function monthList(today: string, count: number): string[] {
  let [y, m] = today.slice(0, 7).split("-").map(Number);
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    out.unshift(`${y}-${String(m).padStart(2, "0")}-01`);
    m -= 1; if (m === 0) { m = 12; y -= 1; }
  }
  return out;
}

export interface MonthPnl { month: string; sales: number; /** of the sales, the income from Xero (the rest is Square) */ xero: number; orders: number; cogs: number; wages: number; overheads: number; gross: number; profit: number; partial: boolean; /** before the period (or the first sale): nothing counted */ nodata?: boolean }
export interface UnitPnl {
  months: MonthPnl[];
  totals: { sales: number; /** of the sales, the income from Xero */ xero: number; orders: number; cogs: number; wages: number; overheads: number; gross: number; profit: number; margin: number | null; avgOrder: number | null;
    /** costs a buyer wouldn't have (jobs they'd do themselves, owner's costs) and profit with them added back */
    addbacks: number; adjusted: number };
  /** wages + super by role/department for the period (crew lines and expenses counted as wages) */
  wagesBy: { label: string; amount: number; addback: boolean; area: string }[];
  /** every line counted as an addback, for the period */
  addbackLines: { label: string; amount: number; area: string; kind: "wages" | "expense" }[];
  /** income and costs per area, so a buyer can leave an area out */
  byArea: AreaTotals[];
  incomeLines: { name: string; area: string; total: number }[];
  byLocation: { location_id: string; sales: number; orders: number }[];
  byCategory: { category: string; sales: number }[];
  byWeekday: { day: number; label: string; avg: number; days: number }[];
  expenseLines: { name: string; kind: ExpenseKind; source: "xero" | "manual"; total: number; label: string | null; addback: boolean }[];
  crew: { role: string; yearly: number }[];
}

/** Share of month `m` (YYYY-MM-01) inside from..to (1 when no period is given). */
export function covered(m: string, from: string | undefined, to: string): number {
  if (!from) return 1;
  const [y, mo] = m.slice(0, 7).split("-").map(Number);
  const dim = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const start = from.slice(0, 7) === m.slice(0, 7) ? Number(from.slice(8, 10)) : from < m ? 1 : dim + 1;
  const end = to.slice(0, 7) === m.slice(0, 7) ? Number(to.slice(8, 10)) : to > m ? dim : 0;
  return Math.max(0, end - start + 1) / dim;
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/**
 * @param months  the months to report (oldest first); the current month counts as partial
 * @param daily   Square rows for the unit's locations (category '' = whole orders; others split by category)
 * @param exclude categories to leave out (their sales come off the whole-order totals)
 */
export function unitPnl(o: {
  months: string[]; today: string; daily: DailyRow[]; exclude: string[]; staff: StaffLine[]; superPct: number; expenses: ExpenseLine[]; spend: SpendRow[];
  /** Xero Payroll pay runs, for crew lines chosen from Xero */
  payroll?: PayrollRow[];
  /** a rolling period (e.g. this day last year → today): sales outside it are left out and the first and last months are pro-rated */
  from?: string; to?: string;
  /** Xero income lines and their monthly amounts; Square location → area; areas to leave out entirely */
  income?: IncomeLine[]; incomeRows?: IncomeRow[]; squareArea?: Record<string, string>; excludeAreas?: string[];
}): UnitPnl {
  const out = new Set((o.excludeAreas ?? []).map((a) => a.trim().toLowerCase()).filter(Boolean));
  const keep = (a: string | null | undefined) => !out.has(areaOf(a).toLowerCase());
  o = { ...o, staff: o.staff.filter((x) => keep(x.area)), expenses: o.expenses.filter((x) => keep(x.area)), income: (o.income ?? []).filter((x) => keep(x.area)) };
  const areas = new Map<string, AreaTotals>();
  const area = (a: string | null | undefined) => { const k = areaOf(a); let t = areas.get(k.toLowerCase()); if (!t) { t = { area: k, income: 0, cogs: 0, wages: 0, overheads: 0 }; areas.set(k.toLowerCase(), t); } return t; };
  const locArea = (id: string) => areaOf(o.squareArea?.[id]);
  const first = o.months[0], last = o.months[o.months.length - 1].slice(0, 7);
  // monthly category rows are dated the 1st, so only whole-day rows are held to the exact from/to
  const inRange = (d: string, cat: string) => (cat === "" && o.from ? d >= o.from && d <= (o.to ?? o.today) : d.slice(0, 7) >= first.slice(0, 7) && d.slice(0, 7) <= last);
  const ex = new Set(o.exclude.map((c) => c.toLowerCase()));
  const curMonth = `${o.today.slice(0, 7)}-01`;
  const sales = new Map<string, number>(), orders = new Map<string, number>(), loc = new Map<string, { sales: number; orders: number }>();
  const cat = new Map<string, number>(), perDay = new Map<string, number>();
  for (const r of o.daily) {
    if (!inRange(r.day, r.category)) continue;
    if (!keep(locArea(r.location_id))) continue;
    const m = `${r.day.slice(0, 7)}-01`;
    if (r.category === "") {
      sales.set(m, (sales.get(m) ?? 0) + Number(r.sales));
      orders.set(m, (orders.get(m) ?? 0) + Number(r.orders));
      const l = loc.get(r.location_id) ?? { sales: 0, orders: 0 };
      l.sales += Number(r.sales); l.orders += Number(r.orders); loc.set(r.location_id, l);
      perDay.set(r.day, (perDay.get(r.day) ?? 0) + Number(r.sales));
      area(locArea(r.location_id)).income += Number(r.sales);
    } else if (ex.has(r.category.toLowerCase())) {
      // an excluded category's sales come off that month, location and day
      sales.set(m, (sales.get(m) ?? 0) - Number(r.sales));
      const l = loc.get(r.location_id) ?? { sales: 0, orders: 0 };
      l.sales -= Number(r.sales); loc.set(r.location_id, l);
      perDay.set(r.day, (perDay.get(r.day) ?? 0) - Number(r.sales));
      area(locArea(r.location_id)).income -= Number(r.sales);
    } else cat.set(r.category, (cat.get(r.category) ?? 0) + Number(r.sales));
  }
  const manual = o.staff.filter((s) => s.source !== "xero"), real = o.staff.filter((s) => s.source === "xero" && s.xero_employee_id);
  const crewYear = manual.reduce((t, s) => t + yearlyCost(s, o.superPct), 0);
  const manualCounted = manual.map(() => 0);                // each typed-in crew line's wages over the period
  const realCrew = new Map<string, number>(); // xero_employee_id → pay counted over the whole period
  const realLine = real.map(() => 0);           // each payroll crew line's pay over the period (a person can be on two lines)
  const spend = new Map<string, number>();
  for (const s of o.spend) spend.set(`${s.contact_id}|${s.month}`, (spend.get(`${s.contact_id}|${s.month}`) ?? 0) + Number(s.amount));
  const expTotals = o.expenses.map((e) => ({ name: e.name, kind: e.kind, source: e.source, total: 0, label: e.label?.trim() || null, addback: !!e.addback, area: areaOf(e.area) }));
  const incAmt = new Map<string, number>();
  for (const r of o.incomeRows ?? []) incAmt.set(`${r.kind}|${r.ref}|${r.month}`, (incAmt.get(`${r.kind}|${r.ref}|${r.month}`) ?? 0) + Number(r.amount));
  const incTotals = (o.income ?? []).map((x) => ({ name: x.name, area: areaOf(x.area), total: 0 }));
  const months: MonthPnl[] = o.months.map((m) => {
    const f = covered(m, o.from, o.to ?? o.today);
    // the current month's Xero spend is already "so far"; an earlier month cut by the period is pro-rated
    const fSpend = m === curMonth ? 1 : f;
    let cogs = 0, overheads = 0, expWages = 0;
    o.expenses.forEach((e, i) => {
      const share = Math.max(0, Number(e.share_pct) || 0) / 100;
      const v = e.source === "xero" ? (spend.get(`${e.xero_contact_id}|${m}`) ?? 0) * share * fSpend : ((Math.max(0, Number(e.annual) || 0) * share) / 12) * f;
      expTotals[i].total += v;
      const at = area(e.area); if (e.kind === "cogs") at.cogs += v; else if (e.kind === "wages") at.wages += v; else at.overheads += v;
      if (e.kind === "cogs") cogs += v; else if (e.kind === "wages") expWages += v; else overheads += v;
    });
    // real people: what Xero Payroll paid them for the days of this month inside the period
    let realWages = 0;
    if (real.length && o.payroll?.length && f > 0) {
      const mEnd = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0)).toISOString().slice(0, 10);
      const a = o.from && o.from > m ? o.from : m, b0 = (o.to ?? o.today) < mEnd ? (o.to ?? o.today) : mEnd;
      real.forEach((r, i) => {
        const v = payrollBetween(o.payroll!, r.xero_employee_id!, a, b0) * (Math.max(0, Number(r.share_pct ?? 100)) / 100);
        realWages += v;
        realLine[i] += v;
        realCrew.set(r.xero_employee_id!, (realCrew.get(r.xero_employee_id!) ?? 0) + v);
      });
    }
    manual.forEach((st, i) => { manualCounted[i] += (yearlyCost(st, o.superPct) / 12) * f; });
    // Xero income, like supplier spend: the current month "so far", earlier months cut by the period pro-rated
    let xIncome = 0;
    (o.income ?? []).forEach((x, i) => {
      let base = incAmt.get(`${x.kind}|${x.ref}|${m}`) ?? 0;
      if (x.kind === "account") for (const c of x.exclude ?? []) base -= incAmt.get(`split|${x.ref}|${c}|${m}`) ?? 0;
      const v = base * (Math.max(0, Number(x.share_pct) || 0) / 100) * fSpend;
      xIncome += v; incTotals[i].total += v; area(x.area).income += v;
    });
    const s = (sales.get(m) ?? 0) + xIncome, wages = (crewYear / 12) * f + realWages + expWages;
    const gross = s - cogs;
    return { month: m, sales: r2(s), xero: r2(xIncome), orders: orders.get(m) ?? 0, cogs: r2(cogs), wages: r2(wages), overheads: r2(overheads), gross: r2(gross), profit: r2(gross - wages - overheads), partial: m === curMonth || f < 1, nodata: f === 0 };
  });
  const sum = (k: keyof MonthPnl) => r2(months.reduce((t, x) => t + (Number(x[k]) || 0), 0));
  // wages by role/department, and the addbacks
  const wagesMap = new Map<string, { label: string; amount: number; addback: boolean; area: string }>();
  const addWage = (label: string, amount: number, addback: boolean, ar: string) => {
    const l = label.trim() || "Team member", k = `${l.toLowerCase()}|${addback ? 1 : 0}|${ar.toLowerCase()}`;
    const w = wagesMap.get(k) ?? { label: l, amount: 0, addback, area: ar }; w.amount += amount; wagesMap.set(k, w);
  };
  manual.forEach((st, i) => { addWage(st.role, manualCounted[i], !!st.addback, areaOf(st.area)); area(st.area).wages += manualCounted[i]; });
  real.forEach((st, i) => { addWage(st.role, realLine[i], !!st.addback, areaOf(st.area)); area(st.area).wages += realLine[i]; });
  expTotals.forEach((e) => { if (e.kind === "wages") addWage(e.label || e.name, e.total, e.addback, e.area); });
  const wagesBy = [...wagesMap.values()].filter((w) => Math.abs(w.amount) >= 0.005).map((w) => ({ ...w, amount: r2(w.amount) })).sort((a, b) => b.amount - a.amount);
  const addbackLines = [
    ...wagesBy.filter((w) => w.addback).map((w) => ({ label: `${w.label} wages`, amount: w.amount, area: w.area, kind: "wages" as const })),
    ...expTotals.filter((e) => e.addback && e.kind !== "wages").map((e) => ({ label: e.label ? `${e.label} — ${e.name}` : e.name, amount: r2(e.total), area: e.area, kind: "expense" as const })),
  ].filter((a) => a.amount > 0);
  const addbacks = r2(addbackLines.reduce((t, a) => t + a.amount, 0));
  const totals = { sales: sum("sales"), xero: sum("xero"), orders: sum("orders"), cogs: sum("cogs"), wages: sum("wages"), overheads: sum("overheads"), gross: sum("gross"), profit: sum("profit"), margin: null as number | null, avgOrder: null as number | null, addbacks, adjusted: 0 };
  totals.adjusted = r2(totals.profit + addbacks);
  totals.margin = totals.sales > 0 ? Math.round((totals.profit / totals.sales) * 1000) / 10 : null;
  // average sale: Square takings over Square orders (Xero income has no orders)
  totals.avgOrder = totals.orders > 0 ? r2((totals.sales - totals.xero) / totals.orders) : null;
  const wd = WEEKDAYS.map((label, day) => ({ day, label, total: 0, days: 0 }));
  for (const [d, v] of perDay) { const w = new Date(`${d}T12:00:00Z`).getUTCDay(); wd[w].total += v; wd[w].days += 1; }
  return {
    months, totals, wagesBy, addbackLines,
    byArea: [...areas.values()].map((a) => ({ area: a.area, income: r2(a.income), cogs: r2(a.cogs), wages: r2(a.wages), overheads: r2(a.overheads) })).sort((a, b) => (a.area === "" ? 1 : b.area === "" ? -1 : b.income - a.income)),
    incomeLines: incTotals.map((x) => ({ ...x, total: r2(x.total) })),
    byLocation: [...loc.entries()].map(([location_id, v]) => ({ location_id, sales: r2(v.sales), orders: v.orders })).sort((a, b) => b.sales - a.sales),
    byCategory: [...cat.entries()].map(([category, v]) => ({ category, sales: r2(v) })).sort((a, b) => b.sales - a.sales),
    byWeekday: wd.map((w) => ({ day: w.day, label: w.label, avg: w.days ? r2(w.total / w.days) : 0, days: w.days })),
    expenseLines: expTotals.map((e) => ({ ...e, total: r2(e.total) })),
    crew: o.staff.map((s) => ({ role: s.role, yearly: s.source === "xero" && s.xero_employee_id ? r2(realCrew.get(s.xero_employee_id) ?? 0) : yearlyCost(s, o.superPct) })),
  };
}

/**
 * Where a unit's figures start: `from`, or later if there's no data yet — the first Square sale or the first month of
 * Xero income on the unit, whichever comes first (a division can have Xero income from before its Square location began).
 */
export function countStart(from: string, firstSale: string | null, income: IncomeLine[], rows: IncomeRow[]): string {
  const refs = new Set(income.map((x) => `${x.kind}|${x.ref}`));
  let firstInc: string | null = null;
  for (const r of rows) if (refs.has(`${r.kind}|${r.ref}`) && Math.abs(Number(r.amount)) >= 0.005 && (!firstInc || r.month < firstInc)) firstInc = r.month;
  const first = [firstSale, firstInc].filter((x): x is string => !!x).sort()[0] ?? null;
  return first && first > from ? first : from;
}

/** One income line of a Xero invoice, receive-money transaction or credit note (ex GST), with its wording. */
export interface XeroIncomeLine { month: string; account_code: string; description: string | null; reference: string | null; amount: number; doc_id?: string | null }

/** The words to look for, tidied: lower case, single spaces, only letters, numbers and simple punctuation. */
export function cleanKeyword(k: string): string {
  return String(k ?? "").toLowerCase().replace(/[^a-z0-9&'\- ]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}

/**
 * Income by keyword: every line of each Xero invoice (or receive-money transaction / credit note) that mentions a
 * keyword anywhere — in a line's description or the reference — so the whole event bill counts, not just the line that
 * says it. A line in one of this unit's income accounts is already counted there, so isn't counted again; an invoice
 * matching two keywords counts for the first. Returns monthly rows (kind "keyword", ref = the keyword) for unitPnl.
 */
export function keywordIncome(income: IncomeLine[], lines: XeroIncomeLine[]): { rows: IncomeRow[]; counted: Map<XeroIncomeLine, string>; skipped: Map<XeroIncomeLine, string>; mentions: Set<XeroIncomeLine> } {
  const words = income.filter((x) => x.kind === "keyword").map((x) => cleanKeyword(x.ref)).filter((k) => k.length >= 3);
  const accounts = new Set(income.filter((x) => x.kind === "account").map((x) => x.ref));
  const textOf = (l: XeroIncomeLine) => ` ${l.description ?? ""} ${l.reference ?? ""} `.toLowerCase().replace(/\s+/g, " ");
  const docOf = (l: XeroIncomeLine, i: number) => l.doc_id || `#${i}`;
  // which keyword each invoice belongs to (the first keyword any of its lines mentions)
  const docKw = new Map<string, string>(), mentions = new Set<XeroIncomeLine>();
  lines.forEach((l, i) => {
    const kw = words.find((k) => textOf(l).includes(k));
    if (!kw) return;
    mentions.add(l);
    const d = docOf(l, i), cur = docKw.get(d);
    if (!cur || words.indexOf(kw) < words.indexOf(cur)) docKw.set(d, kw);
  });
  const sums = new Map<string, IncomeRow>();
  const counted = new Map<XeroIncomeLine, string>(), skipped = new Map<XeroIncomeLine, string>();
  lines.forEach((l, i) => {
    const kw = docKw.get(docOf(l, i));
    if (!kw) return;
    if (accounts.has(l.account_code)) { skipped.set(l, l.account_code); return; }
    counted.set(l, kw);
    const key = `${kw}|${l.month}`;
    const r = sums.get(key) ?? { kind: "keyword" as const, ref: kw, month: l.month, amount: 0 };
    r.amount += Number(l.amount) || 0;
    sums.set(key, r);
  });
  return { rows: [...sums.values()].map((r) => ({ ...r, amount: Math.round(r.amount * 100) / 100 })), counted, skipped, mentions };
}

/** A unit's Xero income from `fromMonth` on (whole months), with each line's share and left-out customers — for summaries. */
export function xeroIncomeTotal(income: IncomeLine[], rows: IncomeRow[], fromMonth: string): number {
  const amt = new Map<string, number>();
  for (const r of rows) if (r.month >= fromMonth) amt.set(`${r.kind}|${r.ref}`, (amt.get(`${r.kind}|${r.ref}`) ?? 0) + Number(r.amount));
  let t = 0;
  for (const x of income) {
    let v = amt.get(`${x.kind}|${x.ref}`) ?? 0;
    if (x.kind === "account") for (const c of x.exclude ?? []) v -= amt.get(`split|${x.ref}|${c}`) ?? 0;
    t += v * (Math.max(0, Number(x.share_pct) || 0) / 100);
  }
  return Math.round(t * 100) / 100;
}
