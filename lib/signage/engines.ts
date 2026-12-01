/**
 * Signage pricing engines (pure — no database, no React). Every product names one engine; the engine reads the
 * product's settings and the published price book, and returns priced lines in cents, ex GST.
 *
 * Rules shared by every engine:
 * - A price is only ever used when a person has checked it (`reviewed`) and it has a retail price. Anything else
 *   becomes a "we'll confirm" line, never a guessed number.
 * - Ranges come from the data (an "average/upper" or "low/high" pair) or from the product being set to estimate.
 * - Minimum charges, then GST once on the total.
 */

export type Engine = "area" | "roll" | "tiered" | "package" | "print3d" | "manual";
export type QuoteMode = "instant" | "estimate" | "manual";

export interface Price {
  key: string; label: string; unit: string; variant: string | null;
  retail_cents: number | null; minimum_cents: number | null; reviewed: boolean;
  meta: Record<string, unknown>;
}
export type PriceBook = Map<string, Price>;

export interface OptionDef { kind: "material" | "finish" | "cutting" | "install" | "extra"; slug: string; name: string; price_key: string | null; per: "job" | "m2" | "lm" | "each" | "hour"; is_default?: boolean }

export interface TieredConfig {
  /** price list rows this product is sold from */
  items: { category: string; product: string; label?: string }[];
  /** names for the parts of a variant ("50 mm | 6 mm" → Letter height, Thickness). With several items, "Type" comes first. */
  dims: string[];
  /** a part that is a quantity tier, picked from the quantity: min = "100" means 100 or more; range = "1-99"; batch = sold in batches of N */
  qty?: { dim: number; kind: "min" | "range" | "batch" };
  qtyLabel?: string;
}
export interface PackageConfig { items: { category: string; product: string }[] }
export interface RollConfig { maxLengthM?: number }
export interface Print3dConfig { machines?: string[] }
export type ProductConfig = Partial<TieredConfig & PackageConfig & RollConfig & Print3dConfig> & Record<string, unknown>;

export interface ProductDef { name: string; engine: Engine; quote_mode: QuoteMode; config: ProductConfig; options: OptionDef[] }

export interface SliceInput { machine: string; material: string; print_seconds: number; grams: number; validated: boolean }
export interface Selection {
  width_mm?: number; height_mm?: number; qty?: number;
  /** tiered: chosen value per dimension label */
  choices?: Record<string, string>;
  /** chosen option slugs (materials, finishes, cutting, installation, extras) */
  options?: string[];
  /** package: chosen components */
  components?: string[];
  slice?: SliceInput | null;
}

export interface Line { label: string; cents: number; low?: number; high?: number; pending?: boolean }
export interface Quote {
  mode: QuoteMode;
  lines: Line[];
  /** best single figure, and the range when it's an estimate (ex GST) */
  ex_cents: number; low_cents: number; high_cents: number;
  gst_cents: number; total_cents: number;
  /** things that will be confirmed by a person (unpriced options, site checks) */
  pending: string[];
  notes: string[];
  /** why it can't be priced as chosen (missing size, etc.) */
  errors: string[];
}

