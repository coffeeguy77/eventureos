import { test } from "node:test";
import assert from "node:assert/strict";
import { addMonths, cleanEquipment, contractState, currentTerm, noticeDeadline, reminderDue } from "./contracts";

const base = { start_date: "2025-04-01", end_date: "2027-04-01", term_months: 24, auto_renew: true, notice_days: 30, status: "active" as const };

test("months add with the day clamped", () => {
  assert.equal(addMonths("2027-04-01", 24), "2029-04-01");
  assert.equal(addMonths("2026-01-31", 1), "2026-02-28");
  assert.equal(addMonths("2028-01-31", 1), "2028-02-29");
});

test("an auto-renewing term rolls forward a whole term at a time", () => {
  assert.deepEqual(currentTerm(base, "2026-11-30"), { start: "2025-04-01", end: "2027-04-01", renewals: 0, lapsed: false });
  assert.deepEqual(currentTerm(base, "2027-04-02"), { start: "2027-04-01", end: "2029-04-01", renewals: 1, lapsed: false });
  assert.equal(currentTerm({ ...base, auto_renew: false }, "2027-04-02").lapsed, true);
});

test("notice deadline and the opt-in reminder", () => {
  assert.equal(noticeDeadline(base, "2027-04-01"), "2027-03-02");
  assert.equal(noticeDeadline({ ...base, auto_renew: false }, "2027-04-01"), null);
  const r = { reminder_opt_in: true, reminder_days: 60, reminder_sent_for: null, status: "active" as const };
  assert.equal(reminderDue(r, "2027-04-01", "2027-01-30"), false);          // 61 days out
  assert.equal(reminderDue(r, "2027-04-01", "2027-01-31"), true);           // 60 days out
  assert.equal(reminderDue({ ...r, reminder_sent_for: "2027-04-01" }, "2027-04-01", "2027-02-10"), false);
  assert.equal(reminderDue({ ...r, reminder_opt_in: false }, "2027-04-01", "2027-02-10"), false); // off by default — never sent
});

test("states and equipment", () => {
  assert.equal(contractState(base, "2026-11-30").label, "Active");
  assert.equal(contractState(base, "2027-03-10").label, "Renewing — notice period passed");
  assert.equal(contractState({ ...base, status: "draft" }, "2026-11-30").label, "Draft");
  assert.deepEqual(cleanEquipment([{ item: " Puqpress ", qty: "2", value: "1450" }, { item: "" }]), [{ item: "Puqpress", qty: 2, serial: null, value: 1450, condition: null }]);
});

import { declineBy, offerOpen, previousContract } from "./contracts";
test("renewal offers: shown from 6 months before the current term ends; decline by the notice deadline", () => {
  const current = { id: "a", status: "active" as const, end_date: "2027-04-01", notice_days: 30 };
  const renewal = { id: "b", start_date: "2027-04-01" };
  assert.equal(previousContract(renewal, [current, { id: "b", status: "sent" as const, end_date: "2029-04-01", notice_days: 30 }])?.id, "a");
  assert.equal(offerOpen(renewal, current, "2026-09-30"), false);
  assert.equal(offerOpen(renewal, current, "2026-10-01"), true);
  assert.equal(offerOpen(renewal, null, "2020-01-01"), true);
  assert.equal(declineBy(current), "2027-03-02");
});
