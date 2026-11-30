import { test } from "node:test";
import assert from "node:assert/strict";
import { calculate, contactEligibility, dedupeKey, readCalc, CALC_DEFAULTS } from "./prospects";

test("one record per business: website domain, else name", () => {
  assert.equal(dedupeKey("https://www.example.com.au/shop", "Example Coffee"), "example.com.au");
  assert.equal(dedupeKey("example.com.au", "Other name"), "example.com.au");
  assert.equal(dedupeKey(null, "The Example Coffee Roasters Pty Ltd"), dedupeKey("", "Example"));
});

test("campaign eligibility follows the published-address rules", () => {
  const ok = { email: "hello@x.com.au", verified: true, basis: "published" as const, source_url: "https://x.com.au/contact", unsubscribed_at: null };
  assert.equal(contactEligibility({ status: "researched" }, ok).ok, true);
  assert.equal(contactEligibility({ status: "researched" }, { ...ok, verified: false }).ok, false);
  assert.equal(contactEligibility({ status: "researched" }, { ...ok, source_url: null }).ok, false);
  assert.equal(contactEligibility({ status: "researched" }, { ...ok, unsubscribed_at: "2026-01-01" }).reason, "Unsubscribed");
  assert.equal(contactEligibility({ status: "excluded" }, ok).ok, false);
  assert.equal(contactEligibility({ status: "researched" }, { ...ok, email: "not an email" }).ok, false);
  assert.equal(contactEligibility({ status: "researched" }, { ...ok, basis: "consented", verified: false, source_url: null }).ok, true);
});

test("coffee calculator", () => {
  const r = calculate({ ...CALC_DEFAULTS, locations: 10, coffeesPerDay: 200, gramsPerCoffee: 20, wastagePct: 5, tradingDays: 360, wholesalePerKg: 35, inHousePerKg: 20, roastKgPerHour: 50, roastHoursPerWeek: 40 });
  assert.equal(Math.round(r.dailyKg), 42);           // 10 × 200 × 20 g = 40 kg + 5%
  assert.equal(Math.round(r.annualKg), 15120);
  assert.equal(Math.round(r.annualSpend), 529200);
  assert.equal(Math.round(r.annualSaving!), 226800);
  assert.equal(Math.round(r.roastHoursPerWeek!), 6);
  assert.equal(Math.round(r.utilisationPct!), 15);
  const none = calculate(CALC_DEFAULTS);
  assert.equal(none.inHouseCost, null); assert.equal(none.roastHoursPerYear, null);
  assert.deepEqual(readCalc({ locations: "12", inHousePerKg: "", wastagePct: 99 }).wastagePct, 50);
  assert.equal(readCalc({ locations: "12" }).locations, 12);
});