const usable = (p: Price | undefined): p is Price & { retail_cents: number } => !!p && p.reviewed && p.retail_cents != null;
const pos = (n: unknown) => { const v = Number(n); return Number.isFinite(v) && v > 0 ? v : 0; };
const int = (n: unknown, d = 1) => { const v = Math.round(Number(n)); return Number.isFinite(v) && v >= 1 ? Math.min(v, 100_000) : d; };
export const fmtCents = (c: number) => `$${(c / 100).toLocaleString("en-AU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const RANGE = /\s+(average|upper|low|high)$/i;

/** Split a price list variant into its parts, and whether it's the low or high end of a pair. */
export function parts(variant: string | null): { parts: string[]; end: "low" | "high" | null } {
  const ps = (variant ?? "").split("|").map((s) => s.trim()).filter((s) => s !== "");
  let end: "low" | "high" | null = null;
  const out = ps.map((s) => {
    const m = RANGE.exec(s);
    if (!m) return s;
    end = /average|low/i.test(m[1]) ? "low" : "high";
    return s.replace(RANGE, "").trim();
  });
  return { parts: out, end };
}

function itemRows(book: PriceBook, items: { category: string; product: string; label?: string }[]) {
  const many = items.length > 1;
  const rows: { price: Price; parts: string[]; end: "low" | "high" | null }[] = [];
  for (const p of book.values()) {
    const it = items.find((i) => i.category === p.meta.category && i.product === p.meta.product);
    if (!it || /job example/i.test(p.unit)) continue;
    const v = parts(p.variant);
    rows.push({ price: p, parts: many ? [it.label ?? it.product, ...v.parts] : v.parts, end: v.end });
  }
  return rows;
}

const tierMin = (s: string) => { const n = Number(String(s).replace(/[^\d.]/g, "")); return Number.isFinite(n) ? n : NaN; };
function inRange(s: string, q: number) {
  const m = /^(\d+)\s*-\s*(\d+)$/.exec(s.trim());
  if (m) return q >= Number(m[1]) && q <= Number(m[2]);
  const plus = /^(\d+)\+$/.exec(s.trim());
  return plus ? q >= Number(plus[1]) : false;
}
const rangeLow = (s: string) => Number(/^(\d+)/.exec(s.trim())?.[1] ?? NaN);

/** The dimensions a customer picks for a tiered product (the quantity tier is picked for them from the quantity). */
export function tieredChoices(cfg: TieredConfig, book: PriceBook): { label: string; values: string[] }[] {
  const rows = itemRows(book, cfg.items);
  const labels = cfg.items.length > 1 ? ["Type", ...cfg.dims] : cfg.dims;
  const qd = cfg.qty ? cfg.qty.dim + (cfg.items.length > 1 ? 1 : 0) : -1;
  return labels.map((label, i) => ({ label, i })).filter(({ i }) => i !== qd || cfg.qty?.kind === "batch").map(({ label, i }) => {
    const vals: string[] = [];
    for (const r of rows) { const v = r.parts[i]; if (v && !vals.includes(v)) vals.push(v); }
    return { label, values: vals };
  }).filter((d) => d.values.length > 0);
}

function priceTiered(def: ProductDef, s: Selection, book: PriceBook, q: Quote) {
  const cfg = def.config as TieredConfig;
  if (!cfg.items?.length) { q.errors.push("This product isn't set up for pricing yet."); return; }
  const rows = itemRows(book, cfg.items);
  const labels = cfg.items.length > 1 ? ["Type", ...cfg.dims] : cfg.dims;
  const qd = cfg.qty ? cfg.qty.dim + (cfg.items.length > 1 ? 1 : 0) : -1;
  const qty = int(s.qty);
  const want = (i: number) => s.choices?.[labels[i]];
  // rows matching every chosen dimension other than an automatic quantity tier
  let match = rows.filter((r) => labels.every((_, i) => (i === qd && cfg.qty?.kind !== "batch") || !want(i) || r.parts[i] === want(i)));
  const missing = labels.filter((l, i) => (i !== qd || cfg.qty?.kind === "batch") && !want(i) && new Set(match.map((r) => r.parts[i])).size > 1);
  if (missing.length) { q.errors.push(`Choose the ${missing.join(" and ").toLowerCase()}.`); return; }
  let billQty = qty;
  if (cfg.qty && cfg.qty.kind !== "batch" && qd >= 0) {
    const tiers = [...new Set(match.map((r) => r.parts[qd]))];
    let tier: string | undefined;
    if (cfg.qty.kind === "range") {
      tier = tiers.find((t) => inRange(t, qty));
      if (!tier) {
        const sorted = tiers.slice().sort((a, b) => rangeLow(a) - rangeLow(b));
        if (sorted.length && qty < rangeLow(sorted[0])) { tier = sorted[0]; billQty = rangeLow(sorted[0]); q.notes.push(`Minimum order is ${billQty}.`); }
        else tier = sorted.at(-1);
      }
    } else {
      const sorted = tiers.slice().sort((a, b) => tierMin(a) - tierMin(b));
      tier = sorted.filter((t) => tierMin(t) <= qty).at(-1);
      if (!tier && sorted.length) { tier = sorted[0]; billQty = tierMin(sorted[0]); q.notes.push(`Minimum order is ${billQty}.`); }
    }
    match = match.filter((r) => r.parts[qd] === tier);
  }
  if (!match.length) { q.errors.push("That combination isn't available — try another size or option."); return; }
  const lo = match.find((r) => r.end !== "high") ?? match[0];
  const hi = match.find((r) => r.end === "high") ?? lo;
  const name = [def.name, ...labels.map((_, i) => (i === qd && cfg.qty?.kind !== "batch" ? null : lo.parts[i])).filter(Boolean)].join(" — ");
  if (!usable(lo.price) || !usable(hi.price)) { q.lines.push({ label: name, cents: 0, pending: true }); q.pending.push(`${name}: we'll confirm the price`); return; }
  const unit = lo.price.unit.trim().toLowerCase();
  const area = (pos(s.width_mm) * pos(s.height_mm) * qty) / 1e6;
  const calc = (p: Price & { retail_cents: number }) => {
    let c: number;
    if (unit === "m2") c = Math.round(area * p.retail_cents);
    else c = billQty * p.retail_cents;
    return p.minimum_cents && c < p.minimum_cents ? p.minimum_cents : c;
  };
  if (unit === "m2" && !(area > 0)) { q.errors.push("Enter the width and height."); return; }
  const a = calc(lo.price), b = calc(hi.price);
  const measure = unit === "m2" ? `${area.toFixed(2)} m²` : `${billQty} × ${lo.price.unit}`;
  q.lines.push({ label: `${name} (${measure})`, cents: a === b ? a : Math.round((a + b) / 2), ...(a !== b ? { low: a, high: b } : {}) });
}

