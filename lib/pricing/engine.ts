/**
 * Pricing engine: turns "package + service times + number of serves + staff" into quote lines.
 * Pure — no server/Next imports, so tests run under `npx tsx`.
 *
 * All prices are EXCLUDING tax; each service carries its own tax rate.
 */

export interface PricedService {
  id: string;
  code: string | null;
  name: string;
  description: string | null;
  unit: string | null;
  unit_price: number;
  tax_rate: number;
}

export interface StaffRule {
  service_id: string;
  /** Paid time before service starts (e.g. machine warm-up/setup). */
  setup_minutes?: number;
  /** Paid time after service ends (pack-down). */
  packdown_minutes?: number;
  /** Minimum paid hours per staff member (0 = none). */
  min_hours?: number;
  /** Minimum paid hours for the 2nd, 3rd… staff member (e.g. 3 — nobody comes out for a 2 hr shift). */
  min_hours_extra?: number;
  /** Hours that aren't charged (e.g. first hour included with the van). */
  included_hours?: number;
  /** "first" = only the first staff member gets the included hours; "each" = every staff member. */
  included_applies_to?: "first" | "each";
  /** Round paid hours up to this step (0.5 = half hours). */
  round_to_hours?: number;
  /** Label used on the quote line, e.g. "Barista". */
  label?: string;
}

export interface ExtraStaffRule {
  /** Suggest another staff member when serves exceed this… */
  serves_over: number;
  /** …and the service window is this many hours or less. */
  max_service_hours: number;
  /** Explanation shown to the person pricing, and optionally on the quote. */
  reason?: string;
}

/**
 * Small orders cost more per serve: below `below` serves, the first `first` are charged at `unit_price` (ex tax)
 * instead of the list price; from `below` up, every serve is the list price. E.g. coffee cart: under 100 coffees the
 * first 50 are $5, the rest $3; 100 or more are all $3. Shown as its own "small order" line on top of the list price.
 */
export interface SmallOrderRule { below: number; first: number; unit_price: number;
  /** Quote `below` instead when they ask for this many or more (e.g. 75–99 coffees: 100 costs less) */
  round_up_from?: number | null }

/** The cost (ex tax) of this many serves at the list price plus the small-order rate. */
export function servesCost(serves: number, rule: SmallOrderRule | null | undefined, listPrice: number): number {
  const s = Math.max(0, Math.floor(Number(serves) || 0));
  const q = smallOrderQty(s, rule);
  return Math.round((s * listPrice + (rule && q ? q * (rule.unit_price - listPrice) : 0)) * 100) / 100;
}

/** Their number, or the threshold when that's in the round-up band (it costs no more). */
export function roundUpServes(serves: number, rule: SmallOrderRule | null | undefined): number {
  const s = Math.max(0, Math.floor(Number(serves) || 0));
  const from = Number(rule?.round_up_from ?? 0);
  return rule && from > 0 && s >= from && s < rule.below ? rule.below : s;
}

/** How many serves carry the small-order rate (0 = none: no rule, no serves, or a big enough order). */
export function smallOrderQty(serves: number, rule: SmallOrderRule | null | undefined): number {
  const s = Math.max(0, Math.floor(Number(serves) || 0));
  return rule && rule.first > 0 && s > 0 && s < rule.below ? Math.min(s, Math.floor(rule.first)) : 0;
}

const dollars = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
/** The small-order line for this many serves: its quantity, price (the extra on top of the list price) and words. */
export function smallOrderLine(serves: number, rule: SmallOrderRule | null | undefined, listPrice: number, label = "serves") {
  const quantity = smallOrderQty(serves, rule);
  if (!rule || !quantity) return null;
  return {
    quantity,
    unit_price: Math.round((rule.unit_price - listPrice) * 100) / 100,
    name: `Small order rate (under ${rule.below} ${label})`,
    description: `The first ${rule.first} ${label} are ${dollars(rule.unit_price)} each instead of ${dollars(listPrice)}. Order ${rule.below} or more and every one is ${dollars(listPrice)}.`,
  };
}

export interface PackageRules {
  hire?: { service_id: string } | null;
  /** no_delivery_label: when delivery is left off, add a $0 line with this text (e.g. "Free pickup & return"). */
  delivery?: { service_id: string; no_delivery_label?: string } | null;
  staff?: StaffRule | null;
  per_serve?: { service_id: string; small_order?: SmallOrderRule | null } | null;
  extra_staff?: ExtraStaffRule | null;
  /** Calendar entry title for jobs using this package, e.g. "Coffee Cart" (default: the package name) */
  calendar_label?: string;
  /** What a "serve" is called on the calendar, e.g. "coffees" (default "serves") */
  serves_label?: string;
}

