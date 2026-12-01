import { test } from "node:test";
import assert from "node:assert/strict";
import { basketTotals, packageComponents, parts, quoteProduct, rollLayout, tieredChoices, type Price, type PriceBook, type ProductDef } from "./engines";

const P = (key: string, o: Partial<Price>): Price => ({ key, label: key, unit: "each", variant: null, retail_cents: null, minimum_cents: null, reviewed: true, meta: {}, ...o });
const book = (...ps: Price[]): PriceBook => new Map(ps.map((p) => [p.key, p]));
const roll = book(
  P("roll:print_lm", { retail_cents: 12000 }), P("roll:setup", { retail_cents: 4000 }),
  P("roll:cut_first", { retail_cents: 5000 }), P("roll:cut_lm", { retail_cents: 2000 }), P("roll:width", { meta: { width_m: 1.2 } }),
  P("lam", { retail_cents: 1000, reviewed: false }),
);
const vinyl: ProductDef = { name: "Monomeric vinyl", engine: "roll", quote_mode: "instant", config: {}, options: [
  { kind: "cutting", slug: "contour", name: "Contour cut", price_key: null, per: "job" },
  { kind: "finish", slug: "laminate", name: "Gloss laminate", price_key: "lam", per: "lm" },
] };

test("roll: matches today's printing maths ($120/m, $40 setup, cutting $50 + $20/m)", () => {
  // 3 m long print, 1 m wide → 3 lineal m = 360 + 40 setup; cut 50 + 2×20
  const q = quoteProduct(vinyl, { width_mm: 1000, height_mm: 3000, qty: 1, options: ["contour"] }, roll);
  assert.equal(q.mode, "instant");
  assert.equal(q.ex_cents, 36000 + 4000 + 5000 + 4000);
  assert.equal(q.gst_cents, 4900); assert.equal(q.total_cents, 53900);
});
test("roll: turned to fit, split into panels when wider than the roll", () => {
  assert.deepEqual(rollLayout(3000, 1000, 1, 1.2), { metres: 3, panels: 1 });   // turned
  assert.deepEqual(rollLayout(2000, 3000, 1, 1.2), { metres: 6, panels: 2 });   // 2 panels of 3 m
  assert.deepEqual(rollLayout(1200, 600, 2, 1.2), { metres: 2.4, panels: 1 });
});
test("an unchecked option price is never quoted: it becomes 'we'll confirm' and the quote an estimate", () => {
  const q = quoteProduct(vinyl, { width_mm: 1000, height_mm: 1000, qty: 1, options: ["laminate"] }, roll);
  assert.equal(q.mode, "estimate");
  assert.ok(q.pending.some((p) => /Gloss laminate/.test(p)));
  assert.equal(q.ex_cents, 12000 + 4000);
});
test("nothing priced → manual; size missing → error", () => {
  const unpriced = book(P("roll:print_lm", { retail_cents: 12000, reviewed: false }));
  assert.equal(quoteProduct(vinyl, { width_mm: 100, height_mm: 100 }, unpriced).mode, "manual");
  assert.ok(quoteProduct(vinyl, { qty: 1 }, roll).errors.length);
  assert.equal(quoteProduct({ ...vinyl, quote_mode: "manual" }, { width_mm: 100, height_mm: 100 }, roll).mode, "manual");
});

const letters = book(
  P("WC-1", { unit: "letter", variant: "50 mm | 3 mm", retail_cents: 1320, meta: { category: "Lettering", product: "MDF letters" } }),
  P("WC-2", { unit: "letter", variant: "50 mm | 6 mm", retail_cents: 1500, meta: { category: "Lettering", product: "MDF letters" } }),
  P("WC-3", { unit: "letter", variant: "75 mm | 3 mm", retail_cents: 1700, meta: { category: "Lettering", product: "MDF letters" }, reviewed: false }),
);
const mdf: ProductDef = { name: "MDF letters", engine: "tiered", quote_mode: "instant", config: { items: [{ category: "Lettering", product: "MDF letters" }], dims: ["Letter height", "Thickness"] }, options: [] };
test("tiered: choices come from the price list; price × quantity; unchecked rows → we'll confirm", () => {
  assert.deepEqual(tieredChoices(mdf.config as never, letters), [{ label: "Letter height", values: ["50 mm", "75 mm"] }, { label: "Thickness", values: ["3 mm", "6 mm"] }]);
  const q = quoteProduct(mdf, { qty: 12, choices: { "Letter height": "50 mm", Thickness: "6 mm" } }, letters);
  assert.equal(q.mode, "instant"); assert.equal(q.ex_cents, 12 * 1500);
  assert.equal(quoteProduct(mdf, { qty: 2, choices: { "Letter height": "75 mm", Thickness: "3 mm" } }, letters).mode, "manual");
  assert.match(quoteProduct(mdf, { qty: 2, choices: { "Letter height": "50 mm" } }, letters).errors[0], /thickness/);
});

