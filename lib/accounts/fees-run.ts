import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { money, todayISO } from "@/lib/format";
import { feeDue, feeRateFor, readFees, type FeeSettings } from "./core";
import { OWING } from "./server";

/**
 * Account-keeping fees on overdue invoices, raised as one fee invoice per customer. Used by "Raise fee invoice" on a
 * customer's account and by the nightly run (Accounts → Fees & terms → "Charge it automatically").
 * Never charges the same month twice (account_fees), never charges a fee on a fee invoice, and skips invoices issued
 * before the "from" date when one is set.
 */
type Org = { id: string; currency: string | null; timezone: string | null; settings: unknown };
export interface FeeRaise { id: string; number: string; total: number; lines: number }

export async function raiseFeesFor(db: SupabaseClient, org: Org, customerId: string, o: { actorId: string | null; status: "draft" | "awaiting_payment"; fees?: FeeSettings }): Promise<FeeRaise | null> {
  const fees = o.fees ?? readFees(org.settings);
  const rate = feeRateFor(fees, customerId);
  if (!fees.enabled || rate <= 0) return null;
  const cur = org.currency || "AUD";
  const today = todayISO(org.timezone || "Australia/Sydney");
  const [{ data: invs, error: e0 }, { data: charged, error: e2 }] = await Promise.all([
    db.from("invoices").select("id, number, issue_date, due_date, balance, status").eq("organisation_id", org.id).eq("customer_id", customerId).in("status", OWING).gt("balance", 0).lt("due_date", today).limit(1000),
    db.from("account_fees").select("invoice_id, fee_invoice_id, months").eq("organisation_id", org.id).eq("customer_id", customerId),
  ]);
  if (e0) throw new Error(e0.message);
  if (e2) throw new Error(e2.message);
  const done = new Map<string, number>();
  const feeInvoices = new Set<string>();
  for (const c of (charged ?? []) as { invoice_id: string; fee_invoice_id: string | null; months: number }[]) {
    done.set(c.invoice_id, (done.get(c.invoice_id) ?? 0) + c.months);
    if (c.fee_invoice_id) feeInvoices.add(c.fee_invoice_id);
  }
  const owing = ((invs ?? []) as { id: string; number: string; issue_date: string | null; due_date: string | null; balance: number }[])
    .filter((i) => !feeInvoices.has(i.id) && (!fees.from || (i.issue_date ?? "") >= fees.from))
    .map((i) => ({ ...i, balance: Number(i.balance) }));
  const due = owing.map((i) => ({ i, f: feeDue(i, today, rate, fees.grace_days, done.get(i.id) ?? 0) })).filter((x) => x.f.amount > 0);
  if (!due.length) return null;

  const lines = due.map(({ i, f }) => ({
    description: `Account-keeping fee — invoice ${i.number} overdue (${money(i.balance, cur)} owing): ${rate}% × ${f.months} month${f.months === 1 ? "" : "s"}`,
    quantity: 1, unit_amount: f.amount, line_amount: f.amount, tax_rate: fees.gst ? 10 : 0, inc: true as const, ...(fees.account_code ? { account_code: fees.account_code } : {}),
  }));
  const total = Math.round(lines.reduce((a, l) => a + l.unit_amount, 0) * 100) / 100;
  const subtotal = fees.gst ? Math.round((total / 1.1) * 100) / 100 : total;
  const terms = Number((org.settings as { default_payment_terms_days?: number } | null)?.default_payment_terms_days ?? 14) || 14;
  const dueDate = new Date(`${today}T00:00:00Z`); dueDate.setUTCDate(dueDate.getUTCDate() + terms);
  const { data: inv, error } = await db.from("invoices").insert({
    organisation_id: org.id, customer_id: customerId, kind: "other", issue_date: today, due_date: dueDate.toISOString().slice(0, 10),
    subtotal, tax_total: Math.round((total - subtotal) * 100) / 100, total, status: o.status, currency: cur, created_by: o.actorId, line_items: lines,
  }).select("id, number").single();
  if (error) throw new Error(`Couldn't create the fee invoice: ${error.message}`);
  const { error: e3 } = await db.from("account_fees").insert(due.map(({ i, f }) => ({
    organisation_id: org.id, customer_id: customerId, invoice_id: i.id, fee_invoice_id: inv.id, months: f.months, percent: rate, balance: i.balance, amount: f.amount, created_by: o.actorId,
  })));
  if (e3) { await db.from("invoices").delete().eq("id", inv.id).eq("organisation_id", org.id); throw new Error(e3.message); }
  await db.from("collection_notes").insert({ organisation_id: org.id, customer_id: customerId, kind: "note", body: `Account-keeping fee of ${money(total, cur)} raised on ${inv.number}${o.status === "draft" ? " (draft)" : ""}${o.actorId ? "" : " automatically"}.` });
  return { id: inv.id as string, number: inv.number as string, total, lines: lines.length };
}

