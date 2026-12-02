/**
 * Messages that arrive in a conversation but don't need a reply: calendar responses ("Accepted: Coffee Cart…"),
 * out-of-office and auto replies, payment confirmations, receipts and remittance advice, booking/course
 * confirmations, and mail from no-reply senders. They still go in the conversation; they just don't mark it
 * "Needs reply". Pure — used by the Gmail sync and tests.
 */
export interface AutoMailInput { subject?: string | null; from_email?: string | null; headers?: { auto_submitted?: string | null } | null }

const CALENDAR = /^(accepted|declined|tentative(ly accepted)?|updated invitation|invitation|new event|cancell?ed event|event cancell?ed)\s*(\(|:)/i;
const AUTO_REPLY = /^(automatic reply|auto[- ]?reply|autoreply|out of (the )?office|away from the office|on leave|annual leave)\b/i;
const CONFIRMATION = /\b(payment (confirmation|received|receipt|successful)|receipt (for|from)|your receipt|tax receipt|remittance( advice)?|course confirmation|booking confirmation|order confirmation|delivery (notification|confirmation)|read:)\b/i;
const NO_REPLY = /^(no-?reply|do-?not-?reply|donotreply|mailer-daemon|postmaster|notifications?|bounce[s]?)([-_.+]|@)/i;

export function isAutoMessage(m: AutoMailInput): { auto: boolean; reason: string | null } {
  const subject = (m.subject ?? "").replace(/^(re|fw|fwd)\s*:\s*/i, "").trim();
  const from = (m.from_email ?? "").trim().toLowerCase();
  const auto = (m.headers?.auto_submitted ?? "").trim().toLowerCase();
  if (auto && auto !== "no") return { auto: true, reason: "sent automatically" };
  if (CALENDAR.test(subject)) return { auto: true, reason: "calendar response" };
  if (AUTO_REPLY.test(subject)) return { auto: true, reason: "auto reply" };
  if (CONFIRMATION.test(subject)) return { auto: true, reason: "confirmation or receipt" };
  if (NO_REPLY.test(from)) return { auto: true, reason: "no-reply sender" };
  return { auto: false, reason: null };
}
