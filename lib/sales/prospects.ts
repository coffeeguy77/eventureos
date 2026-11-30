/**
 * Buyer prospecting for a business sale (pure — tested): one master record per business across both research passes,
 * campaign eligibility (Spam Act: a published business address used for a message relevant to the business, never
 * an unsubscribed one) and the coffee consumption calculator. Every calculator figure is an estimate from adjustable
 * assumptions, never a verified fact about the business.
 */

export const KINDS_ROASTER = ["Specialty roaster", "Independent roaster", "Commercial roaster", "Micro-roastery", "Contract roaster", "Private-label manufacturer", "Wholesale roaster", "Café with own roastery", "Online brand that roasts", "Large-scale manufacturer"] as const;
export const KINDS_CAFE = ["Independent café group", "Regional café chain", "National café franchise", "Specialty coffee café group", "Bakery café chain", "Drive-through coffee chain", "Mobile coffee franchise", "Hospitality group", "Restaurant group", "Coffee kiosk chain", "Dessert & café franchise", "Coffee brand (outsourced roasting)", "Private-label coffee brand"] as const;

export const CLASSIFICATIONS = ["Existing coffee roaster", "Café chain", "Franchise group", "Hospitality group", "Potential vertical integration buyer", "Production expansion buyer", "Geographic expansion buyer", "Contract roasting buyer", "Private-label coffee buyer", "Strategic industry investor"] as const;

export const RATIONALE = ["Increase roasting capacity", "Acquire additional production equipment", "Expand geographic reach", "Consolidate production facilities", "Acquire established wholesale customers (if included)", "Reduce production costs", "Expand existing coffee brands", "Establish a Canberra / ACT presence", "Increase contract roasting capabilities", "Reduce time to establish a new facility", "Bring roasting in-house", "Control coffee quality and consistency", "Develop proprietary blends / private label", "New wholesale revenue stream"] as const;

export const STATUSES = ["researched", "qualified", "approved", "contacted", "interested", "declined", "excluded"] as const;
export type ProspectStatus = (typeof STATUSES)[number];

export interface ProspectContact { id: string; name: string | null; role: string | null; email: string | null; phone: string | null; source_url: string | null; verified: boolean; basis: "published" | "consented" | "other"; unsubscribed_at: string | null; notes: string | null }
export interface Prospect {
  id: string; name: string; legal_name: string | null; abn: string | null; parent_company: string | null; website: string | null; email: string | null; phone: string | null;
  head_office: string | null; state: string | null; region: string | null; in_roaster_pass: boolean; in_cafe_pass: boolean; kind: string | null;
  classifications: string[]; rationale: string[]; roaster: Record<string, unknown>; cafe: Record<string, unknown>; estimate: Record<string, unknown>;
  suitability: number | null; high_priority: boolean; confidence: "high" | "medium" | "low"; needs_research: boolean; status: ProspectStatus;
  sources: { url: string; title?: string }[]; notes: string | null; researched_at: string | null; contacts: ProspectContact[];
}

