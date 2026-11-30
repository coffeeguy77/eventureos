import { test } from "node:test";
import assert from "node:assert/strict";
import { buildAgreementMd, cleanSchedule, cleanSignatureInput, computedValue, missingForSigning, readAgreementTemplate } from "./agreement";

const tpl = readAgreementTemplate({ wholesale: { agreement: { intro_md: "Between **{{supplier}}** and the Customer.", terms_md: "## 2. Term\n\n2.1 Runs for {{term_months}} months; notice {{notice_days}} days.", row_labels: ["Customer legal name", "Start Date", "Initial Term", "Payment terms"] } } });
const base = { title: "Supply Agreement", start_date: "2027-04-01", term_months: 24, auto_renew: true, notice_days: 30, guarantor_required: false,
  schedule: cleanSchedule({ rows: [{ label: "Customer legal name", value: "Club Ltd" }, { label: "Start Date", value: "" }, { label: "Initial Term", value: "" }, { label: "Payment terms", value: "14 days from invoice" }], products: [{ name: "Blend | 1 kg", price: "$35.00" }], notes_md: "" }),
  equipment: [{ item: "Grinder", qty: 2, serial: "A1", value: 1500, condition: "Good" }] };

test("builds the agreement with the Schedule, tokens filled and computed rows", () => {
  const md = buildAgreementMd(base, tpl, "Bean Culture");
  assert.match(md, /^# Supply Agreement/);
  assert.match(md, /Between \*\*Bean Culture\*\*/);
  assert.match(md, /\| Start Date \| 1 April 2027 \|/);
  assert.match(md, /24 months from the Start Date, renewing automatically .* at least 30 days/);
  assert.match(md, /2\.1 Runs for 24 months; notice 30 days\./);
  assert.match(md, /\| Blend \/ 1 kg \| \$35\.00 \|/); // a pipe in a value can't break the table
  assert.match(md, /\| 2 \| Grinder \| A1 \| Good \| \$1,500\.00 \|/);
  assert.equal(buildAgreementMd(base, tpl, "Bean Culture"), md); // same input, same text (so the hash is stable)
});

test("lists what must be filled before sending", () => {
  assert.deepEqual(missingForSigning(base, tpl), []);
  const gaps = missingForSigning({ ...base, start_date: null, schedule: { ...base.schedule, rows: [{ label: "Payment terms", value: "__ days" }] }, equipment: [{ item: "Grinder", qty: 1, value: null }] }, tpl);
  assert.deepEqual(gaps, ["Start date", "Payment terms", "Replacement value for Grinder"]);
  assert.match(missingForSigning(base, readAgreementTemplate({}))[0], /agreement wording/);
});

test("non-renewing term wording", () => {
  assert.equal(computedValue("Initial Term", { start_date: null, term_months: 12, auto_renew: false, notice_days: 0 }), "12 months from the Start Date");
});

test("signature input", () => {
  assert.equal(typeof cleanSignatureInput({ name: "A" }), "string");
  assert.equal(typeof cleanSignatureInput({ name: "Ann Lee", method: "draw", image: "javascript:alert(1)" }), "string");
  const ok = cleanSignatureInput({ name: " Ann Lee ", position: "Manager", method: "draw", image: "data:image/png;base64,iVBORw0KGgo=" });
  assert.equal(typeof ok === "object" && ok.name, "Ann Lee");
  const typed = cleanSignatureInput({ name: "Ann Lee", method: "type", image: "data:image/png;base64,AAAA" });
  assert.equal(typeof typed === "object" && typed.image, null);
});
