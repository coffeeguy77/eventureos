import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanGan, ganLooksValid, needsAutoTopup, orderName, previousMonth, report, signatureOf, suggestFor, tidyName, type UseRow } from "./core";

test("card numbers and names", () => {
  assert.equal(cleanGan("7782 7306 4942 7680"), "7782730649427680");
  assert.equal(ganLooksValid("7782-7306-4942-7680"), true);
  assert.equal(ganLooksValid("1234"), false);
  assert.equal(tidyName("  sarah  "), "Sarah");
  assert.equal(tidyName("Walk-in"), null);
  assert.deepEqual(orderName({ recipient: null, ticket: "jo", customer: "Joanne Smith" }), { name: "Jo", source: "ticket" });
  assert.deepEqual(orderName({}), { name: null, source: null });
});

test("signature is the same whatever the item order", () => {
  assert.equal(signatureOf([{ name: "Flat White", qty: 1 }, { name: "Banana Bread", qty: 2 }]), signatureOf([{ name: "banana bread", qty: 2 }, { name: "flat white", qty: 1 }]));
  assert.equal(signatureOf([]), null);
});

test("unnamed order matched to the only person who orders exactly that", () => {
  const named = [{ signature: "1x large oat latte", person: "Kate" }, { signature: "1x large oat latte", person: "Kate" }, { signature: "1x flat white", person: "Ben" }, { signature: "1x flat white", person: "Amy" }];
  assert.deepEqual(suggestFor("1x large oat latte", named), { person: "Kate", matches: 2, of: 2, sure: true });
  assert.equal(suggestFor("1x flat white", named), null); // two different people — no guess
  assert.equal(suggestFor("1x chai", named), null);
});

const u = (id: string, at: string, cents: number, name: string | null, items: { name: string; qty: number }[]): UseRow =>
  ({ id, at, type: cents < 0 ? "REDEEM" : "LOAD", amount_cents: cents, balance_cents: null, name, name_source: name ? "ticket" : null, items, signature: signatureOf(items), assigned_name: null });

test("report: per day, per person, likely matches and name tidy-ups", () => {
  const latte = [{ name: "Large Oat Latte", qty: 1 }];
  const uses = [
    u("1", "2026-12-01T22:00:00Z", -650, "Kate", latte),
    u("2", "2026-12-01T23:30:00Z", -650, "kate", latte),
    u("3", "2026-12-02T01:00:00Z", -650, null, latte),      // no name — Kate always orders this
    u("4", "2026-12-02T02:00:00Z", -1200, "Benny", [{ name: "Toastie", qty: 1 }, { name: "Flat White", qty: 1 }]),
    u("5", "2026-12-02T03:00:00Z", 10000, null, []),        // top-up
  ];
  const names = new Map([["benny", "Ben"]]);
  const r = report(uses, names, "Australia/Sydney");
  assert.equal(r.uses, 4);
  assert.equal(r.spent, 31.5);
  assert.equal(r.toppedUp, 100);
  const kate = r.people.find((p) => p.person === "Kate")!;
  assert.equal(kate.uses, 3);
  assert.equal(kate.likely, 1);
  assert.equal(kate.maxInADay, 3); // all three on 2 Dec in Canberra
  assert.equal(r.people.find((p) => p.person === "Ben")!.spent, 12);
  assert.equal(r.unnamed.length, 1);
  assert.equal(r.unnamed[0].suggestion?.person, "Kate");
  assert.equal(r.days.length, 1); // all on 2 Dec in Canberra
});

test("previous month and auto top-up", () => {
  assert.deepEqual(previousMonth("2027-01-01"), { from: "2026-12-01", to: "2026-12-31", label: "December 2026" });
  const a = { auto_topup: true, auto_threshold_cents: 5000, auto_amount_cents: 20000, balance_cents: 4000, card_payment_method: "pm_1" };
  assert.equal(needsAutoTopup(a), true);
  assert.equal(needsAutoTopup({ ...a, balance_cents: 6000 }), false);
  assert.equal(needsAutoTopup({ ...a, card_payment_method: null }), false);
});
