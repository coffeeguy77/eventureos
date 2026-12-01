import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanLines, cleanRepeat, nextStandingDate, standingDue } from "./standing";

const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222";

test("cleanLines keeps whole quantities, one per product, drops junk", () => {
  assert.deepEqual(cleanLines([{ product_id: A, quantity: 20 }, { product_id: "x", quantity: 2 }, { product_id: B, quantity: 2.6 }, { product_id: A, quantity: 5 }, { product_id: B, quantity: 0 }]), [{ product_id: A, quantity: 5 }]);
  assert.deepEqual(cleanLines("nope"), []);
  assert.deepEqual(cleanLines([{ product_id: A, quantity: 5000 }]), [{ product_id: A, quantity: 1000 }]);
});

test("cleanRepeat", () => {
  assert.equal(cleanRepeat(null), null);
  assert.equal(cleanRepeat(""), null);
  assert.equal(cleanRepeat(0), null);
  assert.equal(cleanRepeat(2), 2);
  assert.equal(cleanRepeat(40), 12);
});

test("standing orders are placed 3 days before the delivery day", () => {
  const s = { active: true, repeat_weeks: 1, next_date: "2026-12-10" };      // Thursday
  assert.equal(standingDue(s, "2026-12-06"), false);
  assert.equal(standingDue(s, "2026-12-07"), true);                           // Monday
  assert.equal(standingDue({ ...s, active: false }, "2026-12-07"), false);
  assert.equal(standingDue({ ...s, repeat_weeks: null }, "2026-12-07"), false);
});

test("next date moves on, skipping days already gone", () => {
  assert.equal(nextStandingDate("2026-12-10", 1, "2026-12-07"), "2026-12-17");
  assert.equal(nextStandingDate("2026-12-10", 2, "2026-12-07"), "2026-12-24");
  assert.equal(nextStandingDate("2026-11-05", 1, "2026-12-07"), "2026-12-10");
});
