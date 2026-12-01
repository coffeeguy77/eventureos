import { test } from "node:test";
import assert from "node:assert/strict";
import { gstCents, importFlags, importRow, priceGuideLine, unitKind, type GuideItem, type RawRow } from "./guide";

const item = (p: Partial<GuideItem>): GuideItem => ({ ref: "WC-1", category: "C", product: "Thing", variant: null, unit: "each", price_cents: 1000, minimum_cents: null, ...p });

test("units", () => {
  assert.equal(unitKind("m2"), "area");
  assert.equal(unitKind("person-hour"), "person_hour");
  assert.equal(unitKind("job example"), "example");
  assert.equal(unitKind("set of 2"), "each");
});

test("the spec's example: 2 panels 2400×1200 = 5.76 m²; 2 installers × 2 h at $137.50 = $550", () => {
  const a = priceGuideLine(item({ unit: "m2", price_cents: 10000 }), { qty: 2, widthMm: 2400, heightMm: 1200 });
  assert.ok(a.ok); if (a.ok) { assert.equal(a.amount_cents, 57600); assert.match(a.measure, /5\.76 m²/); }
  const b = priceGuideLine(item({ unit: "person-hour", price_cents: 13750 }), { qty: 1, people: 2, hours: 2 });
  assert.ok(b.ok); if (b.ok) { assert.equal(b.amount_cents, 55000); assert.match(b.measure, /4 person-hours/); }
});

test("each × quantity, minimums, no example sales, no price = quote by hand", () => {
  const a = priceGuideLine(item({ price_cents: 1403 }), { qty: 3 });
  assert.ok(a.ok && a.amount_cents === 4209);
  const m = priceGuideLine(item({ price_cents: 500, minimum_cents: 5000 }), { qty: 2 });
  assert.ok(m.ok && m.amount_cents === 5000 && m.minimumApplied);
  assert.equal(priceGuideLine(item({ unit: "job example" }), { qty: 1 }).ok, false);
  assert.equal(priceGuideLine(item({ price_cents: null }), { qty: 1 }).ok, false);
  assert.equal(priceGuideLine(item({}), { qty: 0 }).ok, false);
});

test("rounding is once, on cents; GST separately", () => {
  const a = priceGuideLine(item({ unit: "m2", price_cents: 3333 }), { qty: 1, widthMm: 1000, heightMm: 333 });
  assert.ok(a.ok && a.amount_cents === 1110);   // 0.333 m² × 3333c = 1109.889 → 1110
  assert.equal(gstCents(55000), 5500);
  assert.equal(gstCents(1005), 101);             // 100.5 → 101 (half up)
});

test("import checks flag the odd tier, duplicate sizes and magnet units; stores cents", () => {
  const rows: RawRow[] = [
    { id: "A1", category: "Stickers", product: "Domed badges", variant: "50x50 | 250", unit: "each", price_2023: 3.66, price_2026_ex_gst: 4.39 },
    { id: "A2", category: "Stickers", product: "Domed badges", variant: "50x50 | 500", unit: "each", price_2023: 14.61, price_2026_ex_gst: 17.53 },
    { id: "A3", category: "Stickers", product: "Domed badges", variant: "50x50 | 1000", unit: "each", price_2023: 2.94, price_2026_ex_gst: 3.53 },
    { id: "B1", category: "Engraving", product: "Aluminium nameplates", variant: "100x25 row 1 | 100", unit: "each", price_2026_ex_gst: 11.16 },
    { id: "B2", category: "Engraving", product: "Aluminium nameplates", variant: "100x25 row 3 | 100", unit: "each", price_2026_ex_gst: 14.53 },
    { id: "C1", category: "Vehicle signage", product: "Magnets", variant: "600x200 | Set", unit: "set of 2", price_2026_ex_gst: 117.6 },
    { id: "E1", category: "Stickers", product: "Monomeric", variant: "90x55 | 100", unit: "batch", price_2026_ex_gst: 142.6 },
    { id: "E2", category: "Stickers", product: "Monomeric", variant: "90x55 | 250", unit: "batch", price_2026_ex_gst: 220.8 },
    { id: "F1", category: "Safety signage", product: "Braille Acrylic", variant: "Stock 235x180", unit: "each", price_2026_ex_gst: 100.8 },
    { id: "F2", category: "Safety signage", product: "Braille Acrylic", variant: "Custom 235x180 low", unit: "each", price_2026_ex_gst: 190.8 },
    { id: "D1", category: "Installation", product: "Example", variant: null, unit: "job example", price_2026_ex_gst: 900 },
  ];
  const f = importFlags(rows);
  assert.match(f.get("A2") ?? "", /500 tier/);
  assert.equal(f.has("A3"), false);
  assert.match(f.get("B1") ?? "", /more than once/);
  assert.match(f.get("C1") ?? "", /magnets/);
  assert.match(f.get("D1") ?? "", /example/);
  assert.equal(f.has("E2"), false);
  assert.equal(f.has("F1"), false);   // Stock vs Custom are real options, not a duplicate   // a bigger batch costs more in total but less each
  const r = importRow(rows[1], 0, f);
  assert.equal(r.price_cents, 1753); assert.equal(r.price_2023_cents, 1461); assert.equal(r.enabled, false); assert.equal(r.reviewed, false);
});
