import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanHireRates, hireTotals, hireWeeksDue, readHireRates } from "./hire";

test("hire weeks: charged as each week begins, until returned", () => {
  const h = { start_date: "2026-12-01", returned_on: null, billed_through: null };
  assert.deepEqual(hireWeeksDue(h, "2026-11-30"), []);                                   // not started
  assert.deepEqual(hireWeeksDue(h, "2026-12-01"), [{ from: "2026-12-01", to: "2026-12-07" }]);
  assert.deepEqual(hireWeeksDue(h, "2026-12-08").map((w) => w.from), ["2026-12-01", "2026-12-08"]);
  assert.deepEqual(hireWeeksDue({ ...h, billed_through: "2026-12-07" }, "2026-12-10").map((w) => w.from), ["2026-12-08"]); // already billed week 1
  assert.deepEqual(hireWeeksDue({ ...h, billed_through: "2026-12-14" }, "2026-12-10"), []);
  // returned on 10 Dec: the week that began 8 Dec is still charged, nothing after
  assert.deepEqual(hireWeeksDue({ ...h, returned_on: "2026-12-10" }, "2027-01-30").map((w) => w.from), ["2026-12-01", "2026-12-08"]);
  // returned exactly when a new week would begin: that week isn't charged
  assert.deepEqual(hireWeeksDue({ ...h, returned_on: "2026-12-08" }, "2027-01-30").map((w) => w.from), ["2026-12-01"]);
});

test("hire totals add GST on top", () => {
  assert.deepEqual(hireTotals([{ amount: 110 }, { amount: 70 }]), { subtotal: 180, gst: 18, total: 198 });
});

test("hire price list", () => {
  const def = readHireRates({});
  assert.equal(def.length, 5);
  assert.deepEqual(def.map((r) => r.weekly), [110, 275, 275, 275, 70]);
  assert.deepEqual(cleanHireRates([{ name: " Grinder ", weekly: "70.555" }, { name: "", weekly: 5 }]), [{ name: "Grinder", weekly: 70.56 }]);
});
