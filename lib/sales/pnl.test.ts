import { test } from "node:test";
import assert from "node:assert/strict";
import { xeroIncomeTotal, cleanKeyword, countStart, keywordIncome, monthList, unitPnl, yearlyCost, yearlyPay } from "./pnl";

test("crew costs: annual and hourly shifts, with super", () => {
  assert.equal(yearlyPay({ role: "Chef", headcount: 1, pay_type: "annual", annual: 85000, hourly: null, hours_per_shift: null, shifts_per_week: null, weeks_per_year: null, super_pct: null }), 85000);
  // 2 baristas × $35 × 7 h × 5 shifts × 52 weeks
  assert.equal(yearlyPay({ role: "Barista", headcount: 2, pay_type: "hourly", annual: null, hourly: 35, hours_per_shift: 7, shifts_per_week: 5, weeks_per_year: 52, super_pct: null }), 2 * 35 * 7 * 5 * 52);
  assert.equal(yearlyCost({ role: "Chef", headcount: 1, pay_type: "annual", annual: 85000, hourly: null, hours_per_shift: null, shifts_per_week: null, weeks_per_year: null, super_pct: null }, 12), 95200);
});

test("months: last 12 ending this month", () => {
  const m = monthList("2026-11-18", 12);
  assert.equal(m.length, 12); assert.equal(m[0], "2025-12-01"); assert.equal(m[11], "2026-11-01");
});

test("P&L: sales less excluded categories, xero share, manual and wages", () => {
  const p = unitPnl({
    months: ["2026-10-01", "2026-11-01"], today: "2026-11-18",
    daily: [
      { location_id: "L1", day: "2026-10-05", category: "", sales: 1000, orders: 50 },
      { location_id: "L1", day: "2026-10-05", category: "Coffee beans", sales: 200, orders: 5 },
      { location_id: "L1", day: "2026-10-05", category: "Coffee", sales: 800, orders: 45 },
      { location_id: "L1", day: "2026-11-02", category: "", sales: 600, orders: 30 },
      { location_id: "L1", day: "2025-01-01", category: "", sales: 9999, orders: 1 },
    ],
    exclude: ["coffee beans"], superPct: 12,
    staff: [{ role: "Chef", headcount: 1, pay_type: "annual", annual: 12000, hourly: null, hours_per_shift: null, shifts_per_week: null, weeks_per_year: null, super_pct: 0 }],
    expenses: [
      { kind: "cogs", source: "xero", xero_contact_id: "S1", name: "Milk", share_pct: 50, annual: null },
      { kind: "overhead", source: "manual", xero_contact_id: null, name: "Rent", share_pct: 100, annual: 1200 },
    ],
    spend: [{ contact_id: "S1", month: "2026-10-01", amount: 300 }],
  });
  assert.equal(p.months[0].sales, 800);
  assert.equal(p.months[0].cogs, 150);
  assert.equal(p.months[0].wages, 1000);
  assert.equal(p.months[0].overheads, 100);
  assert.equal(p.months[0].profit, 800 - 150 - 1000 - 100);
  assert.equal(p.months[1].partial, true);
  assert.equal(p.totals.sales, 1400);
  assert.deepEqual(p.byCategory.map((c) => c.category), ["Coffee"]);
});

