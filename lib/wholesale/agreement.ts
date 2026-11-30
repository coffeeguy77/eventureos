/**
 * Digital supply agreements — builds the exact agreement text (a small Markdown subset) from the business's standard
 * wording plus one customer's Schedule. The same text is shown in the office, shown to the customer, and hashed when
 * anyone signs, so everybody signs exactly what they read. Pure (no database) so it can be tested.
 *
 * Markdown subset (see components/wholesale/agreement-doc.tsx): # / ## / ### headings, paragraphs, **bold**,
 * pipe tables, "1.1 " numbered clauses, "(a) " sub-clauses and "- " bullets.
 *
 * Tokens in the standard wording: {{term_months}} {{notice_days}} {{supplier}}.
 */
import { addMonths, type ContractEquipment } from "./contracts";

export interface AgreementTemplate { intro_md: string; terms_md: string; row_labels: string[] }
export interface ScheduleRow { label: string; value: string }
export interface ScheduleProduct { name: string; price: string }
export interface Schedule { rows: ScheduleRow[]; products: ScheduleProduct[]; notes_md: string }
export interface Signature { name: string; position: string | null; email: string | null; method: "draw" | "type"; image: string | null; at: string; ip: string | null; ua: string | null; hash: string }

/** Rows whose value comes from the Term fields, not typed into the Schedule. */
export const COMPUTED_ROWS = ["Start Date", "Initial Term"] as const;
export const isComputed = (label: string) => COMPUTED_ROWS.some((r) => r.toLowerCase() === label.trim().toLowerCase());

export const DEFAULT_ROW_LABELS = [
  "Customer legal name", "ABN", "Trading name and premises address", "Contact name, email and phone", "Accounts email",
  "Start Date", "Initial Term", "Minimum Monthly Commitment", "Delivery", "Payment terms", "Interest on overdue amounts",
  "Equipment Rental Value", "Base Index", "Green Coffee Factor", "Guarantor(s)",
];

const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\r\n?/g, "\n").slice(0, max) : "");

/** The business's standard wording (organisations.settings.wholesale.agreement). */
export function readAgreementTemplate(settings: unknown): AgreementTemplate {
  const w = (((settings ?? {}) as Record<string, unknown>).wholesale ?? {}) as Record<string, unknown>;
  const a = (w.agreement ?? {}) as Record<string, unknown>;
  const labels = Array.isArray(a.row_labels) ? a.row_labels.filter((x): x is string => typeof x === "string").map((x) => x.trim().slice(0, 120)).filter(Boolean) : [];
  return { intro_md: str(a.intro_md, 4000), terms_md: str(a.terms_md, 80000), row_labels: labels.length ? labels.slice(0, 40) : DEFAULT_ROW_LABELS };
}

/** Tidy a Schedule from the office editor (or the database). */
export function cleanSchedule(v: unknown): Schedule {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const rows = (Array.isArray(o.rows) ? o.rows : []).slice(0, 40).map((r) => {
    const x = (r && typeof r === "object" ? r : {}) as Record<string, unknown>;
    return { label: str(x.label, 120).trim(), value: str(x.value, 600).trim() };
  }).filter((r) => r.label);
  const products = (Array.isArray(o.products) ? o.products : []).slice(0, 60).map((r) => {
    const x = (r && typeof r === "object" ? r : {}) as Record<string, unknown>;
    return { name: str(x.name, 160).trim(), price: str(x.price, 80).trim() };
  }).filter((r) => r.name);
  return { rows, products, notes_md: str(o.notes_md, 20000).trim() };
}

/** A new contract's Schedule rows, in the template's order. */
export function blankSchedule(t: AgreementTemplate): Schedule {
  return { rows: t.row_labels.map((label) => ({ label, value: "" })), products: [], notes_md: "" };
}

