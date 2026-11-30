/**
 * Wholesale supply agreements — the date rules, shared by the office screens, the customer's portal and the
 * renewal-reminder job. Pure functions (no database) so they can be tested.
 *
 *  - A term that auto-renews and has passed its end date rolls on by `term_months` until it covers today.
 *  - Notice must be given at least `notice_days` before the term ends to stop it renewing.
 *  - The customer's own reminder (opt-in only) goes `reminder_days` before the term ends — once per term.
 */

export interface ContractEquipment { item: string; qty: number; serial?: string | null; value?: number | null; condition?: string | null }
export interface ContractRow {
  id: string; customer_id: string; title: string; status: "draft" | "sent" | "active" | "ended";
  start_date: string | null; end_date: string | null; term_months: number; auto_renew: boolean; notice_days: number;
  contact_name: string | null; contact_email: string | null; signed: boolean; signed_on: string | null; signed_by: string | null;
  price_per_kg: number | null; price_note: string | null; minimum_kg_month: number | null; equipment: ContractEquipment[];
  document_path: string | null; document_name: string | null; visible_to_customer: boolean;
  reminder_opt_in: boolean; reminder_days: number; reminder_email: string | null; reminder_opted_at: string | null; reminder_sent_for: string | null;
  notes: string | null;
  // digital signing (0129) — optional so older selects still type-check
  schedule?: unknown; guarantor_required?: boolean; agreement_md?: string | null; agreement_hash?: string | null; sent_at?: string | null;
  customer_signature?: SignatureJson | null; supplier_signature?: SignatureJson | null; guarantor_signature?: SignatureJson | null;
}
export interface SignatureJson { name: string; position: string | null; email: string | null; method: "draw" | "type"; image: string | null; at: string; ip: string | null; ua: string | null; hash: string }

const ISO = /^\d{4}-\d{2}-\d{2}$/;
export const isIsoDate = (s: unknown): s is string => typeof s === "string" && ISO.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));

