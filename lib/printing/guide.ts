/**
 * The sign price guide (pure): what each price is "per", how a line is priced, and checks on the imported rows.
 * Money is integer cents throughout; GST (10%) is worked out once on the total, never per line.
 */

/** What a price is charged per, from the guide's unit. Examples are reference totals — never sold as items. */
export type UnitKind = "each" | "area" | "person_hour" | "hour" | "example";
export function unitKind(unit: string): UnitKind {
  const u = unit.trim().toLowerCase();
  if (u === "job example") return "example";
  if (u === "m2" || u === "m²" || u === "sqm") return "area";
  if (u === "person-hour" || u === "person hour") return "person_hour";
  if (u === "hour") return "hour";
  return "each";
}
/** How the quantity reads for this unit ("3 sets of 2", "12 letters"). */
export function unitLabel(unit: string, qty: number): string {
  const u = unit.trim();
  if (qty === 1) return u;
  if (/^set of \d+$/i.test(u)) return u.replace(/^set/i, "sets");
  if (/^(each|each installed|transfer only|package component|per print|per shirt)$/i.test(u)) return u;
  if (/^(letter|batch|job|hour)$/i.test(u)) return `${u}${u.endsWith("h") ? "es" : "s"}`;
  return u;
}

export interface GuideItem { ref: string; category: string; product: string; variant: string | null; unit: string; price_cents: number | null; minimum_cents: number | null }
export interface GuideInput { qty: number; widthMm?: number; heightMm?: number; people?: number; hours?: number }
export type GuideLine = { ok: true; description: string; amount_cents: number; minimumApplied: boolean; measure: string } | { ok: false; error: string };

const fmtM2 = (mm2: number) => (mm2 / 1e6).toFixed(2).replace(/\.?0+$/, "");
export const centsToDollars = (c: number) => (c / 100).toFixed(2);

/** Price one line from the guide. No interpolation: the row's own price × the quantity (and area / hours), or the row's minimum when that's higher. */
export function priceGuideLine(i: GuideItem, input: GuideInput): GuideLine {
  const kind = unitKind(i.unit);
  if (kind === "example") return { ok: false, error: "This is a worked example in the price guide, not something to sell — price the parts instead." };
  if (i.price_cents == null) return { ok: false, error: "No price for this yet — quote it by hand." };
  const qty = Math.round(Number(input.qty));
  if (!Number.isFinite(qty) || qty < 1 || qty > 100_000) return { ok: false, error: "Enter how many (1 or more)." };
  let amount: number, measure: string;
  if (kind === "area") {
    const w = Math.round(Number(input.widthMm)), h = Math.round(Number(input.heightMm));
    if (!(w > 0 && h > 0 && w <= 100_000 && h <= 100_000)) return { ok: false, error: "Enter the width and height in millimetres." };
    const mm2 = w * h * qty;                                   // net area, exact integer mm²
    amount = Math.round((mm2 * i.price_cents) / 1e6);           // cents per m² × m², rounded once
    measure = `${qty} × ${w} × ${h} mm = ${fmtM2(mm2)} m²`;
  } else if (kind === "person_hour") {
    const p = Number(input.people ?? 1), hrs = Number(input.hours);
    if (!(p >= 1 && p <= 50 && Number.isInteger(p))) return { ok: false, error: "Enter how many people." };
    if (!(hrs > 0 && hrs <= 500)) return { ok: false, error: "Enter the hours." };
    const quarterHours = Math.round(hrs * 4);                  // hours in quarter-hour steps
    amount = Math.round((p * quarterHours * i.price_cents) / 4);
    const ph = (p * quarterHours) / 4;
    measure = `${p} ${p === 1 ? "person" : "people"} × ${quarterHours / 4} h = ${ph} person-hour${ph === 1 ? "" : "s"}`;
  } else if (kind === "hour") {
    const hrs = Number(input.hours ?? input.qty);
    if (!(hrs > 0 && hrs <= 500)) return { ok: false, error: "Enter the hours." };
    const quarterHours = Math.round(hrs * 4);
    amount = Math.round((quarterHours * i.price_cents) / 4);
    measure = `${quarterHours / 4} h`;
  } else {
    amount = qty * i.price_cents;
    measure = `${qty} × ${unitLabel(i.unit, 1)}`;
  }
  const min = i.minimum_cents ?? 0;
  const minimumApplied = min > 0 && amount < min;
  if (minimumApplied) amount = min;
  const name = [i.product, i.variant].filter(Boolean).join(" — ");
  return { ok: true, amount_cents: amount, minimumApplied, measure, description: `${name} (${measure}${minimumApplied ? ", minimum charge" : ""})` };
}