/** Area-based tiers (e.g. print and cut by the m², cheaper per m² as the job gets bigger). */
function priceArea(def: ProductDef, s: Selection, book: PriceBook, q: Quote) {
  const cfg = def.config as TieredConfig;
  const w = pos(s.width_mm), h = pos(s.height_mm), qty = int(s.qty);
  if (!(w > 0 && h > 0)) { q.errors.push("Enter the width and height."); return; }
  const area = (w * h * qty) / 1e6;
  const rows = itemRows(book, cfg.items ?? []);
  const mat = s.choices?.[cfg.dims?.[0] ?? "Material"];
  const pick = rows.filter((r) => !mat || r.parts[0] === mat).find((r) => {
    const t = (r.parts[1] ?? "").replace(/\s*m2$/i, "").trim();
    if (t.startsWith("<")) return area < Number(t.slice(1));
    if (t.endsWith("+")) return area >= Number(t.slice(0, -1));
    const m = /^([\d.]+)\s*-\s*([\d.]+)$/.exec(t);
    return m ? area >= Number(m[1]) && area < Number(m[2]) : false;
  });
  if (!pick) { q.errors.push("Choose the material."); return; }
  const label = `${def.name} — ${pick.parts[0]} (${area.toFixed(2)} m²)`;
  if (!usable(pick.price)) { q.lines.push({ label, cents: 0, pending: true }); q.pending.push(`${def.name}: we'll confirm the price`); return; }
  let c = Math.round(area * pick.price.retail_cents);
  if (pick.price.minimum_cents && c < pick.price.minimum_cents) { c = pick.price.minimum_cents; q.notes.push("Minimum charge applied."); }
  q.lines.push({ label, cents: c });
}

/** Lineal metres on the roll: pieces laid along the roll, turned if that fits, split into panels when wider than the roll. */
export function rollLayout(widthMm: number, heightMm: number, qty: number, rollWidthM: number) {
  const roll = rollWidthM * 1000;
  const w = Math.min(widthMm, heightMm), l = Math.max(widthMm, heightMm);
  let panels = 1, lengthMm: number;
  if (w <= roll) lengthMm = l;                       // fits across the roll the narrow way
  else { panels = Math.ceil(w / roll); lengthMm = l * panels; }
  const metres = Math.round((lengthMm * qty) / 10) / 100;   // to the centimetre
  return { metres, panels };
}

function priceRoll(def: ProductDef, s: Selection, book: PriceBook, q: Quote) {
  const w = pos(s.width_mm), h = pos(s.height_mm), qty = int(s.qty);
  if (!(w > 0 && h > 0)) { q.errors.push("Enter the width and height."); return { metres: 0 }; }
  const rate = book.get("roll:print_lm"), setup = book.get("roll:setup"), widthP = book.get("roll:width");
  const rollW = Number(widthP?.meta.width_m ?? 1.2) || 1.2;
  const { metres, panels } = rollLayout(w, h, qty, rollW);
  if (panels > 1) q.notes.push(`Printed in ${panels} panels (the roll is ${rollW} m wide).`);
  if (!usable(rate)) { q.lines.push({ label: "Printing", cents: 0, pending: true }); q.pending.push("Printing: we'll confirm the price"); return { metres }; }
  q.lines.push({ label: `Printing — ${metres} lineal m at ${fmtCents(rate.retail_cents)}/m`, cents: Math.round(metres * rate.retail_cents) });
  if (usable(setup) && setup.retail_cents > 0) q.lines.push({ label: "Setup", cents: setup.retail_cents });
  return { metres };
}

