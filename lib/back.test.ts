import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { ROUTES, parentOf } from "./back";

test("ROUTES lists every page in the app", () => {
  const root = join(process.cwd(), "app/(app)"), found: string[] = [];
  const walk = (dir: string, rel: string) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) walk(p, `${rel}/${f}`);
      else if (f === "page.tsx" && rel) found.push(rel);
    }
  };
  walk(root, "");
  assert.deepEqual([...found].sort(), [...ROUTES].sort());
});

test("parentOf: the nearest page above", () => {
  assert.equal(parentOf("/wholesale/orders/OMO2762"), "/wholesale/orders");
  assert.equal(parentOf("/business-sale/7d087b05"), "/business-sale");
  assert.equal(parentOf("/store/orders/123"), "/store");            // no /store/orders page
  assert.equal(parentOf("/rentals/bookings/9/pick"), "/rentals/bookings/9");
  assert.equal(parentOf("/settings/integrations/xero/recode"), "/settings/integrations/xero");
  assert.equal(parentOf("/xero-quotes/abc"), "/quotes");
  assert.equal(parentOf("/clients/42?tab=notes"), "/clients");
  assert.equal(parentOf("/dashboard"), null);
  assert.equal(parentOf("/wholesale"), null);
  assert.equal(parentOf("/"), null);
});