/** Add whole months to a date (day clamped to the month's last day, e.g. 31 Jan + 1 month = 28/29 Feb). */
export function addMonths(iso: string, months: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const total = (y * 12 + (m - 1)) + months;
  const ny = Math.floor(total / 12), nm = total % 12;
  const last = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  return `${ny}-${String(nm + 1).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`;
}
export function addDays(iso: string, days: number): string {
  const t = Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000;
  return new Date(t).toISOString().slice(0, 10);
}
export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`)) / 86_400_000);
}

/** The current term: an auto-renewing agreement past its end rolls forward a whole term at a time. */
export function currentTerm(c: Pick<ContractRow, "start_date" | "end_date" | "term_months" | "auto_renew" | "status">, today: string): { start: string | null; end: string | null; renewals: number; lapsed: boolean } {
  if (!c.end_date) return { start: c.start_date, end: null, renewals: 0, lapsed: false };
  let end = c.end_date, start = c.start_date, renewals = 0;
  if (c.status === "active" && c.auto_renew) {
    while (end < today && renewals < 100) { start = end; end = addMonths(end, c.term_months); renewals++; }
  }
  return { start, end, renewals, lapsed: end < today };
}

/** Last day to give notice so the agreement doesn't renew (null when it doesn't auto-renew or has no end date). */
export function noticeDeadline(c: Pick<ContractRow, "auto_renew" | "notice_days">, termEnd: string | null): string | null {
  if (!termEnd || !c.auto_renew) return null;
  return addDays(termEnd, -c.notice_days);
}

/** When the customer's opt-in reminder is due for this term (null when they haven't asked for one). */
export function reminderDue(c: Pick<ContractRow, "reminder_opt_in" | "reminder_days" | "reminder_sent_for" | "status">, termEnd: string | null, today: string): boolean {
  if (!c.reminder_opt_in || c.status !== "active" || !termEnd) return false;
  if (c.reminder_sent_for === termEnd) return false;              // already sent for this term
  return today >= addDays(termEnd, -c.reminder_days) && today <= termEnd;
}

/** Plain-English state for lists. */
export function contractState(c: Pick<ContractRow, "status" | "start_date" | "end_date" | "term_months" | "auto_renew" | "notice_days">, today: string):
  { label: string; tone: "green" | "amber" | "red" | "slate" | "neutral"; end: string | null; notice: string | null; daysToEnd: number | null } {
  if (c.status === "draft") return { label: "Draft", tone: "neutral", end: c.end_date, notice: null, daysToEnd: null };
  if (c.status === "sent") return { label: "Out for signing", tone: "amber", end: c.end_date, notice: null, daysToEnd: null };
  if (c.status === "ended") return { label: "Ended", tone: "slate", end: c.end_date, notice: null, daysToEnd: null };
  const t = currentTerm(c, today);
  const notice = noticeDeadline(c, t.end);
  const daysToEnd = t.end ? daysBetween(today, t.end) : null;
  if (!t.end) return { label: "Active (no end date)", tone: "green", end: null, notice: null, daysToEnd: null };
  if (t.lapsed) return { label: "Term ended", tone: "red", end: t.end, notice, daysToEnd };
  if (notice && today > notice) return { label: "Renewing — notice period passed", tone: "amber", end: t.end, notice, daysToEnd };
  if (daysToEnd !== null && daysToEnd <= 90) return { label: c.auto_renew ? "Renews soon" : "Ends soon", tone: "amber", end: t.end, notice, daysToEnd };
  return { label: "Active", tone: "green", end: t.end, notice, daysToEnd };
}

/** Tidy the equipment list typed in the office. */
export function cleanEquipment(v: unknown): ContractEquipment[] {
  if (!Array.isArray(v)) return [];
  const out: ContractEquipment[] = [];
  for (const r of v.slice(0, 50)) {
    const o = (r && typeof r === "object" ? r : {}) as Record<string, unknown>;
    const item = String(o.item ?? "").trim().slice(0, 160);
    if (!item) continue;
    const qty = Math.max(1, Math.min(999, Math.round(Number(o.qty) || 1)));
    const serial = String(o.serial ?? "").trim().slice(0, 120) || null;
    const val = String(o.value ?? "").trim() === "" ? null : Number(o.value);
    const condition = String(o.condition ?? "").trim().slice(0, 240) || null;
    out.push({ item, qty, serial, value: val !== null && Number.isFinite(val) && val >= 0 ? Math.round(val * 100) / 100 : null, condition });
  }
  return out;
}

/* ---------------- Renewal offers (clauses 2.5 and 2.6 of the standard wording) ---------------- */

/** How far ahead of the current term's end a renewal is offered to the customer. */
export const RENEWAL_OFFER_MONTHS = 6;

/** The agreement a renewal follows: the customer's active one ending on or before the renewal starts (latest first). */
export function previousContract<T extends Pick<ContractRow, "id" | "status" | "end_date">>(renewal: Pick<ContractRow, "id" | "start_date">, all: T[]): T | null {
  if (!renewal.start_date) return null;
  return all.filter((x) => x.id !== renewal.id && x.status === "active" && x.end_date && x.end_date <= renewal.start_date!)
    .sort((a, b) => (b.end_date! > a.end_date! ? 1 : -1))[0] ?? null;
}

/** A sent renewal is shown to the customer from 6 months before the current term ends (straight away when there's no current one). */
export function offerOpen(renewal: Pick<ContractRow, "id" | "start_date">, prev: Pick<ContractRow, "end_date"> | null, today: string): boolean {
  if (!prev?.end_date) return true;
  return today >= addMonths(prev.end_date, -RENEWAL_OFFER_MONTHS);
}

/** Last day the customer can decline (notice under clause 2.2): notice_days before the current term ends. */
export function declineBy(prev: Pick<ContractRow, "end_date" | "notice_days"> | null): string | null {
  return prev?.end_date ? addDays(prev.end_date, -Math.max(0, prev.notice_days ?? 0)) : null;
}
