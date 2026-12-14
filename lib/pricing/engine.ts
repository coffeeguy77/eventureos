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
 * Small orders cost more per serve: each serve is `unit_price` (ex tax) until the order reaches `min_spend`; from
 * there it's `min_spend` flat until the list price catches up, then every serve is the list price.
 * E.g. coffee cart, list $3: $5 a coffee up to 60 ($300), 61 to 100 coffees $300 flat, over 100 $3 each.
 * Shown as its own line on top of the serves at the list price (the extra, as one amount).
 */
export interface SmallOrderRule { unit_price: number; min_spend: number }

/** A line the package adds by itself: per person (e.g. a tea station) or once per job (e.g. a security bond). */
export interface PackageExtra {
  service_id: string;
  per: "person" | "job";
  /** Shown on the quote for the customer to tick, not in the total until they do. */
  optional?: boolean;
}

/**
 * The customer picks the order up and brings the equipment back (no delivery, no staff).
 * The pickup time is worked out from when the event starts.
 */
export interface PickupRule {
  /** Minutes before the event starts that the order can be ready, the first being the default (e.g. [60, 30]). */
  ready_before?: number[];
  /** The earliest pickup time, "HH:MM" (e.g. "07:30"). */
  earliest?: string;
  /** Days closed, 0 = Sunday … 6 = Saturday: no pickups then, and returns go to the next open day. */
  closed_days?: number[];
}

const cents = (n: number) => Math.round(n * 100) / 100;
const whole = (n: number) => Math.max(0, Math.floor(Number(n) || 0));
const validRule = (rule: SmallOrderRule | null | undefined, listPrice: number): rule is SmallOrderRule =>
  !!rule && Number(rule.unit_price) > listPrice && Number(rule.min_spend) > 0 && listPrice > 0;

/** The cost (ex tax) of this many serves at the list price plus the small-order rate. */
export function servesCost(serves: number, rule: SmallOrderRule | null | undefined, listPrice: number): number {
  const s = whole(serves);
  if (!s || !validRule(rule, listPrice)) return cents(s * listPrice);
  return cents(Math.max(s * listPrice, Math.min(s * rule.unit_price, rule.min_spend)));
}

/** The small-order extra (ex tax) on top of the serves at the list price; 0 = none. */
export function smallOrderExtra(serves: number, rule: SmallOrderRule | null | undefined, listPrice: number): number {
  return cents(servesCost(serves, rule, listPrice) - whole(serves) * listPrice);
}

/** The flat band: from `from` serves (the higher price would pass the minimum spend) to `to` (the list price reaches it). */
export function flatBand(rule: SmallOrderRule | null | undefined, listPrice: number): { from: number; to: number } | null {
  if (!validRule(rule, listPrice)) return null;
  const from = Math.floor(rule.min_spend / rule.unit_price + 1e-9) + 1, to = Math.ceil(rule.min_spend / listPrice - 1e-9);
  return from < to ? { from, to } : null;
}

/** Their number, or the top of the flat band when it's in it (the same price buys more). */
export function roundUpServes(serves: number, rule: SmallOrderRule | null | undefined, listPrice: number): number {
  const s = whole(serves), band = flatBand(rule, listPrice);
  return band && s >= band.from && s < band.to && servesCost(band.to, rule, listPrice) <= servesCost(s, rule, listPrice) ? band.to : s;
}

const dollars = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
/** How the small-order rate works, in a sentence, e.g. "Coffees are $5 each up to 60. From 61 to 100 it's a flat $300, and from 100 they're $3 each." */
export function smallOrderTerms(rule: SmallOrderRule, listPrice: number, label = "serves"): string {
  const band = flatBand(rule, listPrice);
  const L = (label[0] ?? "").toUpperCase() + label.slice(1);
  return band
    ? `${L} are ${dollars(rule.unit_price)} each up to ${band.from - 1}. From ${band.from} to ${band.to} it's a flat ${dollars(rule.min_spend)}, and from ${band.to} they're ${dollars(listPrice)} each.`
    : `${L} are ${dollars(rule.unit_price)} each until the order reaches ${dollars(rule.min_spend)}, then ${dollars(listPrice)} each.`;
}