function priceCutting(metres: number, book: PriceBook, q: Quote) {
  const first = book.get("roll:cut_first"), after = book.get("roll:cut_lm");
  if (!usable(first) || !usable(after)) { q.lines.push({ label: "Cutting", cents: 0, pending: true }); q.pending.push("Cutting: we'll confirm the price"); return; }
  q.lines.push({ label: "Cutting — first metre", cents: first.retail_cents });
  const more = Math.max(0, Math.round((metres - 1) * 100) / 100);
  if (more > 0) q.lines.push({ label: `Cutting — ${more} more m at ${fmtCents(after.retail_cents)}/m`, cents: Math.round(more * after.retail_cents) });
}

function pricePackage(def: ProductDef, s: Selection, book: PriceBook, q: Quote) {
  const comps = packageComponents(def.config as PackageConfig, book);
  const chosen = comps.filter((c) => s.components?.includes(c.name));
  if (!chosen.length) { q.errors.push("Tick what you need."); return; }
  for (const c of chosen) {
    if (!usable(c.low) || !usable(c.high)) { q.lines.push({ label: c.name, cents: 0, pending: true }); q.pending.push(`${c.name}: we'll confirm the price`); continue; }
    const a = c.low.retail_cents, b = c.high.retail_cents;
    q.lines.push({ label: c.name, cents: a === b ? a : Math.round((a + b) / 2), ...(a !== b ? { low: a, high: b } : {}) });
  }
}

/** The parts of a package (vehicle wraps): "Design average / Design upper" becomes one part, "Design", with a range. */
export function packageComponents(cfg: PackageConfig, book: PriceBook) {
  const rows = itemRows(book, cfg.items ?? []);
  const out: { name: string; low: Price; high: Price }[] = [];
  for (const r of rows) {
    const name = r.parts.join(" — ") || r.price.label;
    const have = out.find((o) => o.name === name);
    if (!have) out.push({ name, low: r.price, high: r.price });
    else if (r.end === "high") have.high = r.price; else have.low = r.price;
  }
  return out;
}

function price3d(def: ProductDef, s: Selection, book: PriceBook, q: Quote) {
  const sl = s.slice;
  if (!sl) { q.lines.push({ label: "3D printing", cents: 0, pending: true }); q.pending.push("We'll work out the price from your model and confirm it"); return; }
  const qty = int(s.qty);
  const hour = book.get(`m3d:${sl.machine}:hour`), setup = book.get(`m3d:${sl.machine}:setup`), fil = book.get(`fil:${sl.material}:kg`), finish = book.get("m3d:finish:part");
  const hrs = sl.print_seconds / 3600;
  const label = `Printing — ${qty} × ${hrs.toFixed(1)} h, ${sl.grams.toFixed(0)} g`;
  if (!usable(hour) || !usable(fil)) { q.lines.push({ label, cents: 0, pending: true }); q.pending.push("3D printing: we'll confirm the price"); return; }
  q.lines.push({ label: `Machine time — ${qty} × ${hrs.toFixed(2)} h at ${fmtCents(hour.retail_cents)}/h`, cents: Math.round(qty * hrs * hour.retail_cents) });
  q.lines.push({ label: `Material — ${qty} × ${sl.grams.toFixed(0)} g at ${fmtCents(fil.retail_cents)}/kg`, cents: Math.round((qty * sl.grams * fil.retail_cents) / 1000) });
  if (usable(setup) && setup.retail_cents > 0) q.lines.push({ label: "Setup", cents: setup.retail_cents });
  if (usable(finish) && finish.retail_cents > 0) q.lines.push({ label: `Finishing — ${qty} part${qty === 1 ? "" : "s"}`, cents: qty * finish.retail_cents });
  const min = hour.minimum_cents ?? 0;
  const sum = q.lines.reduce((a, l) => a + l.cents, 0);
  if (min > sum) { q.lines.push({ label: "Minimum charge top-up", cents: min - sum }); }
  if (!sl.validated) q.notes.push("Estimate until this printer's results have been checked against real prints.");
}