test("rolling period: first and last months pro-rated, current month spend not", async () => {
  const { covered } = await import("./pnl");
  assert.equal(covered("2025-11-01", "2025-11-19", "2026-11-18"), 12 / 30);
  assert.equal(covered("2026-03-01", "2025-11-19", "2026-11-18"), 1);
  assert.equal(covered("2026-11-01", "2025-11-19", "2026-11-18"), 18 / 30);
  const p = unitPnl({
    months: ["2025-11-01", "2025-12-01"], today: "2025-12-15", from: "2025-11-16", to: "2025-12-15",
    daily: [
      { location_id: "L1", day: "2025-11-10", category: "", sales: 500, orders: 5 },
      { location_id: "L1", day: "2025-11-20", category: "", sales: 300, orders: 3 },
    ],
    exclude: [], superPct: 0, staff: [{ role: "Chef", headcount: 1, pay_type: "annual", annual: 12000, hourly: null, hours_per_shift: null, shifts_per_week: null, weeks_per_year: null, super_pct: 0 }],
    expenses: [{ kind: "cogs", source: "xero", xero_contact_id: "S1", name: "Milk", share_pct: 100, annual: null }],
    spend: [{ contact_id: "S1", month: "2025-11-01", amount: 300 }, { contact_id: "S1", month: "2025-12-01", amount: 100 }],
  });
  assert.equal(p.months[0].sales, 300);
  assert.equal(p.months[0].wages, 500);       // 15 of 30 days
  assert.equal(p.months[0].cogs, 150);
  assert.equal(p.months[1].cogs, 100);        // current month: spend so far
  assert.equal(p.months[0].partial, true);
});

test("real crew from Xero Payroll: pay spread over each pay period's days, times the share", async () => {
  const { payrollBetween } = await import("./pnl");
  // a fortnight 25 Oct – 7 Nov: 7 days in October, 7 in November
  const rows = [{ employee_id: "E1", period_start: "2026-10-25", period_end: "2026-11-07", wages: 1300, super: 100 }];
  assert.equal(Math.round(payrollBetween(rows, "E1", "2026-10-01", "2026-10-31")), 700);
  const p = unitPnl({
    months: ["2026-10-01"], today: "2026-11-19", daily: [], exclude: [], superPct: 12, expenses: [], spend: [],
    staff: [{ role: "Barista", headcount: 1, pay_type: "hourly", annual: null, hourly: null, hours_per_shift: null, shifts_per_week: null, weeks_per_year: null, super_pct: null, source: "xero", xero_employee_id: "E1", share_pct: 50 }],
    payroll: rows,
  });
  assert.equal(p.months[0].wages, 350);
  assert.equal(p.crew[0].yearly, 350);
});

test("wages by department, expenses counted as wages, and addbacks", () => {
  const p = unitPnl({
    months: ["2026-10-01"], today: "2026-11-18",
    daily: [{ location_id: "L1", day: "2026-10-05", category: "", sales: 10000, orders: 500 }],
    exclude: [], superPct: 0,
    staff: [
      { role: "Chef", headcount: 1, pay_type: "annual", annual: 12000, hourly: null, hours_per_shift: null, shifts_per_week: null, weeks_per_year: null, super_pct: 0, addback: true },
      { role: "Barista", headcount: 1, pay_type: "annual", annual: 6000, hourly: null, hours_per_shift: null, shifts_per_week: null, weeks_per_year: null, super_pct: 0, source: "xero", xero_employee_id: "E1", share_pct: 100 },
    ],
    payroll: [{ employee_id: "E1", period_start: "2026-10-01", period_end: "2026-10-31", wages: 2000, super: 200 }],
    expenses: [
      { kind: "wages", source: "manual", xero_contact_id: null, name: "Casual cover", share_pct: 100, annual: 2400, label: "Barista" },
      { kind: "overhead", source: "manual", xero_contact_id: null, name: "Owner's car", share_pct: 100, annual: 1200, addback: true },
    ],
    spend: [],
  });
  // chef 1000 + barista payroll 2200 + casual cover 200 (wages) ; car 100 overhead
  assert.equal(p.totals.wages, 3400);
  assert.equal(p.totals.overheads, 100);
  assert.equal(p.wagesBy.find((w) => w.label === "Chef")?.amount, 1000);
  assert.equal(p.wagesBy.filter((w) => w.label === "Barista").reduce((t, w) => t + w.amount, 0), 2400);
  assert.equal(p.totals.addbacks, 1100);
  assert.equal(p.totals.adjusted, p.totals.profit + 1100);
  assert.deepEqual(p.addbackLines.map((a) => a.label), ["Chef wages", "Owner's car"]);
});

