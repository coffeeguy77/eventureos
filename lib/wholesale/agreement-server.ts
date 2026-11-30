import "server-only";
import { buildAgreementMd, cleanSchedule, readAgreementTemplate } from "./agreement";
import { hashAgreement } from "./agreement-hash";
import type { ContractRow } from "./contracts";

/** Columns every signing screen needs. */
export const SIGN_COLS = "id, customer_id, organisation_id, title, status, start_date, end_date, term_months, auto_renew, notice_days, contact_name, contact_email, signed, signed_on, signed_by, price_per_kg, price_note, minimum_kg_month, equipment, document_path, document_name, visible_to_customer, reminder_opt_in, reminder_days, reminder_email, reminder_opted_at, reminder_sent_for, schedule, guarantor_required, agreement_md, agreement_hash, sent_at, customer_signature, supplier_signature, guarantor_signature";

/**
 * The agreement text for a contract and its hash. Once anyone has signed, the frozen text is used, so later changes to
 * the business's standard wording never change a signed (or half-signed) agreement.
 */
export function agreementText(c: ContractRow, orgSettings: unknown, orgName: string): { md: string; hash: string; frozen: boolean } {
  if (c.agreement_md) return { md: c.agreement_md, hash: c.agreement_hash || hashAgreement(c.agreement_md), frozen: true };
  const md = buildAgreementMd({
    title: c.title, start_date: c.start_date, term_months: c.term_months, auto_renew: c.auto_renew, notice_days: c.notice_days,
    schedule: cleanSchedule(c.schedule), equipment: Array.isArray(c.equipment) ? c.equipment : [], guarantor_required: !!c.guarantor_required,
  }, readAgreementTemplate(orgSettings), orgName);
  return { md, hash: hashAgreement(md), frozen: false };
}

/** Everyone who has to sign has signed. */
export const fullySigned = (c: Pick<ContractRow, "customer_signature" | "supplier_signature" | "guarantor_signature" | "guarantor_required">) =>
  !!c.customer_signature && !!c.supplier_signature && (!c.guarantor_required || !!c.guarantor_signature);
