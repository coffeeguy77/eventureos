import { test } from "node:test";
import assert from "node:assert/strict";
import { autoTarget, cmpVersion, joomlaPath } from "./joomla-path";

test("versions compare by number, not as text", () => {
  assert.equal(cmpVersion("3.10.12", "3.9.28"), 1);
  assert.equal(cmpVersion("8.3.6", "8.3.0"), 1);
  assert.equal(cmpVersion("4.4", "4.4.0"), 0);
});

test("an old Joomla 3 site goes 3.10 → 4.4 → 5.4 → 6, one major at a time", () => {
  const p = joomlaPath("3.9.28", "7.4.33");
  assert.deepEqual(p.map((s) => s.target), ["3.10.12", "4.4.14", "5.4.12", "6.2.2"]);
  assert.deepEqual(p.map((s) => s.major), [false, true, true, true]);
  // PHP 7.4 is enough to reach 4.4, but not 5.4 or 6
  assert.deepEqual(p.map((s) => s.phpOk), [true, true, false, false]);
  assert.equal(p[1].from, "3.10.12");
});

test("a site already on the last 3.10 skips the first step; the newest Joomla has nothing to do", () => {
  assert.deepEqual(joomlaPath("3.10.12", "8.0.30").map((s) => s.target), ["4.4.14", "5.4.12", "6.2.2"]);
  assert.deepEqual(joomlaPath("6.2.2", "8.3.6"), []);
  assert.deepEqual(joomlaPath("5.2.1", "8.3.6").map((s) => s.target), ["5.4.12", "6.2.2"]);
  assert.deepEqual(joomlaPath("2.5.28", "5.6.0"), []);
});

test("automatic updates only take a newer release of the same major version", () => {
  assert.equal(autoTarget("6.2.2", "6.2.3"), "6.2.3");
  assert.equal(autoTarget("6.2.2", "6.3.0"), "6.3.0");
  assert.equal(autoTarget("6.2.2", "7.0.0"), null);
  assert.equal(autoTarget("5.4.12", "6.2.2"), null);
  assert.equal(autoTarget("6.2.2", "6.2.2"), null);
  assert.equal(autoTarget("6.2.2", "6.2.1"), null);
  assert.equal(autoTarget("6.2.2", null), null);
  assert.equal(autoTarget("6.2.2", "6.3.0-rc1"), null);
});
