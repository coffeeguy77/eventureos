import "server-only";
import { createServiceClient } from "@/lib/integrations/runtime";
import type { TourSpace } from "@/components/sales/tour";
import { FIGURES, readPage, type FigureKey } from "./page-settings";
import { categoryTotal, fullMonths, type YearStats } from "./stats";
import { all, loadStatRows, sydneyToday } from "./stats-server";
import { saleStats } from "./stats";
import { cleanKeyword, countStart, expenseKind, keywordIncome, unitPnl, yearlyCost, type AreaTotals, type IncomeLine, type IncomeRow, type ExpenseLine, type PayrollRow, type StaffLine } from "./pnl";
import { galleryDisplay, type GalleryDisplay } from "./format";

/**
 * What the public listing page (/for-sale/<slug>) shows. Read with the service role: anonymous visitors have no
 * access to the sale tables, so every rule about who sees what lives here.
 *  · anyone (when the page is public, or with a buyer link): the listing, the shown tour rooms, public report sections
 *  · a buyer who has signed the NDA (or one approved, when no NDA is required): buyer report sections and the sales history
 *  · revoked buyers and hidden sections: never
 */
export interface PublicBuyer { id: string; name: string; status: "requested" | "invited" | "nda_signed" | "approved" | "revoked"; nda_signed_at: string | null }
/** One rolling year on the page. Figures the visitor may not see are left out entirely (never sent to the browser). */
export interface PublicYear {
  label: string; from: string; to: string; complete: boolean;
  figures: Partial<Record<FigureKey, number | string>>;
  charts?: { categories: { category: string; sales: number }[]; bestSellers: { item: string; qty: number; sales: number }[]; weekdays: { label: string; avg: number }[];
    /** sales = Square; xero = income from Xero in the month */
    months: { month: string; sales: number; coffees: number; xero?: number }[] };
  /** total sales split into Square and each Xero income line */
  breakdown?: { square: number; lines: { name: string; total: number }[] };
  pnl?: { sales: number; cogs: number; wages: number; overheads: number; profit: number; margin: number | null;
    /** wages + super by role/department (never names), and the costs a buyer wouldn't have */
    wagesBy?: { label: string; amount: number; addback: boolean; area: string }[]; addbacks?: { label: string; amount: number; area: string; kind: "wages" | "expense" }[]; adjusted?: number;
    /** income and costs per area of the business (area "" = shared), so the buyer can leave an area out */
    byArea?: AreaTotals[] };
}
export interface PublicDash {
  headline: string; years: PublicYear[]; figureLabels: Record<string, string>;
  crew?: { role: string; headcount: number; yearly: number; addback?: boolean }[];
  valuation?: { profit: number; addbacks: { label: string; amount: number }[]; adjusted: number; multiple: number; equipment: number; value: number;
    /** the seller's own typed-in addbacks (the rest come from the P&L and follow the buyer's choices) */
    manual?: { label: string; amount: number }[] };
  terms: { title: string; text: string; figure: string | null }[];
  excludedEquipment: { name: string; division: string | null }[];
}
export interface PublicSection { key: string; title: string; subtitle: string | null; body: string | null; bullets: string[]; table_data: Record<string, unknown>[] | null; visibility: "public" | "buyers" }
export interface PublicSale {
  listing: { id: string; organisation_id: string; unit_id: string | null; slug: string; title: string; details: Record<string, unknown>; photos: string[]; report_images: { url: string; role?: string; name?: string; caption?: string | null; primary?: boolean }[]; nda_required: boolean; nda_text: string | null; is_public: boolean };
  org: { name: string; contact_email: string | null };
  tour: TourSpace[];
  sections: PublicSection[];
  locked: { key: string; title: string; subtitle: string | null }[];
  equipment: { division: string; items: number; secondhand: number; replacement: number }[];
  buyer: PublicBuyer | null;
  unlocked: boolean;
  /** signed buyers only: Square sales (ex GST) for the last 12 full months */
  history: { month: string; sales: number; orders: number }[] | null;
  dash: PublicDash | null;
  /** top of the page: the 360° walkthrough or a photo slideshow */
  display: GalleryDisplay;
  /** "asset" = an item for sale on its own (e.g. a food trailer): no sales figures */
  kind: "business" | "division" | "asset" | null;
  /** documents with short-lived links: public ones for everyone, the rest once unlocked */
  documents: { name: string; url: string }[];
  lockedDocuments: number;
}

