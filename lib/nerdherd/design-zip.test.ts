import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cleanPath, joomlaDesignProblems, makeZip } from "./design-zip";

test("paths that could escape the design are refused", () => {
  assert.equal(cleanPath("css/template.css"), "css/template.css");
  assert.equal(cleanPath("/index.php"), "index.php");
  for (const bad of ["../x.php", "a/../../b", ".htaccess", "a b.php", "", "css//x.css"]) assert.throws(() => cleanPath(bad));
});

test("a Joomla design must name itself and list every top-level file and folder", () => {
  const ok = '<extension type="template" client="site" method="upgrade"><name>acme</name><files><filename>index.php</filename><filename>templateDetails.xml</filename><folder>css</folder></files></extension>';
  assert.deepEqual(joomlaDesignProblems("acme", ["index.php", "templateDetails.xml", "css/template.css"], ok), []);
  assert.equal(joomlaDesignProblems("acme", ["index.php", "templateDetails.xml", "css/a.css", "images/x.jpg"], ok).length, 1);
  assert.equal(joomlaDesignProblems("other", ["index.php", "templateDetails.xml", "css/a.css"], ok).length, 1);
  assert.equal(joomlaDesignProblems("acme", ["index.php"], undefined).length, 1);
});

test("the zip opens with a standard unzip and holds the same bytes", () => {
  const dir = mkdtempSync(join(tmpdir(), "dz-"));
  const text = Buffer.from("<?php echo 'hello'; ?>\n".repeat(200));
  const bin = Buffer.from(Array.from({ length: 5000 }, (_, i) => (i * 37) % 256));
  writeFileSync(join(dir, "d.zip"), makeZip([{ path: "index.php", data: text }, { path: "images/a.png", data: bin }]));
  execFileSync("unzip", ["-q", "-o", join(dir, "d.zip"), "-d", join(dir, "out")]);
  assert.ok(readFileSync(join(dir, "out", "index.php")).equals(text));
  assert.ok(readFileSync(join(dir, "out", "images", "a.png")).equals(bin));
});
