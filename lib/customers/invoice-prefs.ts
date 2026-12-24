/**
 * How a client's accounts-payable team needs its invoices (government, schools, big companies): a plain black-and-white
 * PDF their scanning system can read, the mailbox invoices go to, and the person to mark them for. Pure.
 */
export interface InvoicePrefs { plain: boolean; apEmail: string; attention: string }

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function readInvoicePrefs(v: unknown): InvoicePrefs {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const s = (x: unknown, max: number) => (typeof x === "string" ? x.replace(/[\r\n]+/g, " ").trim().slice(0, max) : "");
  const email = s(o.ap_email, 200).toLowerCase();
  return { plain: o.plain === true, apEmail: EMAIL.test(email) ? email : "", attention: s(o.attention, 80) };
}

/** What to store (empty values left out). Throws a plain-English message when the email isn't one. */
export function cleanInvoicePrefs(input: { plain?: unknown; apEmail?: unknown; attention?: unknown }): Record<string, unknown> {
  const email = String(input.apEmail ?? "").trim().toLowerCase();
  if (email && !EMAIL.test(email)) throw new Error(`“${email}” isn't a valid email address.`);
  const attention = String(input.attention ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, 80);
  return { ...(input.plain === true ? { plain: true } : {}), ...(email ? { ap_email: email } : {}), ...(attention ? { attention } : {}) };
}
