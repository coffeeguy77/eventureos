import { priceJob, smallOrderLine, servesCost, roundUpServes, flatBand, type PricedService, type PackageRules } from "./engine";
const S = (id: string, price: number, unit = "each"): PricedService => ({ id, code: id, name: id, description: null, unit, unit_price: price, tax_rate: 10 });
const services = [S("CartHire", 400), S("CartSetup", 250), S("BaristaHire", 75, "hour"), S("CartCoffee", 3, "cup"), S("VanHire", 400), S("VanCoffee", 5, "cup")];
const extra = { serves_over: 100, max_service_hours: 3 };
const cart: PackageRules = { hire: { service_id: "CartHire" }, delivery: { service_id: "CartSetup" },
  staff: { service_id: "BaristaHire", setup_minutes: 30, min_hours: 3, round_to_hours: 0.5, label: "barista" }, per_serve: { service_id: "CartCoffee" }, extra_staff: extra };
const van: PackageRules = { hire: { service_id: "VanHire" },
  staff: { service_id: "BaristaHire", included_hours: 1, included_applies_to: "first", round_to_hours: 0.5, label: "barista" }, per_serve: { service_id: "VanCoffee" }, extra_staff: extra };
let fail = 0;
const eq = (name: string, got: unknown, want: unknown) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fail++; console.log(ok ? "ok  " : "FAIL", name, ok ? "" : `got ${JSON.stringify(got)} want ${JSON.stringify(want)}`); };

// User's van example: 1 hr, 100 coffees = $440 hire + $550 coffee (inc GST)
let r = priceJob(van, services, { start_minutes: 600, end_minutes: 660, serves: 100, staff_count: 1 });
eq("van 1h subtotal", r.subtotal, 900); eq("van 1h total", r.total, 990); eq("van 1h no staff line", r.lines.some((l) => l.kind === "staff"), false);
// Van 3 h: 2 paid hours
r = priceJob(van, services, { start_minutes: 600, end_minutes: 780, serves: 100, staff_count: 1 });
eq("van 3h staff hrs", r.paid_staff_hours, 2);
// User's cart example: hire + delivery + 3 hrs barista + 100 × $3
r = priceJob(cart, services, { start_minutes: 600, end_minutes: 750, serves: 100, staff_count: 1 });
eq("cart 2.5h subtotal", r.subtotal, 400 + 250 + 225 + 300); eq("cart total inc GST", r.total, 1292.5);
// Short cart job hits the 3 h minimum
r = priceJob(cart, services, { start_minutes: 600, end_minutes: 660, serves: 50, staff_count: 1 });
eq("cart min 3h", r.paid_staff_hours, 3);
// NPC: 8–11am, 200 coffees → 2 baristas suggested; 2 × 3.5 h
r = priceJob(cart, services, { start_minutes: 480, end_minutes: 660, serves: 200, staff_count: 1 });
eq("npc suggests 2", r.suggested_staff, 2); eq("npc note", r.notes.length, 1);
r = priceJob(cart, services, { start_minutes: 480, end_minutes: 660, serves: 200, staff_count: 2 });
eq("npc 2 baristas hrs", r.paid_staff_hours, 7); eq("npc subtotal", r.subtotal, 400 + 250 + 525 + 600);
// All-day 200 coffees → 1 barista fine
r = priceJob(cart, services, { start_minutes: 480, end_minutes: 960, serves: 200, staff_count: 1 });
eq("all day 1 barista", r.suggested_staff, 1); eq("all day hrs", r.paid_staff_hours, 8.5);
// Rounding up to half hours: 3h40 service + 30 min = 4h10 → 4.5
r = priceJob(cart, services, { start_minutes: 600, end_minutes: 820, serves: 0, staff_count: 1 });
eq("cart 4h10 → 4.5h", r.paid_staff_hours, 4.5);

