import "server-only";
import type { SyncContext } from "@/lib/integrations/runtime";
import { xeroDate } from "@/lib/integrations/xero";
import { xeroGetPaced as xeroGet } from "./xero-paced";

/**
 * Business Sales: income from Xero per month, ex GST, two ways (the seller picks whichever matches their Xero):
 *  · by income account (e.g. "Catering income") — from the lines of sales invoices, "receive money" bank
 *    transactions and sales credit notes, by account code (revenue accounts only)
 *  · by customer (e.g. Ordermentum) — the income lines of the same documents, by who paid (money received that
 *    isn't income — loans, transfers, refunds coded elsewhere — isn't counted)
 *  · split: each income account by customer (ref "code|contactId"), so an account can be taken without some
 *    customers — e.g. 77 Coffee Beans without the Square deposits already counted from Square
 * Saved to sale_xero_income (kind 'account' | 'contact' | 'split').
 */
interface Line { AccountCode?: string; LineAmount?: number; TaxAmount?: number; Description?: string }
interface Doc { InvoiceID?: string; BankTransactionID?: string; CreditNoteID?: string; InvoiceNumber?: string; CreditNoteNumber?: string; Reference?: string; Type?: string; Status?: string; Date?: string; DateString?: string; SubTotal?: number; LineAmountTypes?: string; Contact?: { ContactID?: string; Name?: string }; LineItems?: Line[] }

/** A line's amount ex GST: on tax-inclusive documents the tax is inside LineAmount. */
export function lineExGst(doc: { LineAmountTypes?: string }, l: Line): number {
  const amt = Number(l.LineAmount ?? 0) || 0;
  return doc.LineAmountTypes === "Inclusive" ? amt - (Number(l.TaxAmount ?? 0) || 0) : amt;
}

export async function syncXeroIncome(ctx: SyncContext, months = 37): Promise<{ accounts: number; customers: number }> {
  const from = new Date(); from.setUTCDate(1); from.setUTCMonth(from.getUTCMonth() - (months - 1));
  const y = from.getUTCFullYear(), m = from.getUTCMonth() + 1;
  const since = `DateTime(${y},${m},1)`;
  const fromDay = `${y}-${String(m).padStart(2, "0")}-01`;

  const acc = await xeroGet<{ Accounts?: { Code?: string; Name: string; Class?: string; Status?: string }[] }>(ctx, "/Accounts", { where: 'Class=="REVENUE"' });
  const revenue = new Map((acc.Accounts ?? []).filter((a) => a.Code).map((a) => [a.Code!, a.Name]));

  type Kind = "account" | "contact" | "split";
  const by = new Map<string, { kind: Kind; ref: string; name: string; months: Map<string, number> }>();
  const add = (kind: Kind, ref: string | undefined, name: string | undefined, date: string | null, amt: number) => {
    if (!ref || !date || !amt) return;
    const k = `${kind}|${ref}`;
    let r = by.get(k);
    if (!r) { r = { kind, ref, name: (name || ref).slice(0, 200), months: new Map() }; by.set(k, r); }
    const mk = `${date.slice(0, 7)}-01`;
    r.months.set(mk, (r.months.get(mk) ?? 0) + amt);
  };
  // each income line with its wording, for income by keyword (e.g. "coffee cart")
  const lines: { organisation_id: string; doc_type: string; doc_id: string | null; doc_number: string | null; day: string; month: string; contact_id: string | null; contact_name: string | null; account_code: string; description: string | null; reference: string | null; amount: number }[] = [];
  const take = (d: Doc, sign: 1 | -1, docType: "invoice" | "bank" | "credit") => {
    const date = xeroDate(d.Date, d.DateString);
    const cid = d.Contact?.ContactID, cname = d.Contact?.Name;
    for (const l of d.LineItems ?? []) {
      if (!l.AccountCode || !revenue.has(l.AccountCode)) continue;
      const v = sign * lineExGst(d, l);
      add("account", l.AccountCode, `${l.AccountCode} · ${revenue.get(l.AccountCode)}`, date, v);
      add("contact", cid, cname, date, v);
      if (cid) add("split", `${l.AccountCode}|${cid}`, cname, date, v);
      if (date && Math.abs(v) >= 0.005) lines.push({ organisation_id: ctx.org.id, doc_type: docType, doc_id: d.InvoiceID ?? d.BankTransactionID ?? d.CreditNoteID ?? null,
        doc_number: (d.InvoiceNumber ?? d.CreditNoteNumber ?? null)?.slice(0, 60) ?? null, day: date.slice(0, 10), month: `${date.slice(0, 7)}-01`, contact_id: cid ?? null,
        contact_name: cname?.slice(0, 200) ?? null, account_code: l.AccountCode, description: l.Description?.slice(0, 1000) ?? null, reference: d.Reference?.slice(0, 300) ?? null, amount: Math.round(v * 100) / 100 });
    }
  };

  for (let page = 1; page <= 200; page++) {
    const d = await xeroGet<{ BankTransactions?: Doc[] }>(ctx, "/BankTransactions", { where: `Type=="RECEIVE" AND Date>=${since}`, page: String(page) });
    const list = d.BankTransactions ?? [];
    for (const t of list) if (t.Status !== "DELETED" && t.Status !== "VOIDED") take(t, 1, "bank");
    if (list.length < 100) break;
  }
  for (let page = 1; page <= 200; page++) {
    const d = await xeroGet<{ Invoices?: Doc[] }>(ctx, "/Invoices", { where: `Type=="ACCREC" AND Date>=${since}`, Statuses: "AUTHORISED,PAID", page: String(page) });
    const list = d.Invoices ?? [];
    for (const i of list) take(i, 1, "invoice");
    if (list.length < 100) break;
  }
  for (let page = 1; page <= 50; page++) {
    const d = await xeroGet<{ CreditNotes?: Doc[] }>(ctx, "/CreditNotes", { where: `Type=="ACCRECCREDIT" AND Date>=${since}`, page: String(page) });
    const list = d.CreditNotes ?? [];
    for (const c of list) if (c.Status === "AUTHORISED" || c.Status === "PAID") take(c, -1, "credit");
    if (list.length < 100) break;
  }

  const rows = [...by.values()].flatMap((r) => [...r.months.entries()].filter(([, a]) => Math.abs(a) >= 0.005).map(([month, amount]) => ({
    organisation_id: ctx.org.id, kind: r.kind, ref: r.ref, name: r.name, month, amount: Math.round(amount * 100) / 100,
  })));
  const { error: dErr } = await ctx.db.from("sale_xero_income").delete().eq("organisation_id", ctx.org.id).gte("month", fromDay);
  if (dErr) throw new Error(`Couldn't clear the old Xero income: ${dErr.message}`);
  for (let i = 0; i < rows.length; i += 1000) {
    const { error } = await ctx.db.from("sale_xero_income").insert(rows.slice(i, i + 1000));
    if (error) throw new Error(`Couldn't save Xero income: ${error.message}`);
  }
  // the lines need database update 0142; without it the totals above still work
  const { error: lErr } = await ctx.db.from("sale_xero_income_lines").delete().eq("organisation_id", ctx.org.id).gte("month", fromDay);
  if (!lErr) {
    for (let i = 0; i < lines.length; i += 1000) {
      const { error } = await ctx.db.from("sale_xero_income_lines").insert(lines.slice(i, i + 1000));
      if (error) throw new Error(`Couldn't save the Xero income lines: ${error.message}`);
    }
  }
  const vals = [...by.values()];
  return { accounts: vals.filter((v) => v.kind === "account").length, customers: vals.filter((v) => v.kind === "contact").length };
}
