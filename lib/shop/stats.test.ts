import { test } from "node:test";
import assert from "node:assert/strict";
import { shopStats, weekStart } from "./stats";

test("weeks start on Monday", () => {
  assert.equal(weekStart("2026-12-16"), "2026-12-14"); // Wed
  assert.equal(weekStart("2026-12-14"), "2026-12-14"); // Mon
  assert.equal(weekStart("2026-12-13"), "2026-12-07"); // Sun
});

test("sales are counted by week and month in the business's time zone", () => {
  const now = new Date("2026-12-16T07:00:00Z"); // Wed 16 Dec, 6pm Sydney
  const s = shopStats([
    { at: "2026-12-15T02:00:00Z", total: 40 },    // this week, this month
    { at: "2026-12-13T14:30:00Z", total: 25.5 },  // 1:30am Mon 14 Dec in Sydney → this week
    { at: "2026-12-10T02:00:00Z", total: 30 },    // last week, this month
    { at: "2026-11-30T13:30:00Z", total: 10 },    // 12:30am 1 Dec in Sydney → this month, and the week of 30 Nov
    { at: "2026-11-20T02:00:00Z", total: 100 },   // last month
    { at: "2025-06-01T02:00:00Z", total: 999 },   // too old to count
  ], "Australia/Sydney", now);
  assert.deepEqual([s.thisWeek.total, s.thisWeek.orders], [65.5, 2]);
  assert.deepEqual([s.lastWeek.total, s.lastWeek.orders], [30, 1]);
  assert.deepEqual([s.thisMonth.total, s.thisMonth.orders], [105.5, 4]);
  assert.deepEqual([s.lastMonth.total, s.lastMonth.orders], [100, 1]);
  assert.deepEqual([s.year.total, s.year.orders], [205.5, 5]);
  assert.equal(s.weeks.length, 12); assert.equal(s.months.length, 12);
  assert.equal(s.weeks[11].key, "2026-12-14"); assert.equal(s.months[0].key, "2026-01");
});