function priceOptions(def: ProductDef, s: Selection, book: PriceBook, q: Quote, metres: number) {
  const chosen = def.options.filter((o) => (s.options ?? []).includes(o.slug) && o.kind !== "material" && o.kind !== "cutting");
  const area = (pos(s.width_mm) * pos(s.height_mm) * int(s.qty)) / 1e6;
  for (const o of chosen) {
    if (!o.price_key) continue;                          // no extra charge
    const p = book.get(o.price_key);
    if (!usable(p) || o.per === "hour") { q.lines.push({ label: o.name, cents: 0, pending: true }); q.pending.push(`${o.name}: we'll confirm${o.kind === "install" ? " after a quick site check" : " the price"}`); continue; }
    const c = o.per === "m2" ? Math.round(area * p.retail_cents) : o.per === "lm" ? Math.round(metres * p.retail_cents) : o.per === "each" ? int(s.qty) * p.retail_cents : p.retail_cents;
    q.lines.push({ label: o.name, cents: p.minimum_cents && c < p.minimum_cents ? p.minimum_cents : c });
  }
}

/** Price one configured product. */
export function quoteProduct(def: ProductDef, s: Selection, book: PriceBook, opts: { gstPct?: number; estimatePct?: number } = {}): Quote {
  const q: Quote = { mode: def.quote_mode, lines: [], ex_cents: 0, low_cents: 0, high_cents: 0, gst_cents: 0, total_cents: 0, pending: [], notes: [], errors: [] };
  if (def.quote_mode === "manual" || def.engine === "manual") { q.mode = "manual"; q.pending.push("We'll prepare a quote for you"); return q; }
  let metres = 0;
  if (def.engine === "roll") {
    metres = priceRoll(def, s, book, q).metres;
    const cutting = def.options.find((o) => o.kind === "cutting" && (s.options ?? []).includes(o.slug));
    if (cutting && metres > 0 && !q.errors.length) priceCutting(metres, book, q);
  } else if (def.engine === "tiered") priceTiered(def, s, book, q);
  else if (def.engine === "area") priceArea(def, s, book, q);
  else if (def.engine === "package") pricePackage(def, s, book, q);
  else if (def.engine === "print3d") price3d(def, s, book, q);
  if (q.errors.length) { q.lines = []; return q; }
  priceOptions(def, s, book, q, metres);
  return finish(q, def.quote_mode, opts, s.slice ? !s.slice.validated : false);
}

/** Totals, ranges and the final mode. */
function finish(q: Quote, mode: QuoteMode, opts: { gstPct?: number; estimatePct?: number }, forceEstimate: boolean): Quote {
  const priced = q.lines.filter((l) => !l.pending);
  if (!priced.length) { q.mode = "manual"; return q; }
  const ex = priced.reduce((a, l) => a + l.cents, 0);
  let low = priced.reduce((a, l) => a + (l.low ?? l.cents), 0), high = priced.reduce((a, l) => a + (l.high ?? l.cents), 0);
  const ranged = low !== high;
  let m: QuoteMode = mode;
  if (ranged || q.pending.length || forceEstimate) m = "estimate";
  if (m === "estimate" && !ranged) {
    const pct = (opts.estimatePct ?? 15) / 100;
    low = Math.round(ex * (1 - pct)); high = Math.round(ex * (1 + pct));
  }
  const gstPct = opts.gstPct ?? 10;
  q.mode = m; q.ex_cents = ex; q.low_cents = m === "instant" ? ex : low; q.high_cents = m === "instant" ? ex : high;
  q.gst_cents = Math.round((ex * gstPct) / 100); q.total_cents = ex + q.gst_cents;
  return q;
}

/** Several products in one basket: the sum, the widest mode wins (manual > estimate > instant). */
export function basketTotals(quotes: Pick<Quote, "mode" | "ex_cents" | "low_cents" | "high_cents">[], gstPct = 10) {
  const ex = quotes.reduce((a, x) => a + x.ex_cents, 0);
  const low = quotes.reduce((a, x) => a + x.low_cents, 0), high = quotes.reduce((a, x) => a + x.high_cents, 0);
  const mode: QuoteMode = quotes.some((x) => x.mode === "manual") ? "manual" : quotes.some((x) => x.mode === "estimate") ? "estimate" : "instant";
  const gst = Math.round((ex * gstPct) / 100);
  return { mode, ex_cents: ex, low_cents: low, high_cents: high, gst_cents: gst, total_cents: ex + gst };
}
