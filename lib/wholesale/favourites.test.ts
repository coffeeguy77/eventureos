import { test } from "node:test";
import assert from "node:assert/strict";
import { favouriteList, regularProducts, toggleFavourite } from "./favourites";

const A = "00000000-0000-0000-0000-00000000000a", B = "00000000-0000-0000-0000-00000000000b", C = "00000000-0000-0000-0000-00000000000c";
test("favourites: defaults, starred and regular, minus removed", () => {
  const reg = regularProducts([{ lines: [{ product_id: C }, { product_id: C }] }, { lines: [{ product_id: C }] }, { lines: [{ product_id: C }, { product_id: B }] }]);
  assert.deepEqual(reg, [C]); // C in 3 orders (counted once per order); B in 1
  assert.deepEqual(favouriteList([A], { add: [B], hide: [] }, reg), [A, B, C]);
  const off = toggleFavourite({ add: [B], hide: [] }, A, false);
  assert.deepEqual(favouriteList([A], off, reg), [B, C]);           // a default they removed stays gone
  assert.deepEqual(favouriteList([A], toggleFavourite(off, A, true), reg), [A, B, C]);
});