export const DEFAULT_NDA = "I agree to keep everything I see about this business confidential: its finances, staff, suppliers, customers, lease and the fact that it is for sale. I'll use it only to decide whether to buy the business, won't share it except with my own advisers (who will keep it confidential too), won't approach its staff, suppliers or customers without the owner's written permission, and will return or delete it if asked.";

const TOKEN = /^[A-Za-z0-9_-]{20,80}$/;

/** @param preview the seller, signed in: sees the whole page as a signed buyer would, even while it's private */
export async function loadSale(slug: string, token: string | null, preview = false): Promise<PublicSale | null> {
  if (!/^[a-z0-9-]{2,80}$/i.test(slug)) return null;
  const db = createServiceClient();
  const { data: l } = await db.from("sale_listings").select("id, organisation_id, unit_id, slug, title, details, photos, report_images, tour, tour_settings, nda_required, nda_text, is_public").ilike("slug", slug).maybeSingle();
  if (!l) return null;
  let buyer: PublicBuyer | null = null;
  if (token && TOKEN.test(token)) {
    const { data: b } = await db.from("sale_buyers").select("id, name, status, nda_signed_at").eq("listing_id", l.id).eq("token", token).maybeSingle();
    // a request isn't access: only links the seller has given (and not turned off) count
    if (b && b.status !== "revoked" && b.status !== "requested") buyer = b as PublicBuyer;
  }
  if (!l.is_public && !buyer && !preview) return null;
  // a buyer link opens the buyer-only part once the NDA is signed (or straight away when no NDA is required)
  const unlocked = preview || (!!buyer && (buyer.status === "approved" || buyer.status === "nda_signed" || !l.nda_required));
  const [{ data: org }, { data: secs }, { data: eq }] = await Promise.all([
    db.from("organisations").select("name, contact_email").eq("id", l.organisation_id).single(),
    db.from("sale_report_sections").select("key, title, subtitle, body, bullets, table_data, visibility, position").eq("listing_id", l.id).neq("visibility", "hidden").order("position"),
    db.from("sale_equipment").select("division, secondhand_value, replacement_cost").eq("listing_id", l.id).eq("included", true),
  ]);
  const all = ((secs ?? []) as (PublicSection & { position: number })[]).map((s) => ({ ...s, bullets: Array.isArray(s.bullets) ? s.bullets.map(String) : [], table_data: Array.isArray(s.table_data) ? s.table_data : null }));
  const has = (s: PublicSection) => !!(s.body?.trim() || s.bullets.length || s.table_data?.length);
  const sections = all.filter((s) => has(s) && (s.visibility === "public" || unlocked));
  const locked = unlocked ? [] : all.filter((s) => s.visibility === "buyers").map((s) => ({ key: s.key, title: s.title, subtitle: s.subtitle }));
  const div = new Map<string, { division: string; items: number; secondhand: number; replacement: number }>();
  for (const e of (eq ?? []) as { division: string | null; secondhand_value: number; replacement_cost: number }[]) {
    const k = e.division || "General";
    const d = div.get(k) ?? { division: k, items: 0, secondhand: 0, replacement: 0 };
    d.items += 1; d.secondhand += Number(e.secondhand_value); d.replacement += Number(e.replacement_cost);
    div.set(k, d);
  }
  const tour = ((l.tour ?? []) as TourSpace[]).filter((s) => s.enabled !== false && s.panoramaUrl)
    .map((s) => ({ ...s, pins: (s.pins ?? []).filter((p) => !(p as { requiresNDA?: boolean }).requiresNDA || unlocked) }));
  const { data: unitRow } = l.unit_id ? await db.from("sale_units").select("kind").eq("id", l.unit_id).maybeSingle() : { data: null };
  const kind = (unitRow?.kind as PublicSale["kind"]) ?? null;
  const rawDocs = (Array.isArray((l.details as Record<string, unknown> | null)?.documents) ? (l.details as { documents: { name?: string; path?: string; visibility?: string }[] }).documents : [])
    .filter((x) => x && typeof x.path === "string" && x.path.startsWith(`${l.organisation_id}/`));
  const showDocs = rawDocs.filter((x) => x.visibility === "public" || unlocked);
  const documents = (await Promise.all(showDocs.map(async (x) => {
    const { data } = await db.storage.from("sale-docs").createSignedUrl(x.path as string, 3600);
    return data?.signedUrl ? { name: String(x.name || "Document"), url: data.signedUrl } : null;
  }))).filter((x): x is { name: string; url: string } => !!x);
  const chosen = galleryDisplay((l.tour_settings as { display?: string } | null)?.display);
  // no rooms to walk through: the photos go at the top, as a slideshow
  const display: GalleryDisplay = chosen === "tour" && !tour.length ? "slideshow" : chosen;
  const sold = kind !== "asset" && !!l.unit_id;
  return {
    display, kind, documents, lockedDocuments: rawDocs.length - showDocs.length,
    listing: { ...(l as unknown as PublicSale["listing"]), photos: (l.photos as string[]) ?? [], report_images: (l.report_images as PublicSale["listing"]["report_images"]) ?? [] },
    org: { name: (org?.name as string) ?? "", contact_email: (org?.contact_email as string | null) ?? null },
    tour, sections, locked, equipment: [...div.values()].sort((a, b) => b.secondhand - a.secondhand), buyer, unlocked,
    history: unlocked && sold ? await salesHistory(db, l.organisation_id as string, l.unit_id as string) : null,
    dash: sold ? await buildDash(db, l as { id: string; organisation_id: string; unit_id: string; details: unknown }, unlocked).catch((e) => { console.error("[for-sale] numbers", e); return null; }) : null,
  };
}

