import { test } from "node:test";
import assert from "node:assert/strict";
import { APPS, APP_KEYS, appAllowed, appForPath, cleanAppList, readAppAccess, readPlanApps } from "./apps";

test("catalogue covers every key once", () => {
  assert.deepEqual(APPS.map((a) => a.key).sort(), [...APP_KEYS].sort());
});

test("access: null means everything; a list means exactly those", () => {
  assert.equal(readAppAccess(null), null);
  const a = readAppAccess(["rentals", "nope", "store"]);
  assert.deepEqual([...a!].sort(), ["rentals", "store"]);
  assert.equal(appAllowed(null, "wholesale"), true);
  assert.equal(appAllowed(null, "nerdherd"), false);
  assert.equal(appAllowed(new Set(["nerdherd"] as const), "nerdherd"), true);
  assert.equal(appAllowed(a, "wholesale"), false);
  assert.equal(appAllowed(a, "rentals"), true);
});

test("pages map to their app", () => {
  assert.equal(appForPath("/rentals/bookings/new"), "rentals");
  assert.equal(appForPath("/store"), "store");
  assert.equal(appForPath("/storefront"), null);
  assert.equal(appForPath("/events/1"), null);
});

test("plan defaults: unset plans include everything", () => {
  const p = readPlanApps({ starter: ["website", "x"] });
  assert.deepEqual(p.starter, ["website"]);
  assert.equal(p.scale.length, APP_KEYS.length);
  assert.deepEqual(cleanAppList(["store", "store", 3]), ["store"]);
});

test("section access", async () => {
  const { canOpen, cleanAccess } = await import("./access");
  assert.equal(canOpen("manager", "/invoices/123", ["/accounts", "/invoices"]), true);
  assert.equal(canOpen("manager", "/quotes", ["/accounts", "/invoices"]), false);
  assert.equal(canOpen("manager", "/dashboard", ["/accounts"]), true);
  assert.equal(canOpen("owner", "/quotes", ["/accounts"]), true);
  assert.equal(canOpen("manager", "/quotes", null), true);
  assert.equal(canOpen("sales", "/invoices", null), false);
  assert.deepEqual(cleanAccess(["/accounts", "/nope", "/accounts"]), ["/accounts"]);
  assert.equal(cleanAccess([]), null);
});

test("advisor (business broker) only opens ticked advisor apps", async () => {
  const { canOpen, homeFor } = await import("./access");
  assert.equal(canOpen("advisor", "/business-sale", ["/business-sale"]), true);
  assert.equal(canOpen("advisor", "/business-sale/abc", ["/business-sale"]), true);
  assert.equal(canOpen("advisor", "/dashboard", ["/business-sale"]), false);
  assert.equal(canOpen("advisor", "/invoices", ["/business-sale", "/invoices"]), false);
  assert.equal(canOpen("advisor", "/business-sale", null), false);
  assert.equal(canOpen("advisor", "/my-security", null), true);
  assert.equal(homeFor("advisor", ["/business-sale"]), "/business-sale");
  assert.equal(homeFor("advisor", null), "/my-security");
});

test("a business can switch its own apps off, and back on", async () => {
  const { readAppAccess, readAppsOff, toggleAppOff, appAllowed } = await import("./apps");
  // given a list by EventureOS, with Nerd Herd switched off by the business
  const a = readAppAccess(["hosting", "nerdherd", "wholesale"], { apps_off: ["nerdherd", "not-an-app"] });
  assert.equal(appAllowed(a, "nerdherd"), false);
  assert.equal(appAllowed(a, "wholesale"), true);
  // an older business with no list: still gets the defaults, minus what it switched off, and never the on-request apps
  const b = readAppAccess(null, ["wholesale"]);
  assert.equal(appAllowed(b, "wholesale"), false);
  assert.equal(appAllowed(b, "store"), true);
  assert.equal(appAllowed(b, "nerdherd"), false);
  // nothing switched off: unchanged behaviour
  assert.equal(readAppAccess(null, {}), null);
  assert.deepEqual(readAppsOff({ apps_off: ["store", "store", 5] }), ["store"]);
  assert.deepEqual(toggleAppOff(["store"], "nerdherd", false), ["store", "nerdherd"]);
  assert.deepEqual(toggleAppOff(["store", "nerdherd"], "nerdherd", true), ["store"]);
  assert.deepEqual(toggleAppOff(["store"], "store", false), ["store"]);
});