/** The small-order line for this many serves: one amount (the extra on top of the list price) and its words. */
export function smallOrderLine(serves: number, rule: SmallOrderRule | null | undefined, listPrice: number, label = "serves") {
  const extra = smallOrderExtra(serves, rule, listPrice);
  if (!validRule(rule, listPrice) || !(extra > 0)) return null;
  const s = whole(serves);
  return {
    quantity: 1,
    unit_price: extra,
    name: s * rule.unit_price <= rule.min_spend ? `Small order rate (${s} ${label} at ${dollars(rule.unit_price)} each)` : `Minimum spend on ${label} (${dollars(rule.min_spend)})`,
    description: smallOrderTerms(rule, listPrice, label),
  };
}

export interface PackageRules {
  hire?: { service_id: string } | null;
  /** no_delivery_label: when delivery is left off, add a $0 line with this text (e.g. "Free pickup & return"). */
  delivery?: { service_id: string; no_delivery_label?: string } | null;
  staff?: StaffRule | null;
  /** per_person: serves quoted for each person when only a number of people is given (e.g. 1.5 coffees each). */
  per_serve?: { service_id: string; small_order?: SmallOrderRule | null; per_person?: number | null } | null;
  /** Lines the package adds by itself, per person or once per job. */
  extras?: PackageExtra[] | null;
  /** The customer collects and returns it: adds a $0 "Pickup & return" line with the times. */
  pickup?: PickupRule | null;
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
  /** How many people (for per-person lines); worked out from the serves when not given. */
  people?: number | null;
  /** The day of the job (YYYY-MM-DD), for the pickup and return days. */
  date?: string | null;
  /** Pickup: ready this many minutes before the start (one of the rule's choices; default its first). */
  ready_before?: number | null;
}

export interface PriceLine {
  /** "" for a line that isn't from the price list (the pickup times) */
  service_id: string;
  name: string;
  description: string | null;
  quantity: number;
  unit: string | null;
  unit_price: number;
  tax_rate: number;
  line_total: number; // ex tax
  kind: "hire" | "delivery" | "staff" | "per_serve" | "small_order" | "extra" | "pickup";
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

/** Serves for this many people at the package's serves per person (1 each when it has none), rounded up. */
export function servesForPeople(people: number, perPerson: number | null | undefined): number {
  const per = Number(perPerson) > 0 ? Number(perPerson) : 1;
  return Math.ceil(whole(people) * per - 1e-9);
}

/** People for a number of serves (the other way round), rounded up. */
export function peopleForServes(serves: number, perPerson: number | null | undefined): number {
  const per = Number(perPerson) > 0 ? Number(perPerson) : 1;
  return Math.ceil(whole(serves) / per - 1e-9);
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const isoDay = (d: string | null | undefined) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d ?? "");
  return m ? new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))) : null;
};
const dayText = (d: Date) => `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
const minsOf = (t: string | null | undefined) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec((t ?? "").trim());
  return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? Number(m[1]) * 60 + Number(m[2]) : null;
};
/** "7:30am", "12:00pm" */
export const clockText = (mins: number) => {
  const m = ((Math.round(mins) % 1440) + 1440) % 1440, h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")}${h < 12 ? "am" : "pm"}`;
};