function payrollYear(rows: PayrollRow[], s: StaffLine, today: string): number {
  const ms = fullMonths(today, 12);
  const to = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1, 0)).toISOString().slice(0, 10);
  let t = 0;
  for (const r of rows) if (r.employee_id === s.xero_employee_id && r.period_end >= ms[0] && r.period_end <= to) t += Number(r.wages) + Number(r.super);
  return t * (Number(s.share_pct ?? 100) / 100);
}

const fmtMoney = (n: number) => `$${Math.round(n).toLocaleString("en-AU")}`;

async function buildDash(db: ReturnType<typeof createServiceClient>, l: { id: string; organisation_id: string; unit_id: string; details: unknown }, unlocked: boolean): Promise<PublicDash | null> {
  const page = readPage(l.details);
  const { data: u } = await db.from("sale_units").select("square_location_ids, exclude_categories, super_pct, square_areas").eq("id", l.unit_id).maybeSingle()
    .then((r) => (r.error ? db.from("sale_units").select("square_location_ids, exclude_categories, super_pct").eq("id", l.unit_id).maybeSingle() : r));
  if (!u) return null;
  const locs = (u.square_location_ids as string[]) ?? [], exclude = (u.exclude_categories as string[]) ?? [];
  const today = sydneyToday();
  const { days, items } = await loadStatRows(db, l.organisation_id, locs, exclude, page.years, today);
  // coffee figures only once the seller has confirmed which categories are coffee (never from the suggestion)
  const coffeeCats = page.coffee_categories ?? [];
  const st = saleStats({ today, years: page.years, days, items, coffeeCategories: coffeeCats });
  const allowed = new Set<FigureKey>(unlocked ? (Object.keys(FIGURES) as FigureKey[]) : page.public_figures);
  const fig = (y: YearStats): PublicYear["figures"] => {
    const f: PublicYear["figures"] = {};
    const put = (k: FigureKey, v: number | string | null) => { if (allowed.has(k) && v !== null && v !== "") f[k] = v; };
    put("coffees", y.coffees || null); put("coffee_sales", y.coffeeSales || null); put("sales", y.sales || null); put("orders", y.orders || null);
    put("avg_sale", y.avgSale); put("per_day", y.perDay); put("best_day", y.bestDay?.label ?? null); put("coffees_per_day", y.coffeesPerDay || null);
    return f;
  };
  // buyers who've signed: charts and a P&L per year (wages from the standard crew — roles only, never names)
  let staff: StaffLine[] = [], expenses: ExpenseLine[] = [], spend: { contact_id: string; month: string; amount: number }[] = [], payroll: PayrollRow[] = [];
  let income: IncomeLine[] = [], incomeRows: IncomeRow[] = [];
  const sqa = (u as unknown as { square_areas?: unknown }).square_areas;
  const squareArea = (sqa && typeof sqa === "object" ? sqa : {}) as Record<string, string>;
  if (unlocked) {
    const from = fullMonths(today, page.years * 12)[0];
    const [s, e] = await Promise.all([
      db.from("sale_staff").select("role, headcount, pay_type, annual, hourly, hours_per_shift, shifts_per_week, weeks_per_year, super_pct, source, xero_employee_id, share_pct, addback, area").eq("unit_id", l.unit_id)
        .then((r) => (r.error ? db.from("sale_staff").select("role, headcount, pay_type, annual, hourly, hours_per_shift, shifts_per_week, weeks_per_year, super_pct").eq("unit_id", l.unit_id) : r)),
      db.from("sale_expenses").select("kind, source, xero_contact_id, name, share_pct, annual, label, addback, area").eq("unit_id", l.unit_id)
        .then((r) => (r.error ? db.from("sale_expenses").select("kind, source, xero_contact_id, name, share_pct, annual").eq("unit_id", l.unit_id) : r)),
    ]);
    staff = ((s.data ?? []) as Record<string, unknown>[]).map((x) => ({ role: String(x.role), headcount: Number(x.headcount), pay_type: x.pay_type as "annual" | "hourly", annual: x.annual == null ? null : Number(x.annual), hourly: x.hourly == null ? null : Number(x.hourly), hours_per_shift: x.hours_per_shift == null ? null : Number(x.hours_per_shift), shifts_per_week: x.shifts_per_week == null ? null : Number(x.shifts_per_week), weeks_per_year: x.weeks_per_year == null ? null : Number(x.weeks_per_year), super_pct: x.super_pct == null ? null : Number(x.super_pct), source: x.source === "xero" ? "xero" as const : "manual" as const, xero_employee_id: (x.xero_employee_id as string | null) ?? null, share_pct: Number(x.share_pct ?? 100), addback: x.addback === true, area: (x.area as string | null) ?? null }));
    const ids = staff.filter((x) => x.source === "xero" && x.xero_employee_id).map((x) => x.xero_employee_id!);
    if (ids.length) {
      payroll = (await all<PayrollRow>((a, b) => db.from("sale_payroll").select("employee_id, period_start, period_end, wages, super").eq("organisation_id", l.organisation_id).in("employee_id", ids).gte("period_end", from).order("period_end").order("employee_id").range(a, b)).catch(() => [])).map((r) => ({ ...r, wages: Number(r.wages), super: Number(r.super) }));
    }
    expenses = ((e.data ?? []) as Record<string, unknown>[]).map((x) => ({ kind: expenseKind(x.kind), source: x.source as "xero" | "manual", xero_contact_id: (x.xero_contact_id as string | null) ?? null, name: String(x.name), share_pct: Number(x.share_pct), annual: x.annual == null ? null : Number(x.annual), label: (x.label as string | null) ?? null, addback: x.addback === true, area: (x.area as string | null) ?? null }));
    const used = [...new Set(expenses.filter((x) => x.source === "xero" && x.xero_contact_id).map((x) => x.xero_contact_id!))];
    spend = used.length ? (await all<{ contact_id: string; month: string; amount: number }>((a, b) => db.from("sale_xero_spend").select("contact_id, month, amount").eq("organisation_id", l.organisation_id).in("contact_id", used).gte("month", from).order("contact_id").order("month").range(a, b))).map((x) => ({ ...x, amount: Number(x.amount) })) : [];
  }
  // Xero income (accounts, customers, keywords): part of the sales figure for everyone
  {
    const from = fullMonths(today, page.years * 12)[0];
    const { data: inc } = await db.from("sale_income").select("kind, ref, name, share_pct, area, exclude_refs").eq("unit_id", l.unit_id).order("position");
    income = ((inc ?? []) as Record<string, unknown>[]).map((x) => ({ kind: x.kind === "account" ? "account" as const : x.kind === "keyword" ? "keyword" as const : "contact" as const, ref: String(x.ref), name: String(x.name), share_pct: Number(x.share_pct), area: (x.area as string | null) ?? null,
      exclude: Array.isArray(x.exclude_refs) ? (x.exclude_refs as string[]) : [] }));
    for (const kind of ["account", "contact", "split"] as const) {
      // split: the customers left out of an account line (e.g. Square deposits)
      const refs = kind === "split" ? income.filter((x) => x.kind === "account").flatMap((x) => (x.exclude ?? []).map((c) => `${x.ref}|${c}`)) : income.filter((x) => x.kind === kind).map((x) => x.ref);
      if (refs.length) incomeRows.push(...(await all<IncomeRow>((a, b) => db.from("sale_xero_income").select("kind, ref, month, amount").eq("organisation_id", l.organisation_id).eq("kind", kind).in("ref", refs).gte("month", from).order("ref").order("month").range(a, b))).map((x) => ({ ...x, amount: Number(x.amount) })));
    }
    // income by keyword: the Xero income lines that mention it (not already in an income account on this unit)
    const keywords = income.filter((x) => x.kind === "keyword").map((x) => cleanKeyword(x.ref)).filter((k) => k.length >= 3);
    if (keywords.length) {
      const kwLines = (await all<Record<string, unknown>>((a, b) => db.from("sale_xero_income_lines").select("doc_id, month, account_code, description, reference, amount").eq("organisation_id", l.organisation_id).gte("month", from)
        .order("id").range(a, b)).catch(() => []))
        .map((x) => ({ doc_id: (x.doc_id as string | null) ?? null, month: String(x.month), account_code: String(x.account_code), description: (x.description as string | null) ?? null, reference: (x.reference as string | null) ?? null, amount: Number(x.amount) }));
      incomeRows.push(...keywordIncome(income, kwLines).rows);
    }
  }
  const superPct = Number(u.super_pct) || 0;
  const firstSquareSale = days.filter((d) => d.category === "" && Number(d.orders) > 0).reduce<string | null>((a, d) => (!a || d.day < a ? d.day : a), null);
  const years: PublicYear[] = st.years.map((y) => {
    const ms: string[] = []; for (let m = y.from; m <= y.to; m = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 1)).toISOString().slice(0, 10)) ms.push(m);
    // the first Square sale (even long before this year), so a year with Square sales isn't cut to the first Xero income
    const from = countStart(y.from, firstSquareSale, income, incomeRows);
    // staff and costs are only loaded for signed buyers; the sales (Square + Xero income) are worked out for everyone
    const p = unitPnl({ months: ms, today, from, to: y.to, daily: days.map((d) => ({ location_id: (d as { location_id?: string }).location_id ?? "", day: d.day, category: d.category, sales: Number(d.sales), orders: Number(d.orders) })), exclude: [], staff, superPct, expenses, spend, payroll, income, incomeRows, squareArea });
    const figures = fig(y);
    const xero = p.totals.xero;
    if (figures.sales !== undefined || (allowed.has("sales") && xero)) figures.sales = Math.round(p.totals.sales);
    const out: PublicYear = { label: y.label, from: y.from, to: y.to, complete: y.complete, figures,
      // the sales split: Square, and each Xero income line (only when the total is shown)
      breakdown: allowed.has("sales") && Math.abs(xero) >= 1 ? { square: Math.round(p.totals.sales - xero), lines: p.incomeLines.map((x, i) => ({ name: income[i]?.kind === "keyword" ? `Invoices mentioning “${x.name}”` : x.name, total: Math.round(x.total) })).filter((x) => Math.abs(x.total) >= 1) } : undefined };
    if (unlocked) {
      const xm = new Map(p.months.map((m) => [m.month, m.xero]));
      out.charts = { categories: y.categories.slice(0, 10), bestSellers: y.bestSellers, weekdays: y.weekdays,
        months: st.months.filter((m) => m.month >= y.from && m.month <= y.to).map((m) => ({ ...m, xero: Math.round(xm.get(m.month) ?? 0) })) };
      // months with Xero income but no Square sales yet
      for (const m of p.months) if (m.xero && !out.charts.months.some((x) => x.month === m.month)) out.charts.months.push({ month: m.month, sales: 0, coffees: 0, xero: Math.round(m.xero) });
      out.charts.months.sort((a, b) => (a.month < b.month ? -1 : 1));
      out.pnl = { sales: p.totals.sales, cogs: p.totals.cogs, wages: p.totals.wages, overheads: p.totals.overheads, profit: p.totals.profit, margin: p.totals.margin,
        wagesBy: p.wagesBy, addbacks: p.addbackLines, adjusted: p.totals.adjusted, byArea: p.byArea };
    }
    return Object.assign(out, { _total: p.totals.sales });
  }).filter((y, i) => i === 0 || Math.abs((y as PublicYear & { _total: number })._total) >= 1)   // a year with no sales from Square or Xero isn't shown
    .map(({ _total, ...y }) => { void _total; return y as PublicYear; });
  const { data: eq } = await db.from("sale_equipment").select("name, division, included, secondhand_value").eq("listing_id", l.id);
  const eqValue = ((eq ?? []) as { included: boolean; secondhand_value: number }[]).filter((x) => x.included).reduce((t, x) => t + Number(x.secondhand_value), 0);
  const showVal = page.valuation.show === "public" || (page.valuation.show === "buyers" && unlocked);
  const p0 = years[0]?.pnl;
  let valuation: PublicDash["valuation"];
  if (showVal && (p0 || page.valuation.show === "public")) {
    // public valuation needs the profit even when the P&L isn't shown
    const profit = p0?.profit ?? 0;
    // the seller's typed-in addbacks, plus the crew and expenses marked as addbacks (last 12 months)
    const addbacks = [...page.valuation.addbacks, ...(p0?.addbacks ?? []).map((a) => ({ label: a.label, amount: Math.round(a.amount) }))];
    const add = addbacks.reduce((t, a) => t + a.amount, 0);
    valuation = { manual: page.valuation.addbacks, profit, addbacks, adjusted: profit + add, multiple: page.valuation.multiple, equipment: eqValue, value: Math.max(0, profit + add) * page.valuation.multiple + eqValue };
    if (!p0) valuation = undefined; // without signed-buyer figures there's no honest profit to show
  }
  return {
    headline: page.headline, years, figureLabels: FIGURES,
    // roles only — never names; real people's pay is their last 12 months from Xero Payroll
    crew: unlocked ? [...staff.reduce((m, s) => {
      const role = (s.role || "Team member").trim(), k = role.toLowerCase();
      const c = m.get(k) ?? { role, headcount: 0, yearly: 0, addback: false };
      c.addback = c.addback || !!s.addback;
      c.headcount += s.source === "xero" ? Number(s.share_pct ?? 100) / 100 : s.headcount;
      c.yearly += s.source === "xero" ? payrollYear(payroll, s, today) : yearlyCost(s, superPct);
      m.set(k, c);
      return m;
    }, new Map<string, { role: string; headcount: number; yearly: number; addback: boolean }>()).values()].map((c) => ({ ...c, headcount: Math.round(c.headcount * 10) / 10, yearly: Math.round(c.yearly) })) : undefined,
    valuation,
    terms: page.terms.map((t) => {
      const c = t.categories.length ? categoryTotal(items, t.categories, today) : null;
      return { title: t.title, text: t.text, figure: c && (c.sales > 0 || c.qty > 0) ? `${fmtMoney(c.sales)} of ${t.categories.join(", ")} sales (${c.qty.toLocaleString("en-AU")} items) in the last 12 months` : null };
    }),
    excludedEquipment: ((eq ?? []) as { name: string; division: string | null; included: boolean }[]).filter((x) => !x.included).map((x) => ({ name: x.name, division: x.division })),
  };
}

