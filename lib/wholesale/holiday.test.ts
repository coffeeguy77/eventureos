import { test } from "node:test";
import assert from "node:assert/strict";
import { closureReady, coverPeriod, decodePlan, deliveryClosed, encodePlan, holidayLineNames, openDeliveryDates, planHoliday, plannerVisible, readHoliday, splitQuantity, tradingDays } from "./holiday";

const settings = { wholesale: { holiday: { from: "2026-12-18", to: "2027-01-20", last_delivery: "2026-12-17", resume_delivery: "2027-01-21", ready_days: 7, roast_window: "14–16 Dec", planner: "test" } } };
const c = readHoliday(settings);

test("reads the closure, with ACT holidays by default", () => {
  assert.equal(closureReady(c), true);
  assert.deepEqual(c.holidays.map((h) => h.date), ["2026-12-25", "2026-12-26", "2026-12-28", "2027-01-01"]);
  assert.equal(readHoliday({}).planner, "off");
  assert.equal(closureReady(readHoliday({})), false);
});

test("no deliveries in the closure — the next Thursday after 17 Dec is 21 Jan", () => {
  assert.equal(deliveryClosed("2026-12-24", c), true);
  assert.equal(deliveryClosed("2026-12-17", c), false);
  assert.deepEqual(openDeliveryDates("2026-12-17", 3, c), ["2026-12-17", "2027-01-21", "2027-01-28"]);
});

test("cover period for Thursday customers runs 17 Dec to 20 Jan", () => {
  assert.deepEqual(coverPeriod(c, 4), { delivery: "2026-12-17", until: "2027-01-20", resume: "2027-01-21" });
  // a Tuesday customer: last Tue on/before 17 Dec, first Tue on/after 21 Jan
  assert.deepEqual(coverPeriod(c, 2), { delivery: "2026-12-15", until: "2027-01-25", resume: "2027-01-26" });
});

test("planner visibility: test is only for the business previewing, gone after the last delivery", () => {
  assert.equal(plannerVisible(c, "2026-12-11", false), false);
  assert.equal(plannerVisible(c, "2026-12-11", true), true);
  assert.equal(plannerVisible({ ...c, planner: "live" }, "2026-12-11", false), true);
  assert.equal(plannerVisible({ ...c, planner: "live" }, "2026-12-18", false), false);
});

test("trading days skip closed weekdays and chosen dates", () => {
  const monFri = [1, 2, 3, 4, 5];
  assert.equal(tradingDays("2026-12-14", "2026-12-20", monFri).length, 5);
  assert.equal(tradingDays("2026-12-14", "2026-12-20", monFri, ["2026-12-15"]).length, 4);
});

test("plan: usage per trading day × gap days × buffer, rounded up, split ready/fresh", () => {
  const p = planHoliday({
    history: [{ product_id: "a", quantity: 60 }, { product_id: "a", quantity: 30 }, { product_id: "b", quantity: 9 }],
    products: [{ id: "a", name: "Espresso 1kg", min_qty: 1 }, { id: "b", name: "Decaf 1kg", min_qty: 1 }, { id: "c", name: "Never ordered", min_qty: 1 }],
    historyFrom: "2026-09-12", historyTo: "2026-12-10", // 90 days, all 7 days open
    gapFrom: "2026-12-17", gapTo: "2027-01-20", openWeekdays: [0, 1, 2, 3, 4, 5, 6],
    closed: ["2026-12-25", "2027-01-01"], bufferPct: 10, readyDays: 7,
  });
  assert.equal(p.historyDays, 90);
  assert.equal(p.gapDays, 33); // 35 days less 2 closed
  const a = p.lines.find((l) => l.product_id === "a")!;
  assert.equal(a.perDay, 1); // 90 units / 90 days
  assert.equal(a.quantity, 37); // 1 × 33 × 1.1 = 36.3 → 37
  assert.equal(a.readyNow + a.fresh, 37);
  assert.equal(p.readyDays, 7);
  assert.equal(a.readyNow, Math.round(37 * 7 / 33));
  assert.equal(p.lines.some((l) => l.product_id === "c"), false);
});

test("final quantities keep the plan's split; plan survives the URL", () => {
  assert.deepEqual(splitQuantity(20, { readyNow: 5, fresh: 15 }), { readyNow: 5, fresh: 15 });
  assert.deepEqual(splitQuantity(10, { readyNow: 5, fresh: 15 }), { readyNow: 3, fresh: 7 });
  assert.deepEqual(splitQuantity(4, null), { readyNow: 4, fresh: 0 });
  const id = "11111111-2222-3333-4444-555555555555";
  assert.deepEqual(decodePlan(encodePlan({ [id]: [3, 9] })), { [id]: [3, 9] });
  assert.deepEqual(decodePlan("not-json"), {});
});

test("label names say which to use first", () => {
  const n = holidayLineNames("Espresso 1kg", c, "2026-12-17");
  assert.match(n.ready, /READY TO USE/);
  assert.match(n.fresh, /FRESH ROAST 14–16 Dec \(rest, use from 24 Dec\)/);
});
