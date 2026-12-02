import { test } from "node:test";
import assert from "node:assert/strict";
import { isAutoMessage } from "./auto-mail";

const yes = (subject: string, from = "person@example.com.au", auto: string | null = null) => assert.equal(isAutoMessage({ subject, from_email: from, headers: { auto_submitted: auto } }).auto, true, subject);
const no = (subject: string, from = "person@example.com.au", auto: string | null = null) => assert.equal(isAutoMessage({ subject, from_email: from, headers: { auto_submitted: auto } }).auto, false, subject);

test("calendar responses, auto replies, confirmations and no-reply senders don't need a reply", () => {
  yes("Accepted: Coffee Cart: ANU Medical School (Canberra Hospital)");
  yes("Declined: Coffee Van | Grace Harvey");
  yes("Tentative: Coffee Cart | Kellie-marie Keys");
  yes("Automatic reply: Coffee cart booking");
  yes("Out of Office: Quote 1049");
  yes("Royal Canberra Golf Club - Payment Confirmation");
  yes("Remittance Advice - Bean Culture");
  yes("Course Confirmation for B-AU-SO10187481-12");
  yes("Anything", "noreply@square.com");
  yes("Your quote", "person@example.com.au", "auto-replied");
});

test("real customer email still needs a reply", () => {
  no("Coffee Cart Hire");
  no("Coffee cart hire - KPMG Canberra");
  no("RE: Invoice INV-4075 from Bean Culture Pty Ltd T/A Web Culture");
  no("Re: Coffee Cart | Nikki Horner — can we remove the signage?");
  no("Invoice query", "accounts@business.com.au");
  no("Booking enquiry for 12 December");
  no("Your quote", "person@example.com.au", "no");
});