async function salesHistory(db: ReturnType<typeof createServiceClient>, orgId: string, unitId: string) {
  const { data: u } = await db.from("sale_units").select("square_location_ids, exclude_categories").eq("id", unitId).maybeSingle();
  const locs = (u?.square_location_ids as string[] | null) ?? [];
  if (!locs.length) return null;
  // the last 12 full calendar months (Sydney time)
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  let [y, m] = today.slice(0, 7).split("-").map(Number);
  const months: string[] = [];
  for (let i = 0; i < 12; i++) { m -= 1; if (m === 0) { m = 12; y -= 1; } months.unshift(`${y}-${String(m).padStart(2, "0")}-01`); }
  const end = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1, 0)).toISOString().slice(0, 10);
  const rows: { day: string; category: string; sales: number; orders: number }[] = [];
  for (let i = 0; i < 40; i++) {
    const { data, error } = await db.rpc("sale_unit_data", { p_org: orgId, p_locs: locs, p_from: months[0], p_to: end, p_exclude: (u?.exclude_categories as string[]) ?? [] }).range(i * 1000, i * 1000 + 999);
    if (error) return null;
    rows.push(...((data ?? []) as typeof rows));
    if (!data || data.length < 1000) break;
  }
  const by = new Map(months.map((mo) => [mo, { month: mo, sales: 0, orders: 0 }]));
  for (const r of rows) {
    if (r.category !== "") continue;
    const k = `${r.day.slice(0, 7)}-01`, v = by.get(k);
    if (v) { v.sales += Number(r.sales); v.orders += Number(r.orders); }
  }
  const out = [...by.values()].map((v) => ({ ...v, sales: Math.round(v.sales) }));
  return out.some((v) => v.sales > 0) ? out : null;
}

/** A buyer opened their link: count the view. */
export async function noteBuyerView(buyerId: string) {
  const db = createServiceClient();
  const { data } = await db.from("sale_buyers").select("views, first_seen_at").eq("id", buyerId).single();
  const now = new Date().toISOString();
  await db.from("sale_buyers").update({ views: (Number(data?.views) || 0) + 1, last_seen_at: now, first_seen_at: data?.first_seen_at ?? now }).eq("id", buyerId);
}