test("areas: Xero income lines, Square locations and costs by area; leaving an area out", () => {
  const base = {
    months: ["2026-10-01"], today: "2026-11-18", exclude: [], superPct: 0, spend: [{ contact_id: "GB", month: "2026-10-01", amount: 3000 }],
    daily: [
      { location_id: "CAFE", day: "2026-10-05", category: "", sales: 10000, orders: 500 },
      { location_id: "ROAST", day: "2026-10-06", category: "", sales: 500, orders: 5 },
    ],
    squareArea: { ROAST: "Coffee Roastery" },
    income: [
      { kind: "contact" as const, ref: "ORD", name: "Ordermentum", share_pct: 100, area: "Coffee Roastery" },
      { kind: "account" as const, ref: "205", name: "205 · Catering income", share_pct: 50, area: "Catering" },
    ],
    incomeRows: [{ kind: "contact" as const, ref: "ORD", month: "2026-10-01", amount: 8000 }, { kind: "account" as const, ref: "205", month: "2026-10-01", amount: 2000 }],
    staff: [{ role: "Roaster", headcount: 1, pay_type: "annual" as const, annual: 24000, hourly: null, hours_per_shift: null, shifts_per_week: null, weeks_per_year: null, super_pct: 0, area: "Coffee Roastery" },
      { role: "Barista", headcount: 1, pay_type: "annual" as const, annual: 12000, hourly: null, hours_per_shift: null, shifts_per_week: null, weeks_per_year: null, super_pct: 0 }],
    expenses: [{ kind: "cogs" as const, source: "xero" as const, xero_contact_id: "GB", name: "Green beans", share_pct: 100, annual: null, area: "Coffee Roastery" }],
  };
  const all = unitPnl(base);
  assert.equal(all.totals.sales, 10000 + 500 + 8000 + 1000);
  const roast = all.byArea.find((a) => a.area === "Coffee Roastery")!;
  assert.deepEqual(roast, { area: "Coffee Roastery", income: 8500, cogs: 3000, wages: 2000, overheads: 0 });
  assert.equal(all.byArea.find((a) => a.area === "")!.wages, 1000);
  // the areas add up to the whole P&L (the buyer's page recomputes from them)
  const sum = all.byArea.reduce((t, a) => t + a.income - a.cogs - a.wages - a.overheads, 0);
  assert.equal(Math.round(sum * 100) / 100, all.totals.profit);
  const cafe = unitPnl({ ...base, excludeAreas: ["coffee roastery"] });
  assert.equal(cafe.totals.sales, 11000);
  assert.equal(cafe.totals.cogs, 0);
  assert.equal(cafe.totals.wages, 1000);
  assert.equal(cafe.totals.profit, all.totals.profit - (8500 - 3000 - 2000));
});

test("an income account without some customers (e.g. Coffee Beans without the Square deposits)", () => {
  const p = unitPnl({
    months: ["2026-10-01"], today: "2026-11-18", exclude: [], superPct: 0, spend: [], staff: [], expenses: [], daily: [],
    income: [{ kind: "account", ref: "77", name: "77 · Coffee Beans", share_pct: 100, exclude: ["VIP", "SQ"] }],
    incomeRows: [
      { kind: "account", ref: "77", month: "2026-10-01", amount: 60000 },
      { kind: "split", ref: "77|VIP", month: "2026-10-01", amount: 40000 },
      { kind: "split", ref: "77|SQ", month: "2026-10-01", amount: 5000 },
      { kind: "split", ref: "77|LANEWAY", month: "2026-10-01", amount: 15000 },
    ],
  });
  assert.equal(p.totals.sales, 15000);
});