/**
 * Nightly: for every business that charges fees automatically, raise what has fallen due — as a draft to check, or
 * raised and emailed to the customer. One fee invoice per customer per run; a customer's fee invoice only grows by a
 * month at a time, so this settles to one a month per overdue customer.
 */
export async function runAutoFees(db: SupabaseClient, budgetMs = 40_000): Promise<Record<string, unknown>> {
  const started = Date.now();
  const out: Record<string, unknown> = {};
  const { data: orgs, error } = await db.from("organisations").select("id, name, currency, timezone, settings").not("settings->collections->fees", "is", null);
  if (error) return { error: error.message };
  for (const org of (orgs ?? []) as (Org & { name: string })[]) {
    const fees = readFees(org.settings);
    if (!fees.enabled || fees.auto === "off") continue;
    const today = todayISO(org.timezone || "Australia/Sydney");
    const res = { raised: 0, total: 0, emailed: 0, errors: [] as string[] };
    try {
      let q = db.from("invoices").select("customer_id").eq("organisation_id", org.id).in("status", OWING).gt("balance", 0).lt("due_date", today).limit(5000);
      if (fees.from) q = q.gte("issue_date", fees.from);
      const { data: rows, error: e1 } = await q;
      if (e1) throw new Error(e1.message);
      const customers = [...new Set(((rows ?? []) as { customer_id: string | null }[]).map((r) => r.customer_id).filter((x): x is string => !!x))];
      for (const customerId of customers) {
        if (Date.now() - started > budgetMs) { res.errors.push("Ran out of time — the rest go tomorrow."); break; }
        try {
          const r = await raiseFeesFor(db, org, customerId, { actorId: null, status: fees.auto === "send" ? "awaiting_payment" : "draft", fees });
          if (!r) continue;
          res.raised++; res.total = Math.round((res.total + r.total) * 100) / 100;
          await db.from("activity_logs").insert({ organisation_id: org.id, actor_type: "system", action: "invoice.created", entity_type: "invoice", entity_id: r.id, customer_id: customerId,
            summary: `Account-keeping fees of ${money(r.total, org.currency || "AUD")} raised automatically on ${r.number}${fees.auto === "draft" ? " (draft)" : ""}`, metadata: { kind: "account_fee", total: r.total, auto: true } });
          if (fees.auto === "send") {
            const { deliverInvoice, invoiceRecipients, invoiceWords, loadInvoiceForSend } = await import("@/lib/invoices/deliver");
            const full = await loadInvoiceForSend(db, r.id);
            if (full) {
              const w = await invoiceWords(db, full, await invoiceRecipients(db, full));
              const sent = await deliverInvoice(db, r.id, {
                kind: "invoice", actor: "Account-keeping fee",
                subject: `Account-keeping fee — invoice ${r.number} from ${org.name}`,
                message: `Hi ${w.first_name},\n\nYour account has overdue invoices, so an account-keeping fee of ${w.amount} has been charged under our terms and conditions of trade. The attached link shows what it covers.\n\nPaying the overdue invoices stops any further fees. If you think this is a mistake, or you'd like to talk about a payment plan, just reply to this email.\n\nKind regards,\n${org.name}`,
              });
              if (sent.ok) res.emailed++; else res.errors.push(`${r.number}: ${sent.error}`);
            }
          }
        } catch (e) { res.errors.push(e instanceof Error ? e.message : String(e)); }
      }
    } catch (e) { res.errors.push(e instanceof Error ? e.message : String(e)); }
    out[org.id] = res;
  }
  return out;
}