/** One record per business: its website's domain (without www.), else its name squashed to letters and digits. */
export function dedupeKey(website: string | null | undefined, name: string): string {
  const w = (website ?? "").trim().toLowerCase();
  if (w) {
    try {
      const host = new URL(/^https?:\/\//.test(w) ? w : `https://${w}`).hostname.replace(/^www\./, "");
      if (host.includes(".")) return host;
    } catch { /* fall through to the name */ }
  }
  return "n:" + name.toLowerCase().replace(/&/g, "and").replace(/\b(pty|ltd|limited|the|co|company|coffee roasters?)\b/g, "").replace(/[^a-z0-9]/g, "");
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Can this contact be sent the campaign? Only a real email address that's published by the business (or one they gave
 * us), with the page it's on recorded, not unsubscribed, on a prospect that isn't excluded or declined. Returns the
 * reason when not.
 */
export function contactEligibility(p: Pick<Prospect, "status">, c: Pick<ProspectContact, "email" | "verified" | "basis" | "source_url" | "unsubscribed_at">): { ok: boolean; reason?: string } {
  if (!c.email || !EMAIL.test(c.email)) return { ok: false, reason: "No email address" };
  if (c.unsubscribed_at) return { ok: false, reason: "Unsubscribed" };
  if (p.status === "excluded" || p.status === "declined") return { ok: false, reason: p.status === "declined" ? "Declined" : "Excluded" };
  if (c.basis === "other") return { ok: false, reason: "No consent basis" };
  if (c.basis === "published" && (!c.verified || !c.source_url)) return { ok: false, reason: "Not verified on a published page" };
  return { ok: true };
}

export type ProspectTab = "all" | "roasters" | "cafes" | "hospitality" | "priority" | "vertical" | "verified" | "eligible" | "research";
export const TABS: { key: ProspectTab; label: string }[] = [
  { key: "all", label: "All prospects" }, { key: "roasters", label: "Coffee roasters" }, { key: "cafes", label: "Café chains" },
  { key: "hospitality", label: "Hospitality groups" }, { key: "priority", label: "High priority" }, { key: "vertical", label: "Vertical integration" },
  { key: "verified", label: "Verified contacts" }, { key: "eligible", label: "Campaign-eligible" }, { key: "research", label: "Needs research" },
];
export function inTab(p: Prospect, tab: ProspectTab): boolean {
  switch (tab) {
    case "all": return true;
    case "roasters": return p.in_roaster_pass;
    case "cafes": return p.in_cafe_pass && !p.classifications.includes("Hospitality group");
    case "hospitality": return p.classifications.includes("Hospitality group");
    case "priority": return p.high_priority;
    case "vertical": return p.classifications.includes("Potential vertical integration buyer");
    case "verified": return p.contacts.some((c) => c.verified && !!c.email);
    case "eligible": return p.contacts.some((c) => contactEligibility(p, c).ok);
    case "research": return p.needs_research || p.confidence === "low";
  }
}

// ── Coffee consumption calculator ─────────────────────────────────────────────────────────────────────────────────
export interface CalcInputs {
  locations: number;            // café locations
  coffeesPerDay: number;        // average coffees sold per location per day
  gramsPerCoffee: number;       // average grams of roasted coffee per beverage
  tradingDays: number;          // per year
  wastagePct: number;           // % of coffee lost (purges, dial-in, spills)
  wholesalePerKg: number;       // what they pay now per kg, ex GST
  inHousePerKg: number | null;  // estimated cost to roast it themselves per kg (green, labour, gas, packaging…)
  roastKgPerHour: number | null;// roaster output, kg of roasted coffee an hour
  roastHoursPerWeek: number;    // roasting hours available a week
}
export const CALC_DEFAULTS: CalcInputs = { locations: 1, coffeesPerDay: 200, gramsPerCoffee: 20, tradingDays: 360, wastagePct: 5, wholesalePerKg: 35, inHousePerKg: null, roastKgPerHour: null, roastHoursPerWeek: 40 };

export function readCalc(v: unknown, base: CalcInputs = CALC_DEFAULTS): CalcInputs {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const n = (k: keyof CalcInputs, min: number, max: number, nullable = false): number | null => {
    const raw = o[k];
    if ((raw === null || raw === "") && nullable) return null;
    const x = Number(raw);
    return Number.isFinite(x) && raw !== undefined && raw !== null && raw !== "" ? Math.min(max, Math.max(min, x)) : (base[k] as number | null);
  };
  return {
    locations: n("locations", 0, 10000)!, coffeesPerDay: n("coffeesPerDay", 0, 10000)!, gramsPerCoffee: n("gramsPerCoffee", 1, 60)!,
    tradingDays: n("tradingDays", 1, 366)!, wastagePct: n("wastagePct", 0, 50)!, wholesalePerKg: n("wholesalePerKg", 0, 1000)!,
    inHousePerKg: n("inHousePerKg", 0, 1000, true), roastKgPerHour: n("roastKgPerHour", 0.1, 5000, true), roastHoursPerWeek: n("roastHoursPerWeek", 1, 168)!,
  };
}

export interface CalcResult {
  dailyKg: number; weeklyKg: number; annualKg: number; annualSpend: number;
  inHouseCost: number | null; annualSaving: number | null; roastHoursPerYear: number | null; roastHoursPerWeek: number | null; utilisationPct: number | null;
}
export function calculate(i: CalcInputs): CalcResult {
  const dailyKg = (i.locations * i.coffeesPerDay * i.gramsPerCoffee / 1000) * (1 + i.wastagePct / 100);
  const annualKg = dailyKg * i.tradingDays;
  const weeklyKg = annualKg / 52;
  const annualSpend = annualKg * i.wholesalePerKg;
  const inHouseCost = i.inHousePerKg == null ? null : annualKg * i.inHousePerKg;
  const roastHoursPerYear = i.roastKgPerHour ? annualKg / i.roastKgPerHour : null;
  const roastHoursPerWeek = roastHoursPerYear == null ? null : roastHoursPerYear / 52;
  return {
    dailyKg, weeklyKg, annualKg, annualSpend, inHouseCost, annualSaving: inHouseCost == null ? null : annualSpend - inHouseCost,
    roastHoursPerYear, roastHoursPerWeek, utilisationPct: roastHoursPerWeek == null ? null : (roastHoursPerWeek / i.roastHoursPerWeek) * 100,
  };
}

/** Totals for the dashboard. */
export function summarise(list: Prospect[]) {
  const by = (f: (p: Prospect) => string | null) => { const m = new Map<string, number>(); for (const p of list) { const k = f(p) || "Unknown"; m.set(k, (m.get(k) ?? 0) + 1); } return [...m.entries()].sort((a, b) => b[1] - a[1]); };
  const contacts = list.flatMap((p) => p.contacts.map((c) => ({ p, c })));
  return {
    total: list.length,
    roasters: list.filter((p) => p.in_roaster_pass).length,
    cafes: list.filter((p) => p.in_cafe_pass).length,
    both: list.filter((p) => p.in_roaster_pass && p.in_cafe_pass).length,
    priority: list.filter((p) => p.high_priority).length,
    needsResearch: list.filter((p) => inTab(p, "research")).length,
    contacts: contacts.length,
    verified: contacts.filter(({ c }) => c.verified && !!c.email).length,
    eligible: contacts.filter(({ p, c }) => contactEligibility(p, c).ok).length,
    byState: by((p) => p.state),
    byClassification: (() => { const m = new Map<string, number>(); for (const p of list) for (const c of p.classifications) m.set(c, (m.get(c) ?? 0) + 1); return [...m.entries()].sort((a, b) => b[1] - a[1]); })(),
    bySuitability: [5, 4, 3, 2, 1].map((s) => [s, list.filter((p) => p.suitability === s).length] as const),
  };
}
