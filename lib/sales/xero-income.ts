import "server-only";
import type { SyncContext } from "@/lib/integrations/runtime";
import { xeroDate, xeroGet } from "@/lib/integrations/xero";

/**
 * Business Sales: income from Xero per month, ex GST, two ways (the seller picks whichever matches their Xero):
 *  · by income account (e.g. "Catering income") — from the lines of sales invoices, "receive money" bank
 *    transactions and sales credit notes, by account code (revenue accounts only)
 *  · by customer (e.g. Ordermentum) — the same documents' totals ex GST, by who paid
 * Saved to sale_xero_income (kind 'account' | 'contact').
 */
interface Line { AccountCode?: string; LineAmount?: number; TaxAmount?: number }
interface Doc { Type?: string; Status?: string; Date?: string; DateString?: string; SubTotal?: number; LineAmountTypes?: string; Contact?: { ContactID?: string; Name?: string }; LineItems?: Line[] }

/** A line's amount ex GST: on tax-inclusive documents the tax is inside LineAmount. */
export function lineExGst(doc: { LineAmountTypes?: string }, l: Line): number {
  const amt = Number(l.LineAmount ?? 0) || 0;
  return doc.LineAmountTypes === "Inclusive" ? amt - (Number(l.TaxAmount ?? 0) || 0) : amt;
}

export async function syncXeroIncome(ctx: SyncContext, months = 13): Promise<{ accounts: number; customers: number }> {
  const from = new Date(); from.setUTCDate(1); from.setUTCMonth(from.getUTCMonth() - (months - 1));
  const y = from.getUTCFullYear(), m = from.getUTCMonth() + 1;
  const since = `DateTime(${y},${m},1)`;
  const fromDay = `${y}-${String(m).padStart(2, "0")}-01`;

  const acc = await xeroGet<{ Accounts?: { Code?: string; Name: string; Class?: string; Status?: string }[] }>(ctx, "/Accounts", { where: 'Class=="REVENUE"' });
  const revenue = new Map((acc.Accounts ?? []).filter((a) => a.Code).map((a) => [a.Code!, a.Name]));

  const by = new Map<string, { kind: "account" | "contact"; ref: string; name: string; months: Map<string, number> }>();
  const add = (kind: "account" | "contact", ref: string | undefined, name: string | undefined, date: string | null, amt: number) => {
    if (!ref || !date || !amt) return;
    const k = `${kind}|${ref}`;
    let r = by.get(k);
    if (!r) { r = { kind, ref, name: (name || ref).slice(0, 200), months: new Map() }; by.set(k, r); }
    const mk = `${date.slice(0, 7)}-01`;
    r.months.set(mk, (r.months.get(mk) ?? 0) + amt);
  };
  const take = (d: Doc, sign: 1 | -1) => {
    const date = xeroDate(d.Date, d.DateString);
    add("contact", d.Contact?.ContactID, d.Contact?.Name, date, sign * (Number(d.SubTotal ?? 0) || 0));
    for (const l of d.LineItems ?? []) if (l.AccountCode && revenue.has(l.AccountCode)) add("account", l.AccountCode, `${l.AccountCode} · ${revenue.get(l.AccountCode)}`, date, sign * lineExGst(d, l));
  };

  for (let page = 1; page <= 200; page++) {
    const d = await xeroGet<{ BankTransactions?: Doc[] }>(ctx, "/BankTransactions", { where: `Type=="RECEIVE" AND Date>=${since}`, page: String(page) });
    const list = d.BankTransactions ?? [];
    for (const t of list) if (t.Status !== "DELETED" && t.Status !== "VOIDED") take(t, 1);
    if (list.length < 100) break;
  }
  for (let page = 1; page <= 200; page++) {
    const d = await xeroGet<{ Invoices?: Doc[] }>(ctx, "/Invoices", { where: `Type=="ACCREC" AND Date>=${since}`, Statuses: "AUTHORISED,PAID", page: String(page) });
    const list = d.Invoices ?? [];
    for (const i of list) take(i, 1);
    if (list.length < 100) break;
  }
  for (let page = 1; page <= 50; page++) {
    const d = await xeroGet<{ CreditNotes?: Doc[] }>(ctx, "/CreditNotes", { where: `Type=="ACCRECCREDIT" AND Date>=${since}`, page: String(page) });
    const list = d.CreditNotes ?? [];
    for (const c of list) if (c.Status === "AUTHORISED" || c.Status === "PAID") take(c, -1);
    if (list.length < 100) break;
  }

  const rows = [...by.values()].flatMap((r) => [...r.months.entries()].filter(([, a]) => Math.abs(a) >= 0.005).map(([month, amount]) => ({
    organisation_id: ctx.org.id, kind: r.kind, ref: r.ref, name: r.name, month, amount: Math.round(amount * 100) / 100,
  })));
  const { error: dErr } = await ctx.db.from("sale_xero_income").delete().eq("organisation_id", ctx.org.id).gte("month", fromDay);
  if (dErr) throw new Error(/sale_xero_income/.test(dErr.message) ? "Run the database update 0139_sale_areas_income.sql first." : dErr.message);
  for (let i = 0; i < rows.length; i += 1000) {
    const { error } = await ctx.db.from("sale_xero_income").insert(rows.slice(i, i + 1000));
    if (error) throw new Error(`Couldn't save Xero income: ${error.message}`);
  }
  const vals = [...by.values()];
  return { accounts: vals.filter((v) => v.kind === "account").length, customers: vals.filter((v) => v.kind === "contact").length };
}
