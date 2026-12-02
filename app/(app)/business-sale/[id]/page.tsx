import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye } from "lucide-react";
import { requireOrg } from "@/lib/context";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ClientTabs } from "@/components/ui/client-tabs";
import { cn } from "@/lib/cn";
import { cleanKeyword, countStart, expenseKind, keywordIncome, monthList, unitPnl, type XeroIncomeLine, type IncomeLine, type IncomeRow, type DailyRow, type ExpenseLine, type SpendRow, type StaffLine } from "@/lib/sales/pnl";
import { BarList, MonthlyChart } from "@/components/sales/charts";
import { aud } from "@/lib/sales/format";
import { CrewEditor, ExpenseEditor, IncomeEditor, UnitSetup, type IncomeSource, type SupplierOption } from "@/components/sales/ui";
import type { ExpenseInput, IncomeInput, StaffInput } from "../actions";
import { CopyFrom, EquipmentPanel, ListingDetails, StartListing, TourPanel, type CopySource, type EquipmentRow } from "@/components/sales/listing";
import type { TourSpace } from "@/components/sales/tour";
import { BuyersPanel, ReportEditor, type BuyerRow, type SectionRow } from "@/components/sales/report";
import { DEFAULT_NDA } from "@/lib/sales/public";
import { readPage } from "@/lib/sales/page-settings";
import { suggestCoffeeCategories } from "@/lib/sales/stats";
import { unitStats } from "@/lib/sales/stats-server";
import { SalesPageEditor } from "@/components/sales/page-editor";
import { BasicsEditor, DocumentsEditor, GalleryEditor } from "@/components/sales/asset";
import type { GalleryPhoto, SaleDocument } from "../actions";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // bringing in Square, payroll and Xero spend + income can take a while
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PERIODS = [3, 6, 12, 24, 36];

