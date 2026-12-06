import { test } from "node:test";
import assert from "node:assert/strict";
import { deliveryTitle, isCartText } from "./delivery-rules";

test("cart jobs and their delivery titles", () => {
  assert.equal(isCartText("Coffee Cart | KWM"), true);
  assert.equal(isCartText("Supply of 1600Wx700Dx900H 304 grade stainless steel coffee cart, 15amp San Remo"), true);
  assert.equal(isCartText("Coffee Van | Canberra Girls Grammar"), false);
  assert.equal(isCartText("Coffee Van Hire + Barista for 1 hour."), false);
  assert.equal(deliveryTitle({ name: "Coffee Cart | King & Wood" }), "Delivery | Coffee Cart | King & Wood");
  assert.equal(deliveryTitle({ name: "Kosci 2027 — Cerebral Palsy Alliance" }), "Delivery | Coffee Cart | Kosci 2027 — Cerebral Palsy Alliance");
  assert.equal(deliveryTitle({ name: "Coffee Carts | Big Day", availability_tbc: true }), "TBC - Delivery | Coffee Carts | Big Day");
});