// Equipment-only daily hire (DIY): days × daily rate, delivery optional, free pickup line when off
const eqSvcs = [...services, S("EquipHire", 100, "day"), S("EquipDelivery", 250)];
const equip: PackageRules = { hire: { service_id: "EquipHire" }, delivery: { service_id: "EquipDelivery", no_delivery_label: "Free pickup & return" } };
r = priceJob(equip, eqSvcs, { start_minutes: 0, end_minutes: 0, serves: 0, staff_count: 0, days: 3, include_delivery: true });
eq("equip 3 days qty", r.lines[0].quantity, 3); eq("equip 3 days + delivery", r.subtotal, 550);
r = priceJob(equip, eqSvcs, { start_minutes: 0, end_minutes: 0, serves: 0, staff_count: 0, days: 3, include_delivery: false });
eq("equip pickup line", r.lines.map((l) => [l.name, l.line_total]), [["EquipHire", 300], ["Free pickup & return", 0]]);
eq("equip pickup total", r.total, 330);
r = priceJob(equip, eqSvcs, { start_minutes: 0, end_minutes: 0, serves: 0, staff_count: 0, days: 2, include_delivery: false, offer_delivery: true });
eq("customer choice lines", r.lines.map((l) => [l.name, l.line_total, !!l.optional]), [["EquipHire", 200, false], ["Free pickup & return", 0, false], ["EquipDelivery", 250, true]]);
eq("customer choice total excludes optional", r.total, 220);
// Non-daily hire ignores days
r = priceJob(cart, services, { start_minutes: 600, end_minutes: 780, serves: 0, staff_count: 1, days: 3 });
eq("cart hire stays 1", r.lines[0].quantity, 1);

// Small-order coffee rate: $5 a cup until $300, then $300 flat to 100 cups, then $3 each (list $3)
const small: PackageRules = { ...cart, per_serve: { service_id: "CartCoffee", small_order: { unit_price: 5, min_spend: 300 } } };
const cups = (n: number) => { const x = priceJob(small, services, { start_minutes: 600, end_minutes: 780, serves: n, staff_count: 1 }).lines.filter((l) => l.kind === "per_serve" || l.kind === "small_order"); return Math.round(x.reduce((a, l) => a + l.line_total, 0) * 100) / 100; };
eq("small 1 cup", cups(1), 5); eq("small 20 cups", cups(20), 100); eq("small 60 cups", cups(60), 300); eq("small 61 cups", cups(61), 300);
eq("small 80 cups", cups(80), 300); eq("small 99 cups", cups(99), 300); eq("small 100 cups", cups(100), 300); eq("small 101 cups", cups(101), 303); eq("small 150 cups", cups(150), 450);
const rule = small.per_serve!.small_order!;
eq("line 20", smallOrderLine(20, rule, 3, "coffees"), { quantity: 1, unit_price: 40, name: "Small order rate (20 coffees at $5 each)", description: "Coffees are $5 each up to 60. From 61 to 100 it's a flat $300, and from 100 they're $3 each." });
eq("line 70 name", smallOrderLine(70, rule, 3, "coffees")?.name, "Minimum spend on coffees ($300)");
eq("line 70 amount", smallOrderLine(70, rule, 3, "coffees")?.unit_price, 90);
eq("no small line at 100", smallOrderLine(100, rule, 3), null);
eq("cost 61", servesCost(61, rule, 3), 300); eq("cost 0", servesCost(0, rule, 3), 0);
eq("round 60", roundUpServes(60, rule, 3), 60); eq("round 61", roundUpServes(61, rule, 3), 100); eq("round 99", roundUpServes(99, rule, 3), 100); eq("round 120", roundUpServes(120, rule, 3), 120); eq("round 20", roundUpServes(20, rule, 3), 20);
eq("flat band", flatBand(rule, 3), { from: 61, to: 100 });
// No rule (van short hire at $5): straight per cup
eq("van 20", servesCost(20, null, 5), 100); eq("van 150", servesCost(150, null, 5), 750);
// A rule whose higher price isn't above the list price does nothing
eq("rule below list", servesCost(20, { unit_price: 5, min_spend: 300 }, 5), 100);
if (fail) { console.error(`${fail} failed`); process.exit(1); }