/** All rows of a query, 1000 at a time. */
async function all<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < 100; i++) {
    const { data, error } = await page(i * 1000, i * 1000 + 999);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

function addMonths(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
  const dim = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d.getUTCDate(), dim));
  return target.toISOString().slice(0, 10);
}
const fmtDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export default async function SaleUnitPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ m?: string; tab?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  if (!UUID.test(id)) notFound();
  const { supabase, org } = await requireOrg();
  const { data: unit } = await supabase.from("sale_units").select("id, name, kind, parent_id, square_location_ids, exclude_categories, super_pct, months, notes, areas, square_areas").eq("id", id).eq("organisation_id", org.id).maybeSingle();
  if (!unit) notFound();

  const n = PERIODS.includes(Number(sp.m)) ? Number(sp.m) : Number(unit.months) || 12;
  const tz = (org as { timezone?: string | null }).timezone || "Australia/Sydney";
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  // e.g. 19 Nov last year → 18 Nov today for 12 months
  const from = new Date(Date.parse(`${addMonths(today, -n)}T12:00:00Z`) + 86400_000).toISOString().slice(0, 10);
  const months = monthList(today, n + (from.endsWith("-01") ? 0 : 1));
  const locIds = (unit.square_location_ids as string[]) ?? [];
  const exclude = (unit.exclude_categories as string[]) ?? [];
  const areas = Array.isArray(unit.areas) ? (unit.areas as string[]) : [];
  const squareArea = (unit.square_areas && typeof unit.square_areas === "object" ? unit.square_areas : {}) as Record<string, string>;

  const [{ data: staffRows }, { data: expRows }, { data: locRows }] = await Promise.all([
    supabase.from("sale_staff").select("role, headcount, pay_type, annual, hourly, hours_per_shift, shifts_per_week, weeks_per_year, super_pct, notes, source, xero_employee_id, share_pct, addback, area").eq("unit_id", id).eq("organisation_id", org.id).order("position")
      .then((r) => (r.error ? supabase.from("sale_staff").select("role, headcount, pay_type, annual, hourly, hours_per_shift, shifts_per_week, weeks_per_year, super_pct, notes").eq("unit_id", id).eq("organisation_id", org.id).order("position") : r)),
    supabase.from("sale_expenses").select("kind, source, xero_contact_id, name, share_pct, annual, notes, label, addback, area").eq("unit_id", id).eq("organisation_id", org.id).order("position")
      .then((r) => (r.error ? supabase.from("sale_expenses").select("kind, source, xero_contact_id, name, share_pct, annual, notes").eq("unit_id", id).eq("organisation_id", org.id).order("position") : r)),
    supabase.from("sale_square_locations").select("location_id, name").eq("organisation_id", org.id).order("name"),
  ]);
  // the listing (and its 360° walkthrough and equipment) — needs database update 0111
  const { data: listing } = await supabase.from("sale_listings").select("id, title, source, details, photos, tour, report_images, tour_settings").eq("unit_id", id).eq("organisation_id", org.id).order("created_at").limit(1).maybeSingle();
  const { data: equipRows } = listing
    ? await supabase.from("sale_equipment").select("id, name, category, division, brand, condition, secondhand_value, replacement_cost, included").eq("listing_id", listing.id).order("position")
    : { data: [] };
  // report, page settings and buyers — need database update 0112 (until then these tabs say so)
  const [secRes, buyRes, pageRes] = listing ? await Promise.all([
    supabase.from("sale_report_sections").select("id, key, title, subtitle, body, bullets, table_data, visibility, source").eq("listing_id", listing.id).order("position"),
    supabase.from("sale_buyers").select("id, name, email, phone, company, token, status, nda_signed_at, nda_signed_name, last_seen_at, views, created_at, message").eq("listing_id", listing.id).order("created_at")
      .then((r) => (r.error && /message/.test(r.error.message) ? supabase.from("sale_buyers").select("id, name, email, phone, company, token, status, nda_signed_at, nda_signed_name, last_seen_at, views, created_at").eq("listing_id", listing.id).order("created_at") : r)),
    supabase.from("sale_listings").select("slug, is_public, nda_required, nda_text").eq("id", listing.id).single(),
  ]) : [null, null, null];
  const needs0112 = !!(secRes?.error || buyRes?.error || pageRes?.error);
  // other listings to copy rooms / equipment / report from (e.g. a division built from the whole business)
  let sources: CopySource[] = [];
  if (listing) {
    const { data: others } = await supabase.from("sale_listings").select("id, title, tour").eq("organisation_id", org.id).neq("id", listing.id);
    const ids = (others ?? []).map((o) => o.id as string);
    const [{ data: oEq }, { data: oSec }] = ids.length ? await Promise.all([
      supabase.from("sale_equipment").select("listing_id, division").in("listing_id", ids),
      supabase.from("sale_report_sections").select("listing_id").in("listing_id", ids),
    ]) : [{ data: [] }, { data: [] }];
    sources = (others ?? []).map((o) => {
      const div = new Map<string, number>();
      for (const e of (oEq ?? []) as { listing_id: string; division: string | null }[]) if (e.listing_id === o.id) div.set(e.division ?? "General", (div.get(e.division ?? "General") ?? 0) + 1);
      return { id: o.id as string, title: o.title as string, rooms: ((o.tour ?? []) as TourSpace[]).map((r) => ({ id: r.id, name: r.name, panoramaUrl: r.panoramaUrl })), divisions: [...div.entries()].map(([name, items]) => ({ name, items })), sections: ((oSec ?? []) as { listing_id: string }[]).filter((x) => x.listing_id === o.id).length };
    }).filter((x) => x.rooms.length || x.divisions.length || x.sections);
  }
  // gallery, documents and the listing basics — every listing; an asset (e.g. the food trailer) has only these
  const lDetails = (listing?.details ?? {}) as Record<string, unknown>;
  const gallery: GalleryPhoto[] = ((Array.isArray(listing?.report_images) ? listing.report_images : []) as { url: string; caption?: string | null }[]).filter((x) => x && typeof x.url === "string").map((x) => ({ url: x.url, caption: x.caption ?? null }));
  const displayMode: "tour" | "slideshow" = (listing?.tour_settings as { display?: string } | null)?.display === "slideshow" ? "slideshow" : "tour";
  const documents: SaleDocument[] = Array.isArray(lDetails.documents) ? (lDetails.documents as SaleDocument[]) : [];
  const galleryTab = listing ? { key: "gallery", label: "Photos", count: gallery.length, content: <div className="px-4 sm:px-0"><GalleryEditor orgId={org.id} listingId={listing.id as string} initial={gallery} display={displayMode} hasTour={((listing.tour as TourSpace[]) ?? []).length > 0} /></div> } : null;
  const docsTab = listing ? { key: "documents", label: "Documents", count: documents.length, content: <div className="px-4 sm:px-0"><DocumentsEditor orgId={org.id} listingId={listing.id as string} initial={documents} /></div> } : null;
  const basics = listing ? <BasicsEditor listingId={listing.id as string} details={lDetails} asset={unit.kind === "asset"} /> : null;
  const buyersTab = listing ? { key: "buyers", label: "Buyers", count: (buyRes?.data ?? []).length, content: <div className="px-4 sm:px-0">{needs0112 ? <p className="text-[0.8125rem] text-ink-muted">Run the database update 0112_sale_report_buyers.sql in Supabase to give buyers access.</p> : <BuyersPanel listing={{ id: listing.id as string, title: listing.title as string, slug: (pageRes?.data?.slug as string | null) ?? null, is_public: !!pageRes?.data?.is_public, nda_required: pageRes?.data?.nda_required !== false, nda_text: (pageRes?.data?.nda_text as string | null) ?? null, defaultNda: DEFAULT_NDA }} buyers={(buyRes?.data ?? []) as BuyerRow[]} />}</div> } : null;

  if (unit.kind === "asset") {
    return (
      <div className="mx-auto max-w-5xl">
        <Link href="/business-sale" className="mb-3 inline-flex items-center gap-1.5 text-[0.8125rem] text-ink-muted hover:text-ink"><ArrowLeft className="h-4 w-4" />Business Sales</Link>
        <PageHeader title={unit.name as string} subtitle="An item for sale on its own"
          actions={pageRes?.data?.slug ? <a href={`/for-sale/${pageRes.data.slug as string}`} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-xl px-3.5 text-[0.875rem] font-medium text-ink ring-1 ring-inset ring-line hover:bg-canvas"><Eye className="h-4 w-4" />See what buyers see</a> : undefined} />
        <ClientTabs wrap className="-mx-4 sm:mx-0 [&>div:first-child]:sm:px-0" initial={sp.tab} tabs={listing ? [
          { key: "listing", label: "Details", content: <div className="px-4 sm:px-0">{basics}</div> },
          galleryTab!,
          docsTab!,
          { key: "equipment", label: "Value", count: (equipRows ?? []).length, content: <div className="space-y-3 px-4 sm:px-0"><p className="text-[0.8125rem] text-ink-muted">Its second-hand value and cost to buy new, shown to buyers as the plant and equipment table.</p><EquipmentPanel listingId={listing.id as string} items={(equipRows ?? []).map((e) => ({ ...e, secondhand_value: Number(e.secondhand_value), replacement_cost: Number(e.replacement_cost) })) as EquipmentRow[]} /></div> },
          { key: "tour", label: "360° tour", count: (listing.tour as TourSpace[]).length, content: <div className="space-y-4 px-4 sm:px-0"><CopyFrom listingId={listing.id as string} sources={sources} /><TourPanel orgId={org.id} listingId={listing.id as string} spaces={listing.tour as TourSpace[]} /></div> },
          buyersTab!,
        ] : [{ key: "page", label: "Buyer page", content: <div className="px-4 sm:px-0"><StartListing unitId={id} /></div> }]} />
      </div>
    );
  }

  const catLocs = locIds.length ? locIds : (locRows ?? []).map((l) => l.location_id as string);
  const [daily, { data: items }, { data: cats }, spendAll] = await Promise.all([
    locIds.length
      ? all<DailyRow>((a, b) => supabase.rpc("sale_unit_data", { p_org: org.id, p_locs: locIds, p_from: months[0], p_to: today, p_exclude: exclude }).range(a, b))
      : Promise.resolve([] as DailyRow[]),
    locIds.length
      ? supabase.rpc("sale_unit_items", { p_org: org.id, p_locs: locIds, p_from: from, p_to: today, p_exclude: exclude, p_limit: 15 })
      : Promise.resolve({ data: [] as { item: string; category: string; qty: number; sales: number }[] }),
    catLocs.length ? supabase.rpc("sale_unit_categories", { p_org: org.id, p_locs: catLocs }) : Promise.resolve({ data: [] as { category: string; sales: number }[] }),
    all<{ contact_id: string; contact_name: string; month: string; amount: number }>((a, b) =>
      supabase.from("sale_xero_spend").select("contact_id, contact_name, month, amount").eq("organisation_id", org.id).gte("month", months[0]).order("contact_id").order("month").range(a, b)),
  ]);

  const staff: StaffLine[] = (staffRows ?? []).map((s) => ({ role: s.role as string, headcount: Number(s.headcount), pay_type: s.pay_type as "annual" | "hourly", annual: s.annual == null ? null : Number(s.annual), hourly: s.hourly == null ? null : Number(s.hourly), hours_per_shift: s.hours_per_shift == null ? null : Number(s.hours_per_shift), shifts_per_week: s.shifts_per_week == null ? null : Number(s.shifts_per_week), weeks_per_year: s.weeks_per_year == null ? null : Number(s.weeks_per_year), super_pct: s.super_pct == null ? null : Number(s.super_pct), source: (s as { source?: string }).source === "xero" ? "xero" : "manual", xero_employee_id: (s as { xero_employee_id?: string | null }).xero_employee_id ?? null, share_pct: Number((s as { share_pct?: number }).share_pct ?? 100), addback: (s as { addback?: boolean }).addback === true, area: (s as { area?: string | null }).area ?? null }));
  // Xero Payroll pay runs (database update 0113): for crew chosen from payroll, and the people to pick from
  const payRes = await all<{ employee_id: string; employee_name: string; period_start: string | null; period_end: string; wages: number; super: number }>((a, b) =>
    supabase.from("sale_payroll").select("employee_id, employee_name, period_start, period_end, wages, super").eq("organisation_id", org.id).gte("period_end", addMonths(today, -38)).order("period_end").order("employee_id").range(a, b)).catch(() => null);
  const payrollReady = payRes !== null;
  const payroll = (payRes ?? []).map((r) => ({ ...r, wages: Number(r.wages), super: Number(r.super) }));
  const yearAgo = addMonths(today, -12);
  const peopleMap = new Map<string, { id: string; name: string; last12: number; lastPaid: string | null }>();
  for (const r of payroll) {
    const p = peopleMap.get(r.employee_id) ?? { id: r.employee_id, name: r.employee_name, last12: 0, lastPaid: null };
    if (r.period_end > yearAgo) p.last12 += r.wages + r.super;
    if (!p.lastPaid || r.period_end > p.lastPaid) { p.lastPaid = r.period_end; p.name = r.employee_name; }
    peopleMap.set(r.employee_id, p);
  }
  const people = [...peopleMap.values()].map((p) => ({ ...p, last12: Math.round(p.last12) })).sort((a, b) => (b.lastPaid ?? "").localeCompare(a.lastPaid ?? "") || a.name.localeCompare(b.name));
  const expenses: ExpenseLine[] = ((expRows ?? []) as Record<string, unknown>[]).map((e) => ({ kind: expenseKind(e.kind), source: e.source as "xero" | "manual", xero_contact_id: (e.xero_contact_id as string | null) ?? null, name: e.name as string, share_pct: Number(e.share_pct), annual: e.annual == null ? null : Number(e.annual), label: (e.label as string | null) ?? null, addback: e.addback === true, area: (e.area as string | null) ?? null }));
  const spend: SpendRow[] = spendAll.map((s) => ({ contact_id: s.contact_id, month: s.month, amount: Number(s.amount) }));
  // Xero income lines (database update 0139) and every income account / customer's monthly amounts
  const [{ data: incRows }, incAll] = await Promise.all([
    supabase.from("sale_income").select("kind, ref, name, share_pct, area, exclude_refs").eq("unit_id", id).eq("organisation_id", org.id).order("position"),
    all<{ kind: "account" | "contact" | "split"; ref: string; name: string; month: string; amount: number }>((a, b) =>
      supabase.from("sale_xero_income").select("kind, ref, name, month, amount").eq("organisation_id", org.id).order("kind").order("ref").order("month").range(a, b)).catch(() => []),
  ]);
  const income: IncomeLine[] = ((incRows ?? []) as Record<string, unknown>[]).map((x) => ({ kind: x.kind === "account" ? "account" : x.kind === "keyword" ? "keyword" : "contact", ref: String(x.ref), name: String(x.name), share_pct: Number(x.share_pct), area: (x.area as string | null) ?? null,
    exclude: Array.isArray(x.exclude_refs) ? (x.exclude_refs as string[]) : [] }));
  const incomeRows: IncomeRow[] = incAll.map((x) => ({ kind: x.kind, ref: x.kind === "split" ? `${x.ref}` : x.ref, month: x.month, amount: Number(x.amount) }));
  // income by keyword (database update 0142): Xero income lines whose wording mentions it, not already in an account line here
  const keywords = income.filter((x) => x.kind === "keyword").map((x) => cleanKeyword(x.ref)).filter((k) => k.length >= 3);
  const kwLines: XeroIncomeLine[] = keywords.length ? (await all<Record<string, unknown>>((a, b) => supabase.from("sale_xero_income_lines").select("doc_id, month, account_code, description, reference, amount")
    .eq("organisation_id", org.id).gte("month", months[0]).order("id").range(a, b)).catch(() => []))
    .map((x) => ({ doc_id: (x.doc_id as string | null) ?? null, month: String(x.month), account_code: String(x.account_code), description: (x.description as string | null) ?? null, reference: (x.reference as string | null) ?? null, amount: Number(x.amount) })) : [];
  const kwRows = keywordIncome(income, kwLines).rows;
  incomeRows.push(...kwRows);
  const srcMap = new Map<string, IncomeSource>();
  for (const r of kwRows) {
    if (r.month < months[0]) continue;
    const k = `keyword|${r.ref}`; const o = srcMap.get(k) ?? { kind: "keyword", ref: r.ref, name: r.ref, total: 0 }; o.total += r.amount; srcMap.set(k, o);
  }
  const splitMap = new Map<string, Map<string, { ref: string; name: string; total: number }>>();   // account code → its customers
  for (const x of incAll) {
    if (x.month < months[0]) continue;
    if ((x.kind as string) === "split") {
      const [code, cid] = x.ref.split("|");
      const m = splitMap.get(code) ?? new Map(); const o = m.get(cid) ?? { ref: cid, name: x.name, total: 0 }; o.total += Number(x.amount); m.set(cid, o); splitMap.set(code, m);
      continue;
    }
    const k = `${x.kind}|${x.ref}`; const o = srcMap.get(k) ?? { kind: x.kind as "account" | "contact", ref: x.ref, name: x.name, total: 0 }; o.total += Number(x.amount); srcMap.set(k, o);
  }
  const incomeSources = [...srcMap.values()].map((x) => ({ ...x, total: Math.round(x.total * 100) / 100 })).filter((x) => Math.abs(x.total) >= 1).sort((a, b) => b.total - a.total);
  const accountCustomers = Object.fromEntries([...splitMap.entries()].map(([code, m]) => [code, [...m.values()].map((c) => ({ ...c, total: Math.round(c.total * 100) / 100 })).filter((c) => Math.abs(c.total) >= 1).sort((a, b) => b.total - a.total).slice(0, 40)]));
  const areaOpts = { income, incomeRows, squareArea };
  // the RPC has already taken excluded categories off, so nothing more to exclude here
  // before the first Square sale nothing is counted (no wages or costs against months with no sales brought in)
  const firstSale = daily.reduce<string | null>((m, d) => (d.category === "" && Number(d.orders) > 0 && (!m || d.day < m) ? d.day : m), null);
  const countFrom = countStart(from, firstSale, income, incomeRows);
  const p = unitPnl({ months, today, from: countFrom, to: today, daily: daily.map((d) => ({ ...d, sales: Number(d.sales), orders: Number(d.orders) })), exclude: [], staff, superPct: Number(unit.super_pct), expenses, spend, payroll, ...areaOpts });

  // the sales page: its settings, the big numbers from Square, and profit over the last 12 months for the valuation
  const page = listing ? readPage(listing.details) : null;
  const catList = ((cats ?? []) as { category: string; sales: number }[]).filter((c) => !exclude.some((x) => x.toLowerCase() === c.category.toLowerCase())).map((c) => ({ category: c.category, sales: Number(c.sales) }));
  const suggested = suggestCoffeeCategories(catList.map((c) => c.category));
  const stats = listing && page && locIds.length ? await unitStats(supabase, org.id, { square_location_ids: locIds, exclude_categories: exclude }, page.coffee_categories ?? suggested, page.years).catch(() => null) : null;
  let profit12 = p.totals.profit, addbacks12 = p.totals.addbacks;
  if (listing && n !== 12) {
    const from12 = new Date(Date.parse(`${addMonths(today, -12)}T12:00:00Z`) + 86400_000).toISOString().slice(0, 10);
    const months12 = monthList(today, 12 + (from12.endsWith("-01") ? 0 : 1));
    const d12 = n > 12 ? daily : locIds.length ? await all<DailyRow>((a, b) => supabase.rpc("sale_unit_data", { p_org: org.id, p_locs: locIds, p_from: months12[0], p_to: today, p_exclude: exclude }).range(a, b)) : [];
    const s12 = n > 12 ? spend : (await all<{ contact_id: string; month: string; amount: number }>((a, b) => supabase.from("sale_xero_spend").select("contact_id, month, amount").eq("organisation_id", org.id).gte("month", months12[0]).order("contact_id").order("month").range(a, b))).map((x) => ({ ...x, amount: Number(x.amount) }));
    const first12 = d12.reduce<string | null>((m, d) => (d.category === "" && Number(d.orders) > 0 && (!m || d.day < m) ? d.day : m), null);
    const t12 = unitPnl({ months: months12, today, from: countStart(from12, first12, income, incomeRows), to: today, daily: d12.map((d) => ({ ...d, sales: Number(d.sales), orders: Number(d.orders) })), exclude: [], staff, superPct: Number(unit.super_pct), expenses, spend: s12, payroll, ...areaOpts }).totals;
    profit12 = t12.profit; addbacks12 = t12.addbacks;
  }

  // supplier picker: what each supplier was paid over the period (whole months from the period's first month)
  const sup = new Map<string, SupplierOption>();
  for (const s of spendAll) { const o = sup.get(s.contact_id) ?? { id: s.contact_id, name: s.contact_name, total: 0 }; o.total += Number(s.amount); sup.set(s.contact_id, o); }
  const suppliers = [...sup.values()].map((s) => ({ ...s, total: Math.round(s.total * 100) / 100 })).sort((a, b) => b.total - a.total);
  const locName = new Map((locRows ?? []).map((l) => [l.location_id as string, l.name as string]));
  const t = p.totals;
  const hasSales = daily.length > 0;

  const staffInit: StaffInput[] = (staffRows ?? []).map((s) => ({ role: s.role as string, headcount: Number(s.headcount), pay_type: s.pay_type as "annual" | "hourly", annual: s.annual as number | null, hourly: s.hourly as number | null, hours_per_shift: s.hours_per_shift as number | null, shifts_per_week: s.shifts_per_week as number | null, weeks_per_year: s.weeks_per_year as number | null, super_pct: s.super_pct as number | null, notes: s.notes as string | null, source: (s as { source?: string }).source === "xero" ? "xero" : "manual", xero_employee_id: (s as { xero_employee_id?: string | null }).xero_employee_id ?? null, share_pct: Number((s as { share_pct?: number }).share_pct ?? 100), addback: (s as { addback?: boolean }).addback === true, area: (s as { area?: string | null }).area ?? null }));
  const expInit: ExpenseInput[] = ((expRows ?? []) as Record<string, unknown>[]).map((e) => ({ kind: expenseKind(e.kind), source: e.source as "xero" | "manual", xero_contact_id: e.xero_contact_id as string | null, name: e.name as string, share_pct: Number(e.share_pct), annual: e.annual as number | null, notes: e.notes as string | null, label: (e.label as string | null) ?? null, addback: e.addback === true, area: (e.area as string | null) ?? null }));

  const tiles: [string, string, string?, boolean?][] = [
    ["Sales (ex GST)", aud(t.sales), t.xero ? `Square ${aud(t.sales - t.xero)} · Xero ${aud(t.xero)}` : `${t.orders.toLocaleString("en-AU")} orders`],
    ["Profit", aud(t.profit), t.margin == null ? undefined : `${t.margin}% of sales`, t.profit < 0],
    ["Gross profit", aud(t.gross), t.sales > 0 ? `${Math.round((t.gross / t.sales) * 1000) / 10}% after cost of goods` : undefined],
    ["Wages + super", aud(t.wages), t.sales > 0 ? `${Math.round((t.wages / t.sales) * 1000) / 10}% of sales` : undefined],
    ["Average sale", aud(t.avgOrder, true), "per order"],
  ];

  const overview = (
    <div className="space-y-4 px-4 sm:px-0">
      {!hasSales && (
        <Card className="p-4 text-[0.8125rem] text-ink-muted">
          {locIds.length ? "No Square sales in this period yet — bring them in on the Business Sales page." : "Choose this sale's Square locations in Setup to see its sales."}
        </Card>
      )}
      <div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 lg:grid-cols-5">
        {tiles.map(([l, v, sub, bad]) => (
          <div key={l} className="rounded-2xl bg-surface p-3.5 ring-1 ring-line">
            <p className="text-[0.75rem] text-ink-muted">{l}</p>
            <p className={cn("mt-1 text-[1.125rem] font-semibold tabular-nums text-ink", bad && "text-rose-600")}>{v}</p>
            {sub && <p className="mt-0.5 text-[0.75rem] text-ink-faint">{sub}</p>}
          </div>
        ))}
      </div>
      <Card>
        <CardHeader title="Month by month" subtitle={`${fmtDay(countFrom)} – ${fmtDay(today)}.${countFrom > from ? ` Sales figures start ${fmtDay(countFrom)} — earlier months show no data.` : ""} Part months (shaded) count wages and typed-in costs for the days covered.`} />
        <div className="px-4 pb-4 sm:px-5"><MonthlyChart months={p.months} /></div>
      </Card>
      <Card>
        <CardHeader title="Profit and loss" subtitle={`${fmtDay(countFrom)} – ${fmtDay(today)}, ex GST`} />
        <dl className="divide-y divide-line px-5 pb-4 text-[0.875rem]">
          {([["Sales", t.sales, false], ["Cost of goods", -t.cogs, false], ["Gross profit", t.gross, true], ["Wages + super", -t.wages, false], ["Overheads", -t.overheads, false], ["Profit", t.profit, true]] as [string, number, boolean][]).map(([l, v, strong]) => (
            <div key={l} className="flex items-baseline justify-between gap-3 py-2">
              <dt className={cn(strong ? "font-semibold text-ink" : "text-ink-muted")}>{l}</dt>
              <dd className={cn("tabular-nums", strong ? "font-semibold text-ink" : "text-ink", v < 0 && strong && "text-rose-600")}>{aud(v)}</dd>
            </div>
          ))}
        </dl>
        {p.wagesBy.length > 0 && (
          <div className="border-t border-line px-5 py-3">
            <p className="mb-1 text-[0.8125rem] font-semibold text-ink">Wages + super by tag</p>
            <dl className="text-[0.8125rem]">{p.wagesBy.map((w) => (
              <div key={`${w.label}|${w.addback}|${w.area}`} className="flex items-baseline justify-between gap-3 py-1"><dt className="text-ink-muted">{w.label} wages{w.area ? <span className="text-ink-faint"> · {w.area}</span> : null}{w.addback && <Badge tone="green" className="ml-2">addback</Badge>}</dt><dd className="tabular-nums text-ink">{aud(w.amount)}</dd></div>
            ))}</dl>
          </div>
        )}
        {p.incomeLines.length > 0 && (
          <div className="border-t border-line px-5 py-3">
            <p className="mb-1 text-[0.8125rem] font-semibold text-ink">Sales include income from Xero</p>
            <dl className="text-[0.8125rem]">{p.incomeLines.map((x) => (
              <div key={x.name} className="flex items-baseline justify-between gap-3 py-1"><dt className="text-ink-muted">{x.name}{x.area ? <span className="text-ink-faint"> · {x.area}</span> : null}</dt><dd className="tabular-nums text-ink">{aud(x.total)}</dd></div>
            ))}</dl>
          </div>
        )}
        {p.byArea.some((a) => a.area) && (
          <div className="border-t border-line px-5 py-3">
            <p className="mb-1 text-[0.8125rem] font-semibold text-ink">By area</p>
            <div className="overflow-x-auto"><table className="w-full min-w-[30rem] text-[0.8125rem]">
              <thead><tr className="text-left text-ink-muted"><th className="py-1 font-medium">Area</th><th className="py-1 text-right font-medium">Income</th><th className="py-1 text-right font-medium">Cost of goods</th><th className="py-1 text-right font-medium">Wages</th><th className="py-1 text-right font-medium">Overheads</th><th className="py-1 text-right font-medium">Profit</th></tr></thead>
              <tbody>{p.byArea.map((a) => (
                <tr key={a.area || "shared"} className="border-t border-line"><td className="py-1.5 text-ink">{a.area || "Shared"}</td><td className="py-1.5 text-right tabular-nums">{aud(a.income)}</td><td className="py-1.5 text-right tabular-nums">{aud(a.cogs)}</td><td className="py-1.5 text-right tabular-nums">{aud(a.wages)}</td><td className="py-1.5 text-right tabular-nums">{aud(a.overheads)}</td><td className="py-1.5 text-right font-medium tabular-nums">{aud(a.income - a.cogs - a.wages - a.overheads)}</td></tr>
              ))}</tbody>
            </table></div>
            <p className="mt-1 text-[0.75rem] text-ink-faint">A buyer can untick an area on the sales page to see the business without its income and costs. Shared costs always stay.</p>
          </div>
        )}
        {t.addbacks > 0 && (
          <dl className="divide-y divide-line border-t border-line px-5 pb-4 text-[0.875rem]">
            {p.addbackLines.map((a) => <div key={a.label} className="flex items-baseline justify-between gap-3 py-2"><dt className="text-ink-muted">Addback: {a.label}</dt><dd className="tabular-nums text-ink">+{aud(a.amount)}</dd></div>)}
            <div className="flex items-baseline justify-between gap-3 py-2"><dt className="font-semibold text-ink">Adjusted profit (with addbacks)</dt><dd className={cn("font-semibold tabular-nums text-ink", t.adjusted < 0 && "text-rose-600")}>{aud(t.adjusted)}</dd></div>
          </dl>
        )}
        {(t.cogs === 0 || t.wages === 0) && <p className="px-5 pb-4 text-[0.75rem] text-ink-faint">{t.wages === 0 ? "No wages yet — add the crew on the Crew tab (pick people from Xero Payroll for their real pay). " : ""}{t.cogs === 0 ? "No cost of goods yet — add suppliers on the Expenses tab." : ""}</p>}
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        {p.byLocation.length > 1 && (
          <Card><CardHeader title="By location" /><div className="px-5 pb-5"><BarList rows={p.byLocation.map((l) => ({ label: locName.get(l.location_id) ?? l.location_id, value: l.sales, sub: `${l.orders.toLocaleString("en-AU")} orders` }))} /></div></Card>
        )}
        <Card><CardHeader title="Average day" subtitle="Sales by day of the week" /><div className="px-5 pb-5">
          <BarList color="var(--s3)" rows={[1, 2, 3, 4, 5, 6, 0].map((d) => p.byWeekday[d]).filter((w) => w.days > 0).map((w) => ({ label: w.label, value: w.avg, sub: `${w.days} days` }))} note="No trading days yet." />
        </div></Card>
        <Card><CardHeader title="By Square category" subtitle={exclude.length ? `Leaving out: ${exclude.join(", ")}` : undefined} /><div className="px-5 pb-5">
          <BarList color="var(--s2)" rows={p.byCategory.slice(0, 12).map((c) => ({ label: c.category || "Uncategorised", value: c.sales }))} note="No category sales yet." />
        </div></Card>
        <Card><CardHeader title="Best sellers" /><div className="px-5 pb-5">
          <BarList color="var(--s6)" rows={((items ?? []) as { item: string; qty: number; sales: number }[]).map((i) => ({ label: i.item, value: Number(i.sales), sub: `× ${Math.round(Number(i.qty)).toLocaleString("en-AU")}` }))} note="No items yet." />
        </div></Card>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/business-sale" className="mb-3 inline-flex items-center gap-1.5 text-[0.8125rem] text-ink-muted hover:text-ink"><ArrowLeft className="h-4 w-4" />Business Sales</Link>
      <PageHeader title={unit.name as string} subtitle={unit.kind === "division" ? "A division for sale" : "The whole business for sale"}
        actions={pageRes?.data?.slug ? <a href={`/for-sale/${pageRes.data.slug as string}`} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-xl px-3.5 text-[0.875rem] font-medium text-ink ring-1 ring-inset ring-line hover:bg-canvas"><Eye className="h-4 w-4" />See what buyers see</a> : undefined} />
      <div className="no-scrollbar -mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {PERIODS.map((m) => (
          <Link key={m} href={`/business-sale/${id}?m=${m}`} className={cn("shrink-0 rounded-full px-3 py-1.5 text-[0.7812rem] font-medium ring-1 ring-inset", m === n ? "bg-ink text-surface ring-ink" : "text-ink-muted ring-line hover:text-ink")}>Last {m} months</Link>
        ))}
      </div>
      <ClientTabs wrap className="-mx-4 sm:mx-0 [&>div:first-child]:sm:px-0" initial={sp.tab} tabs={[
        { key: "overview", label: "Sales & profit", content: overview },
        ...(listing ? [
          { key: "tour", label: "360° tour", count: (listing.tour as TourSpace[]).length, content: <div className="space-y-4 px-4 sm:px-0"><CopyFrom listingId={listing.id as string} sources={sources} /><TourPanel orgId={org.id} listingId={listing.id as string} spaces={listing.tour as TourSpace[]} /></div> },
          { key: "listing", label: "Listing", content: <div className="space-y-6 px-4 sm:px-0">{basics}<ListingDetails title={listing.title as string} details={listing.details as Record<string, unknown>} photos={(listing.photos as string[]) ?? []} source={listing.source as string} /></div> },
          galleryTab!,
          docsTab!,
          { key: "equipment", label: "Equipment", count: (equipRows ?? []).length, content: <div className="px-4 sm:px-0"><EquipmentPanel listingId={listing.id as string} items={(equipRows ?? []).map((e) => ({ ...e, secondhand_value: Number(e.secondhand_value), replacement_cost: Number(e.replacement_cost) })) as EquipmentRow[]} /></div> },
        ] : []),
        ...(listing ? [
          { key: "salespage", label: "Sales page", content: <div className="px-4 sm:px-0">{page && <SalesPageEditor listingId={listing.id as string} initial={page} suggested={suggested} categories={catList} years={stats?.years ?? []} profit12={profit12} autoAddbacks={addbacks12} equipmentValue={(equipRows ?? []).filter((e) => e.included).reduce((t, e) => t + Number(e.secondhand_value), 0)} />}</div> },
          { key: "report", label: "Report", count: (secRes?.data ?? []).length, content: <div className="px-4 sm:px-0">{needs0112 ? <p className="text-[0.8125rem] text-ink-muted">Run the database update 0112_sale_report_buyers.sql in Supabase to use the report.</p> : <ReportEditor listingId={listing.id as string} sections={((secRes?.data ?? []) as SectionRow[]).map((x) => ({ ...x, bullets: Array.isArray(x.bullets) ? x.bullets.map(String) : [], table_data: Array.isArray(x.table_data) ? x.table_data : null }))} />}</div> },
          buyersTab!,
        ] : [{ key: "page", label: "Buyer page", content: <div className="px-4 sm:px-0"><StartListing unitId={id} /></div> }]),
        { key: "crew", label: "Crew", count: staffInit.length, content: <div className="px-4 sm:px-0"><p className="mb-3 text-[0.8125rem] text-ink-muted">The standard crew it takes to run {unit.name as string} — what a buyer would pay. Wages count evenly through the year.</p><CrewEditor unitId={id} initial={staffInit} superPct={Number(unit.super_pct)} people={people} payrollReady={payrollReady} areas={areas} /></div> },
        { key: "expenses", label: "Expenses", count: expInit.length, content: <div className="px-4 sm:px-0"><p className="mb-3 text-[0.8125rem] text-ink-muted">This business&apos;s actual suppliers from Xero (all of it, or its share), plus anything typed in such as rent.</p><ExpenseEditor unitId={id} initial={expInit} suppliers={suppliers} months={months.length} areas={areas} /></div> },
        { key: "income", label: "Xero income", count: income.length, content: <div className="px-4 sm:px-0"><IncomeEditor unitId={id} initial={income as IncomeInput[]} sources={incomeSources as IncomeSource[]} accountCustomers={accountCustomers} months={months.length} areas={areas} /></div> },
        { key: "setup", label: "Setup", content: <div className="px-4 sm:px-0"><UnitSetup unit={{ id, name: unit.name as string, kind: unit.kind as "business" | "division", square_location_ids: locIds, exclude_categories: exclude, super_pct: Number(unit.super_pct), months: Number(unit.months), notes: (unit.notes as string | null) ?? null, areas, square_areas: squareArea }} locations={(locRows ?? []).map((l) => ({ id: l.location_id as string, name: l.name as string }))} categories={((cats ?? []) as { category: string; sales: number }[]).map((c) => ({ category: c.category, sales: Number(c.sales) }))} /></div> },
      ]} />
    </div>
  );
}