const stickers = book(...[["100", 343], ["250", 300], ["500", 250]].map(([t, c], i) => P(`S${i}`, { variant: `60x60 | ${t}`, retail_cents: Number(c), meta: { category: "Stickers", product: "Screen print 1 colour" } })));
const sp: ProductDef = { name: "Screen printed stickers", engine: "tiered", quote_mode: "instant", config: { items: [{ category: "Stickers", product: "Screen print 1 colour" }], dims: ["Size", "Quantity"], qty: { dim: 1, kind: "min" } }, options: [] };
test("quantity tiers: the best tier for the quantity, with the minimum order", () => {
  assert.equal(quoteProduct(sp, { qty: 300, choices: { Size: "60x60" } }, stickers).ex_cents, 300 * 300);
  const small = quoteProduct(sp, { qty: 40, choices: { Size: "60x60" } }, stickers);
  assert.equal(small.ex_cents, 100 * 343); assert.match(small.notes[0], /Minimum order is 100/);
});

const wraps = book(
  P("C1", { unit: "package component", variant: "Design average", retail_cents: 36000, meta: { category: "Vehicle signage", product: "Car wrap" } }),
  P("C2", { unit: "package component", variant: "Design upper", retail_cents: 52800, meta: { category: "Vehicle signage", product: "Car wrap" } }),
  P("C3", { unit: "package component", variant: "Print laminate average", retail_cents: 240000, meta: { category: "Vehicle signage", product: "Car wrap" } }),
  P("C4", { unit: "package component", variant: "Print laminate upper", retail_cents: 296400, meta: { category: "Vehicle signage", product: "Car wrap" } }),
);
const car: ProductDef = { name: "Car wrap", engine: "package", quote_mode: "estimate", config: { items: [{ category: "Vehicle signage", product: "Car wrap" }] }, options: [] };
test("packages: average/upper pairs become one part with a range", () => {
  assert.deepEqual(packageComponents(car.config as never, wraps).map((c) => c.name), ["Design", "Print laminate"]);
  const q = quoteProduct(car, { components: ["Design", "Print laminate"] }, wraps);
  assert.equal(q.mode, "estimate"); assert.equal(q.low_cents, 276000); assert.equal(q.high_cents, 349200);
  assert.deepEqual(parts("Custom 235x180 low"), { parts: ["Custom 235x180"], end: "low" });
});

const p3 = book(P("m3d:prusa-mk4:hour", { retail_cents: 800, minimum_cents: 2500 }), P("fil:pla:kg", { retail_cents: 6000 }), P("m3d:prusa-mk4:setup", { retail_cents: 500 }));
const print: ProductDef = { name: "3D printing", engine: "print3d", quote_mode: "instant", config: {}, options: [] };
test("3D: machine time + grams of filament + setup, minimum; unchecked printer → estimate", () => {
  const q = quoteProduct(print, { qty: 2, slice: { machine: "prusa-mk4", material: "pla", print_seconds: 3 * 3600, grams: 50, validated: true } }, p3);
  assert.equal(q.mode, "instant"); assert.equal(q.ex_cents, 2 * 3 * 800 + 2 * 50 * 6 + 500);
  const tiny = quoteProduct(print, { qty: 1, slice: { machine: "prusa-mk4", material: "pla", print_seconds: 600, grams: 5, validated: false } }, p3);
  assert.equal(tiny.ex_cents, 2500); assert.equal(tiny.mode, "estimate");
});
test("basket: totals add up and the loosest mode wins", () => {
  const b = basketTotals([{ mode: "instant", ex_cents: 1000, low_cents: 1000, high_cents: 1000 }, { mode: "estimate", ex_cents: 2000, low_cents: 1700, high_cents: 2300 }]);
  assert.deepEqual(b, { mode: "estimate", ex_cents: 3000, low_cents: 2700, high_cents: 3300, gst_cents: 300, total_cents: 3300 });
});