const cell = (s: string) => s.replace(/\|/g, "/").replace(/\n+/g, " ").trim() || " ";
const money = (n: number | null | undefined) => (n == null ? "" : `$${Number(n).toLocaleString("en-AU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);

export interface AgreementInput {
  title: string; start_date: string | null; term_months: number; auto_renew: boolean; notice_days: number;
  schedule: Schedule; equipment: (ContractEquipment & { condition?: string | null })[]; guarantor_required: boolean;
}

/** Value of a computed Schedule row. */
export function computedValue(label: string, c: Pick<AgreementInput, "start_date" | "term_months" | "auto_renew" | "notice_days">): string {
  if (label.trim().toLowerCase() === "start date") return c.start_date ? new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${c.start_date}T00:00:00Z`)) : "";
  const t = c.term_months;
  return c.auto_renew
    ? `${t} months from the Start Date, renewing automatically for further ${t}-month terms unless notice is given at least ${c.notice_days} days before the end (clause 2)`
    : `${t} months from the Start Date`;
}

/** The full agreement text — what is shown, signed and hashed. */
export function buildAgreementMd(c: AgreementInput, t: AgreementTemplate, supplier: string): string {
  const fill = (s: string) => s.replace(/\{\{\s*term_months\s*\}\}/g, String(c.term_months)).replace(/\{\{\s*notice_days\s*\}\}/g, String(c.notice_days)).replace(/\{\{\s*supplier\s*\}\}/g, supplier);
  const out: string[] = [`# ${c.title}`, ""];
  if (t.intro_md.trim()) out.push(fill(t.intro_md.trim()), "");
  out.push("## Schedule", "", "| Item | Details |", "|---|---|");
  for (const r of c.schedule.rows) out.push(`| ${cell(r.label)} | ${cell(isComputed(r.label) ? computedValue(r.label, c) : r.value)} |`);
  out.push("");
  if (c.schedule.products.length) {
    out.push("**Products and prices**", "", "| Product | Price |", "|---|---|");
    for (const p of c.schedule.products) out.push(`| ${cell(p.name)} | ${cell(p.price)} |`);
    out.push("");
  }
  if (c.equipment.length) {
    out.push("**Equipment**", "", "| Qty | Item | Serial numbers | Condition at delivery | Replacement Value each (ex GST) |", "|---|---|---|---|---|");
    for (const e of c.equipment) out.push(`| ${e.qty} | ${cell(e.item)} | ${cell(e.serial ?? "")} | ${cell(e.condition ?? "")} | ${cell(money(e.value))} |`);
    out.push("");
  }
  if (c.schedule.notes_md) out.push(fill(c.schedule.notes_md), "");
  if (t.terms_md.trim()) out.push(fill(t.terms_md.trim()), "");
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

/** End of the first term from the start date. */
export const termEnd = (start: string, months: number) => addMonths(start, months);

/** What still has to be filled in before it can go to the customer. */
export function missingForSigning(c: AgreementInput, t: AgreementTemplate): string[] {
  const miss: string[] = [];
  const blank = (s: string) => !s.trim() || /_{2,}/.test(s);
  if (!t.terms_md.trim()) miss.push("The agreement wording (Wholesale → Settings → Supply agreement wording)");
  if (!c.start_date) miss.push("Start date");
  for (const r of c.schedule.rows) if (!isComputed(r.label) && blank(r.value)) miss.push(r.label);
  for (const p of c.schedule.products) if (blank(p.price)) miss.push(`Price for ${p.name}`);
  for (const e of c.equipment) if (e.value == null) miss.push(`Replacement value for ${e.item}`);
  if (/_{2,}/.test(c.schedule.notes_md)) miss.push("Blanks (__) in the Schedule notes");
  return miss;
}

/** Tidy a signature coming from a browser. Drawn signatures are PNG data URLs (kept under ~300 KB). */
export function cleanSignatureInput(v: unknown): { name: string; position: string | null; email: string | null; method: "draw" | "type"; image: string | null } | string {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const name = str(o.name, 120).trim();
  if (name.length < 2) return "Type your full name.";
  const method = o.method === "draw" ? "draw" : "type";
  const image = method === "draw" ? str(o.image, 400_000) : "";
  if (method === "draw" && !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(image)) return "Draw your signature in the box, or switch to typing your name.";
  const email = str(o.email, 200).trim().toLowerCase() || null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "That email address doesn't look right.";
  return { name, position: str(o.position, 120).trim() || null, email, method, image: method === "draw" ? image : null };
}