test("countStart: Xero income before the first Square sale moves the start back", () => {
  const inc = [{ kind: "account" as const, ref: "209", name: "Cart hire", share_pct: 100 }];
  const rows = [{ kind: "account" as const, ref: "209", month: "2026-01-01", amount: 500 }, { kind: "account" as const, ref: "200", month: "2025-12-01", amount: 9 }];
  assert.equal(countStart("2025-12-03", "2026-09-21", inc, rows), "2026-01-01");
  assert.equal(countStart("2025-12-03", "2026-09-21", [], rows), "2026-09-21");
  assert.equal(countStart("2025-12-03", null, [], []), "2025-12-03");
  assert.equal(countStart("2026-02-01", "2026-09-21", inc, rows), "2026-02-01");
});

test("keywordIncome: the whole invoice counts once a line mentions it; lines in the unit's accounts aren't counted twice", () => {
  const L = (doc_id: string, month: string, account_code: string, description: string, amount: number, reference: string | null = null) => ({ doc_id, month, account_code, description, reference, amount });
  const lines = [
    L("A", "2026-03-01", "209", "Coffee Cart hire - wedding", 900), L("A", "2026-03-01", "200", "Barista 4 hrs", 400), L("A", "2026-03-01", "212", "Drinks package", 600),
    L("B", "2026-04-01", "200", "Catering", 300, "Coffee carts x2"), L("B", "2026-04-01", "776", "Tea", 50),
    L("C", "2026-04-01", "200", "Beans 1kg", 40),
  ];
  const inc = [{ kind: "account" as const, ref: "209", name: "Cart hire", share_pct: 100 }, { kind: "keyword" as const, ref: "Coffee  Cart", name: "coffee cart", share_pct: 100 }, { kind: "keyword" as const, ref: "cart", name: "cart", share_pct: 100 }];
  const r = keywordIncome(inc, lines);
  assert.deepEqual(r.rows, [{ kind: "keyword", ref: "coffee cart", month: "2026-03-01", amount: 1000 }, { kind: "keyword", ref: "coffee cart", month: "2026-04-01", amount: 350 }]);
  assert.equal(r.skipped.size, 1);
  const p = unitPnl({ months: ["2026-03-01", "2026-04-01"], today: "2026-05-10", daily: [], exclude: [], staff: [], superPct: 12, expenses: [], spend: [], income: inc.filter((x) => x.kind === "keyword").map((x) => ({ ...x, ref: cleanKeyword(x.ref) })), incomeRows: r.rows });
  assert.equal(p.totals.sales, 1350);
});

test("xeroIncomeTotal: shares, left-out customers and the start month", () => {
  const inc = [{ kind: "account" as const, ref: "77", name: "Beans", share_pct: 50, exclude: ["sq"] }, { kind: "keyword" as const, ref: "coffee cart", name: "coffee cart", share_pct: 100 }];
  const rows = [
    { kind: "account" as const, ref: "77", month: "2026-01-01", amount: 1000 }, { kind: "split" as const, ref: "77|sq", month: "2026-01-01", amount: 400 },
    { kind: "account" as const, ref: "77", month: "2025-11-01", amount: 9999 }, { kind: "keyword" as const, ref: "coffee cart", month: "2026-02-01", amount: 250 },
  ];
  assert.equal(xeroIncomeTotal(inc, rows, "2025-12-01"), 550);
});

test("countStart: Square sales from before the year keep the year's start, even with later Xero income", () => {
  const inc = [{ kind: "account" as const, ref: "77", name: "Beans", share_pct: 100 }];
  const rows = [{ kind: "account" as const, ref: "77", month: "2025-12-01", amount: 500 }];
  assert.equal(countStart("2023-12-01", "2023-12-07", inc, rows), "2023-12-07");
  assert.equal(countStart("2024-12-01", "2023-12-07", inc, rows), "2024-12-01");
  assert.equal(countStart("2024-12-01", null, inc, rows), "2025-12-01");
});