export interface PriceInput {
  /** Service window, minutes from midnight (end may pass midnight: end < start adds 24 h). */
  start_minutes: number;
  end_minutes: number;
  serves: number;
  staff_count: number;
  include_delivery?: boolean;
  /** Hire days — used when the hire service is charged per day. */
  days?: number;
  /** With delivery left off: still show delivery as an optional extra, so the customer can choose it. */
  offer_delivery?: boolean;
}

export interface PriceLine {
  service_id: string;
  name: string;
  description: string | null;
  quantity: number;
  unit: string | null;
  unit_price: number;
  tax_rate: number;
  line_total: number; // ex tax
  kind: "hire" | "delivery" | "staff" | "per_serve" | "small_order";
  /** Shown on the quote but not included in the total */
  optional?: boolean;
}

export interface PriceResult {
  lines: PriceLine[];
  subtotal: number;
  tax_total: number;
  total: number;
  service_hours: number;
  paid_staff_hours: number; // total across staff
  suggested_staff: number;
  notes: string[];
}

const money = (n: number) => Math.round(n * 100) / 100;
const roundUp = (h: number, step: number) => (step > 0 ? Math.ceil(h / step - 1e-9) * step : h);

/** A hire charged by the day (unit "day"/"days"/"daily") — quantity is the number of days. */
export const isDaily = (unit: string | null | undefined) => /^(day|days|daily|per day)$/i.test((unit ?? "").trim());

/** Does this package need service times (staff or per-serve pricing)? Equipment-only hires don't. */
export const needsTimes = (rules: PackageRules) => !!(rules.staff || rules.per_serve);

export function serviceHours(start: number, end: number): number {
  let mins = end - start;
  if (mins <= 0) mins += 24 * 60;
  return mins / 60;
}

/** Paid hours for one staff member. */
export function staffHours(rule: StaffRule, serviceHrs: number, isFirst: boolean): number {
  const worked = serviceHrs + (rule.setup_minutes ?? 0) / 60 + (rule.packdown_minutes ?? 0) / 60;
  const appliesIncluded = (rule.included_applies_to ?? "first") === "each" || isFirst;
  let paid = worked - (appliesIncluded ? rule.included_hours ?? 0 : 0);
  paid = Math.max(0, paid);
  const min = isFirst ? rule.min_hours ?? 0 : Math.max(rule.min_hours ?? 0, rule.min_hours_extra ?? 0);
  if (paid > 0 && min) paid = Math.max(paid, min);
  return roundUp(paid, rule.round_to_hours ?? 0.5);
}

export function suggestedStaff(rules: PackageRules, serves: number, serviceHrs: number): number {
  const x = rules.extra_staff;
  if (!rules.staff) return 0;
  if (x && serves > x.serves_over && serviceHrs <= x.max_service_hours) return 2;
  return 1;
}

const fmtH = (h: number) => (Number.isInteger(h) ? `${h}` : h.toFixed(1)) + (h === 1 ? " hr" : " hrs");