/** When the order is ready, the other time they can choose, and the day to bring it back. */
export function pickupPlan(rule: PickupRule, date: string | null | undefined, startMinutes: number, readyBefore?: number | null) {
  const choices = (rule.ready_before ?? []).map((x) => Math.round(Number(x))).filter((x) => x >= 0 && x <= 600);
  const options = choices.length ? choices : [60];
  const before = readyBefore != null && options.includes(Math.round(readyBefore)) ? Math.round(readyBefore) : options[0];
  const earliest = minsOf(rule.earliest);
  const notes: string[] = [];
  let ready = startMinutes - before;
  if (earliest != null && ready < earliest) {
    ready = earliest;
    notes.push(`The earliest pickup is ${clockText(earliest)}, so it's ready then for a ${clockText(startMinutes)} start.`);
  }
  const alt = options.map((o) => startMinutes - o).find((t) => t !== ready && (earliest == null || t >= earliest)) ?? null;
  const closed = new Set((rule.closed_days ?? []).filter((x) => Number.isInteger(x) && x >= 0 && x <= 6));
  const day = isoDay(date);
  let back: Date | null = null;
  if (day) {
    if (closed.has(day.getUTCDay())) notes.push(`You're closed on ${DAYS[day.getUTCDay()]}s, so the pickup needs to be arranged for an open day before it.`);
    back = new Date(day.getTime());
    for (let i = 0; i < 7; i++) {
      back.setUTCDate(back.getUTCDate() + 1);
      if (!closed.has(back.getUTCDay())) break;
    }
  }
  const description = [
    `Ready to collect at ${clockText(ready)}${day ? ` on ${dayText(day)}` : ""}${alt != null ? `, or ${clockText(alt)} if you'd prefer` : ""}.`,
    back ? `Please bring everything back on ${dayText(back)}.` : "Please bring everything back the next day we're open.",
  ].join(" ");
  return { ready, alt, before, returnDate: back ? back.toISOString().slice(0, 10) : null, description, notes };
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
    if (so) add({ ...cup, unit_price: so.unit_price, unit: null }, so.quantity, "small_order", so.description, so.name);
  }

  // Lines the package adds by itself: per person (from the people, or worked back from the serves) or once per job
  const people = input.people != null && Number(input.people) > 0 ? whole(Number(input.people)) : peopleForServes(serves, rules.per_serve?.per_person);
  for (const x of rules.extras ?? []) {
    const s = need(x.service_id, "extra");
    const q = x.per === "person" ? people : 1;
    if (q <= 0) continue;
    lines.push({ service_id: s.id, name: s.name, description: s.description, quantity: q, unit: s.unit, unit_price: s.unit_price,
      tax_rate: s.tax_rate, line_total: money(q * s.unit_price), kind: "extra", ...(x.optional ? { optional: true } : {}) });
  }
  if (rules.pickup) {
    const p = pickupPlan(rules.pickup, input.date, input.start_minutes, input.ready_before);
    lines.push({ service_id: "", name: "Pickup & return", description: p.description, quantity: 1, unit: null, unit_price: 0, tax_rate: 0, line_total: 0, kind: "pickup" });
    notes.push(...p.notes);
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
  if (!rules.hire && !rules.delivery && !rules.staff && !rules.per_serve && !(rules.extras ?? []).length) out.push("A package needs at least one priced part.");
  for (const x of rules.extras ?? []) {
    if (!x || !serviceIds.has(x.service_id)) out.push("Choose a service for each extra line.");
    else if (x.per !== "person" && x.per !== "job") out.push("Each extra line is per person or once per job.");
  }
  const pp = rules.per_serve?.per_person;
  if (pp != null && (!(Number(pp) > 0) || Number(pp) > 20)) out.push("Serves per person must be more than 0 and at most 20.");
  const pk = rules.pickup;
  if (pk) {
    if ((pk.ready_before ?? []).some((x) => !Number.isFinite(Number(x)) || Number(x) < 0 || Number(x) > 600)) out.push("Pickup times before the start must be between 0 and 600 minutes.");
    if (pk.earliest && minsOf(pk.earliest) == null) out.push("The earliest pickup must be a time like 07:30.");
    if ((pk.closed_days ?? []).some((x) => !Number.isInteger(x) || x < 0 || x > 6)) out.push("Closed days must be days of the week.");
  }
  const s = rules.staff;
  if (s) {
    for (const [k, v, max] of [["setup minutes", s.setup_minutes, 600], ["pack-down minutes", s.packdown_minutes, 600], ["minimum hours", s.min_hours, 24], ["minimum for extra staff", s.min_hours_extra, 24], ["included hours", s.included_hours, 24]] as const) {
      if (v != null && (!Number.isFinite(v) || v < 0 || v > max)) out.push(`Staff ${k} must be between 0 and ${max}.`);
    }
  }
  const so = rules.per_serve?.small_order;
  if (so && (!(Number(so.unit_price) > 0) || !(Number(so.min_spend) > 0))) out.push("Small-order rate needs the higher price per serve and the minimum spend.");
  const x = rules.extra_staff;
  if (x && (!(x.serves_over >= 0) || !(x.max_service_hours > 0))) out.push("Second-staff rule needs a number of serves and a number of hours.");
  return out;
}