/** GST on an ex-GST total in cents (rounded once, half up). */
export const gstCents = (exCents: number, pct = 10) => Math.round((exCents * pct) / 100);

export interface RawRow { id: string; category: string; product: string; variant?: string | null; unit: string; price_2023?: number | null; uplift_pct?: number | null; price_2026_ex_gst?: number | null; minimum_2026_ex_gst?: number | null; minimum_2023?: number | null; cost_ex_gst?: number | null; source_page?: number | null }

const cents = (v: unknown): number | null => { if (v === null || v === undefined || v === "") return null; const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null; };

/** Checks on the imported rows: tiers that break the pattern, duplicate sizes, ambiguous units, examples. Returns ref → reason. */
export function importFlags(rows: RawRow[]): Map<string, string> {
  const out = new Map<string, string>();
  const add = (ref: string, why: string) => out.set(ref, out.has(ref) ? `${out.get(ref)}; ${why}` : why);
  // quantity tiers ("size | 100" …) where a bigger tier costs MORE per item than a smaller one
  const tiers = new Map<string, { ref: string; q: number; p: number }[]>();
  for (const r of rows) {
    const parts = (r.variant ?? "").split("|").map((s) => s.trim());
    const q = Number(parts[parts.length - 1]);
    if (parts.length >= 2 && Number.isInteger(q) && q > 1 && r.price_2026_ex_gst != null) {
      const k = `${r.category}|${r.product}|${parts.slice(0, -1).join("|")}`;
      // a batch price is for the whole batch — compare what each one costs
      const each = /^batch$/i.test(r.unit.trim()) ? Number(r.price_2026_ex_gst) / q : Number(r.price_2026_ex_gst);
      tiers.set(k, [...(tiers.get(k) ?? []), { ref: r.id, q, p: each }]);
    }
  }
  for (const list of tiers.values()) {
    list.sort((a, b) => a.q - b.q);
    for (let k = 1; k < list.length; k++) if (list[k].p > list[k - 1].p) add(list[k].ref, `the ${list[k].q} tier costs more each than the ${list[k - 1].q} tier — check the source`);
  }
  // the same size listed twice for one product (e.g. row 1 / row 3 variants)
  const sizes = new Map<string, Set<string>>();
  for (const r of rows) {
    const size = /(\d+\s*x\s*\d+)/i.exec(r.variant ?? "")?.[1]?.replace(/\s+/g, "");
    if (!size) continue;
    const k = `${r.category}|${r.product}|${size}`;
    const label = (r.variant ?? "").split("|")[0].trim();
    sizes.set(k, (sizes.get(k) ?? new Set()).add(label));
  }
  // …only when nothing but a letter or "row N" tells them apart (Stock / Custom low / Custom high are real options)
  const bare = (label: string) => /^([a-z]|row \d+)?$/i.test(label.replace(/\d+\s*x\s*\d+(\s*mm)?/i, "").trim());
  for (const r of rows) {
    const size = /(\d+\s*x\s*\d+)/i.exec(r.variant ?? "")?.[1]?.replace(/\s+/g, "");
    const labels = size ? sizes.get(`${r.category}|${r.product}|${size}`) : undefined;
    if (size && labels && labels.size > 1 && [...labels].every(bare)) add(r.id, `the ${size} size appears more than once for ${r.product} — confirm which is which`);
  }
  for (const r of rows) {
    if (/magnet/i.test(r.product) && /set of/i.test(r.unit)) add(r.id, "magnets: confirm whether the price is for the set or for each magnet");
    if (unitKind(r.unit) === "example") add(r.id, "worked example only — never sold as an item");
    if (r.price_2026_ex_gst == null) add(r.id, "no price supplied");
  }
  return out;
}

/** An imported row as stored (cents). The selling price starts as the proposed 2026 price; nothing is interpolated. */
export function importRow(r: RawRow, position: number, flags: Map<string, string>) {
  return {
    ref: r.id, category: r.category.trim(), product: r.product.trim(), variant: (r.variant ?? "").trim() || null, unit: r.unit.trim(),
    price_cents: cents(r.price_2026_ex_gst), price_2023_cents: cents(r.price_2023), price_2026_cents: cents(r.price_2026_ex_gst),
    uplift_pct: r.uplift_pct ?? null, minimum_cents: cents(r.minimum_2026_ex_gst), cost_cents: cents(r.cost_ex_gst), source_page: r.source_page ?? null,
    enabled: false, reviewed: false, flag: flags.get(r.id) ?? null, raw: r, position,
  };
}