export function priceJob(rules: PackageRules, services: PricedService[], input: PriceInput): PriceResult {
  const byId = new Map(services.map((s) => [s.id, s]));
  const need = (id: string | undefined, what: string) => {
    const s = id ? byId.get(id) : undefined;
    if (!s) throw new Error(`The package's ${what} service is missing or switched off — check Settings → Services & pricing.`);
    return s;
  };
  const lines: PriceLine[] = [];
  const notes: string[] = [];
  const add = (s: PricedService, quantity: number, kind: PriceLine["kind"], description?: string | null, name?: string) => {
    lines.push({
      service_id: s.id, name: name ?? s.name, description: description ?? s.description, quantity, unit: s.unit,
      unit_price: s.unit_price, tax_rate: s.tax_rate, line_total: money(quantity * s.unit_price), kind,
    });
  };

  const hrs = serviceHours(input.start_minutes, input.end_minutes);
  const staffCount = Math.max(0, Math.floor(input.staff_count));
  const serves = Math.max(0, Math.floor(input.serves));

  if (rules.hire) {
    const h = need(rules.hire.service_id, "hire");
    const days = Math.max(1, Math.round(input.days ?? 1));
    add(h, isDaily(h.unit) ? days : 1, "hire");
  }
  if (rules.delivery && input.include_delivery !== false) add(need(rules.delivery.service_id, "delivery"), 1, "delivery");
  else if (rules.delivery) {
    const d = need(rules.delivery.service_id, "delivery");
    if (rules.delivery.no_delivery_label) {
      lines.push({ service_id: d.id, name: rules.delivery.no_delivery_label, description: null, quantity: 1, unit: null,
        unit_price: 0, tax_rate: d.tax_rate, line_total: 0, kind: "delivery" });
    }
    if (input.offer_delivery) {
      lines.push({ service_id: d.id, name: d.name, description: d.description, quantity: 1, unit: d.unit,
        unit_price: d.unit_price, tax_rate: d.tax_rate, line_total: money(d.unit_price), kind: "delivery", optional: true });
    }
  }

  let paidTotal = 0;
  if (rules.staff && staffCount > 0) {
    const s = need(rules.staff.service_id, "staff");
    const per = Array.from({ length: staffCount }, (_, i) => staffHours(rules.staff!, hrs, i === 0));
    paidTotal = per.reduce((a, b) => a + b, 0);
    const label = rules.staff.label ?? "staff";
    const setup = rules.staff.setup_minutes ? ` + ${rules.staff.setup_minutes} min setup` : "";
    const worked = hrs + (rules.staff.setup_minutes ?? 0) / 60 + (rules.staff.packdown_minutes ?? 0) / 60;
    if (paidTotal > 0) {
      const breakdown = per.every((p) => p === per[0])
        ? `${staffCount} ${label}${staffCount === 1 ? "" : "s"} × ${fmtH(per[0])}`
        : per.map((p, i) => `${label} ${i + 1}: ${fmtH(p)}`).join(", ");
      const extras: string[] = [];
      if (rules.staff.included_hours) extras.push(`first ${fmtH(rules.staff.included_hours)} included${(rules.staff.included_applies_to ?? "first") === "first" && staffCount > 1 ? " (first " + label + ")" : ""}`);
      if (rules.staff.min_hours && per.some((p) => p <= rules.staff!.min_hours! && worked < rules.staff!.min_hours!)) extras.push(`${fmtH(rules.staff.min_hours)} minimum per ${label}`);
      const mx = rules.staff.min_hours_extra ?? 0;
      if (staffCount > 1 && mx > (rules.staff.min_hours ?? 0) && worked < mx) extras.push(`${fmtH(mx)} minimum for each extra ${label}`);
      add(s, paidTotal, "staff", `${breakdown} (${fmtH(hrs)} service${setup})${extras.length ? " — " + extras.join("; ") : ""}`);
    } else if (rules.staff.included_hours) {
      notes.push(`${label[0].toUpperCase() + label.slice(1)} time is within the included ${fmtH(rules.staff.included_hours)} — no staff charge.`);
    }
  }

  if (rules.per_serve && serves > 0) {
    const cup = need(rules.per_serve.service_id, "per-serve");
    add(cup, serves, "per_serve");
    const so = smallOrderLine(serves, rules.per_serve.small_order, cup.unit_price, rules.serves_label ?? "serves");
    if (so && so.unit_price > 0) add({ ...cup, unit_price: so.unit_price }, so.quantity, "small_order", so.description, so.name);
  }

  const suggest = suggestedStaff(rules, serves, hrs);
  if (rules.staff && suggest > staffCount) {
    notes.push(rules.extra_staff?.reason ?? `${suggest} staff recommended for ${serves} serves in ${fmtH(hrs)}.`);
  }

  const counted = lines.filter((l) => !l.optional);
  const subtotal = money(counted.reduce((a, l) => a + l.line_total, 0));
  const tax_total = money(counted.reduce((a, l) => a + l.line_total * (l.tax_rate / 100), 0));
  return { lines, subtotal, tax_total, total: money(subtotal + tax_total), service_hours: hrs, paid_staff_hours: paidTotal, suggested_staff: suggest, notes };
}

/** Validate rules coming from the database / settings form. Returns human-readable problems. */
export function checkRules(rules: PackageRules, serviceIds: Set<string>): string[] {
  const out: string[] = [];
  const ref = (x: { service_id: string } | null | undefined, what: string) => {
    if (x && !serviceIds.has(x.service_id)) out.push(`Choose a ${what} service.`);
  };
  ref(rules.hire, "hire"); ref(rules.delivery, "delivery"); ref(rules.staff, "staff"); ref(rules.per_serve, "per-serve");
  if (!rules.hire && !rules.delivery && !rules.staff && !rules.per_serve) out.push("A package needs at least one priced part.");
  const s = rules.staff;
  if (s) {
    for (const [k, v, max] of [["setup minutes", s.setup_minutes, 600], ["pack-down minutes", s.packdown_minutes, 600], ["minimum hours", s.min_hours, 24], ["minimum for extra staff", s.min_hours_extra, 24], ["included hours", s.included_hours, 24]] as const) {
      if (v != null && (!Number.isFinite(v) || v < 0 || v > max)) out.push(`Staff ${k} must be between 0 and ${max}.`);
    }
  }
  const so = rules.per_serve?.small_order;
  if (so && (!(so.below > 0) || !(so.first > 0) || so.first >= so.below || !(so.unit_price > 0))) out.push("Small-order rate needs the number of serves it applies under, how many are charged the higher price (fewer than that), and the price.");
  if (so?.round_up_from != null && so.round_up_from !== 0 && (!(so.round_up_from > 0) || so.round_up_from >= (so.below ?? 0))) out.push("Rounding up to the bigger order has to start below the number the small-order rate applies under.");
  const x = rules.extra_staff;
  if (x && (!(x.serves_over >= 0) || !(x.max_service_hours > 0))) out.push("Second-staff rule needs a number of serves and a number of hours.");
  return out;
}
