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
  const due = owing.map((i) => ({ i, f: feeDue(i, today, rate, fees.grace_days, done.get(i.id) ?? 0, fees.not_before) })).filter((x) => x.f.amount > 0);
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

/**
 * The one-off warning before fees start: every customer with overdue invoices gets one email listing them, the date
 * the fee starts and what it will cost if they stay unpaid, with their statement link to pay. Sent once per customer
 * (recorded in collection_emails as "fee_notice"); customers with no email address are skipped and counted.
 */
export async function runFeeNotices(db: SupabaseClient, budgetMs = 150_000): Promise<Record<string, unknown>> {
  const started = Date.now();
  const out: Record<string, unknown> = {};
  const { data: orgs, error } = await db.from("organisations").select("id, name, slug, currency, timezone, settings, logo_url, brand_colour, contact_email").not("settings->collections->fees", "is", null);
  if (error) return { error: error.message };
  const { fmtDate } = await import("@/lib/format");
  const { daysBetween, feeStart, bankFor, readTerms } = await import("./core");
  const { statementUrl } = await import("./statement");
  const { statementEmail } = await import("@/lib/email/templates");
  const { sendEmail } = await import("@/lib/email/send");
  const { appBaseUrl } = await import("@/lib/integrations/registry");
  for (const org of (orgs ?? []) as (Org & { name: string; slug: string | null; logo_url: string | null; brand_colour: string | null; contact_email: string | null })[]) {
    const fees = readFees(org.settings);
    const tz = org.timezone || "Australia/Sydney";
    const today = todayISO(tz);
    if (!fees.enabled || !fees.notice_on || today < fees.notice_on) continue;
    const cur = org.currency || "AUD";
    const res = { sent: 0, noEmail: 0, alreadyTold: 0, errors: [] as string[], more: false };
    try {
      const [{ data: invs, error: e1 }, { data: told }, { data: feeInvs }] = await Promise.all([
        db.from("invoices").select("id, number, customer_id, due_date, balance, issue_date").eq("organisation_id", org.id).in("status", OWING).gt("balance", 0).lt("due_date", today).order("due_date").limit(5000),
        db.from("collection_emails").select("customer_id").eq("organisation_id", org.id).eq("template", "fee_notice").limit(5000),
        db.from("account_fees").select("fee_invoice_id").eq("organisation_id", org.id).limit(5000),
      ]);
      if (e1) throw new Error(e1.message);
      const done = new Set(((told ?? []) as { customer_id: string }[]).map((r) => r.customer_id));
      const isFee = new Set(((feeInvs ?? []) as { fee_invoice_id: string | null }[]).map((r) => r.fee_invoice_id));
      const by = new Map<string, { id: string; number: string; due_date: string; balance: number }[]>();
      for (const i of (invs ?? []) as { id: string; number: string; customer_id: string | null; due_date: string; balance: number; issue_date: string | null }[]) {
        if (!i.customer_id || isFee.has(i.id) || (fees.from && (i.issue_date ?? "") < fees.from)) continue;
        by.set(i.customer_id, [...(by.get(i.customer_id) ?? []), { ...i, balance: Number(i.balance) }]);
      }
      const bank = bankFor(org.settings);
      const termsUrl = org.slug && readTerms(org.settings) ? `${appBaseUrl()}/p/${org.slug}/terms` : null;
      for (const [customerId, list] of by) {
        if (done.has(customerId)) { res.alreadyTold++; continue; }
        if (Date.now() - started > budgetMs) { res.more = true; break; }
        const rate = feeRateFor(fees, customerId);
        if (rate <= 0) continue;
        try {
          const [{ data: c }, { data: people }] = await Promise.all([
            db.from("customers").select("name, email").eq("id", customerId).maybeSingle(),
            db.from("contacts").select("first_name, email, is_primary").eq("organisation_id", org.id).eq("customer_id", customerId).not("email", "is", null).order("is_primary", { ascending: false }).limit(5),
          ]);
          const ppl = (people ?? []) as { first_name: string | null; email: string; is_primary: boolean }[];
          const primary = ppl.find((p) => p.is_primary) ?? ppl[0] ?? null;
          const to = String(primary?.email || c?.email || "").trim().toLowerCase();
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) { res.noEmail++; continue; }
          const total = Math.round(list.reduce((a, i) => a + i.balance, 0) * 100) / 100;
          const starts = list.map((i) => ({ i, start: feeStart(i.due_date, fees.grace_days, fees.not_before) }));
          const first = starts.reduce((m, x) => (x.start < m ? x.start : m), starts[0].start);
          const firstAmount = Math.round(starts.filter((x) => x.start === first).reduce((a, x) => a + x.i.balance, 0) * (rate / 100) * 100) / 100;
          const monthly = Math.round(total * (rate / 100) * 100) / 100;
          const later = starts.some((x) => x.start !== first);
          const firstName = (primary?.first_name || String(c?.name ?? "").split(/\s+/)[0] || "there").trim();
          const n = list.length;
          const message = [
            `Hi ${firstName},`,
            `Our records show ${n} overdue invoice${n === 1 ? "" : "s"} on your account with ${org.name}, totalling ${money(total, cur, { cents: true })}. ${n === 1 ? "It is" : "They are"} listed below.`,
            `An account-keeping fee of ${rate}% a month now applies to overdue invoices. If your overdue balance is paid by ${fmtDate(first, "long")} there is nothing extra to pay.`,
            `If it is still unpaid after ${fmtDate(first, "long")}, a fee of ${money(firstAmount, cur, { cents: true })} will be added to your account${later ? ", rising as your more recent invoices pass 30 days overdue" : ""}. While the full ${money(total, cur, { cents: true })} stays unpaid the fee is ${money(monthly, cur, { cents: true })} for every month or part month.`,
            `You can view each invoice and pay by card from your statement using the button below.${bank ? ` To pay by direct deposit: account name ${bank.name}, BSB ${bank.bsb}, account number ${bank.account}, with the invoice number as the reference.` : ""}`,
            `If you have already paid, or something here doesn't look right, please reply to this email and we'll sort it out.${termsUrl ? ` Our terms and conditions of trade are at ${termsUrl}` : ""}`,
            `Kind regards,\n${org.name}`,
          ].join("\n\n");
          const subject = `Overdue account with ${org.name} — ${money(total, cur, { cents: true })} owing, fees apply after ${fmtDate(first, "long")}`;
          const { data: row, error: e2 } = await db.from("collection_emails").insert({ organisation_id: org.id, customer_id: customerId, invoice_id: null, kind: "manual", template: "fee_notice", subject, to_emails: [to], balance_at_send: total }).select("id").single();
          if (e2) throw new Error(e2.message);
          const m = statementEmail({ businessName: org.name, customerName: "", message, total: money(total, cur, { cents: true }), url: statementUrl(org.id, customerId, row.id as string), brand: org.brand_colour, logoUrl: org.logo_url, heading: "Your account is overdue",
            lines: list.map((i) => ({ number: i.number, amount: money(i.balance, cur, { cents: true }), due: `${daysBetween(i.due_date, today)} days overdue` })) });
          const html = m.html.replace(/<\/body>/i, `<img src="${appBaseUrl()}/api/t/o/${row.id}" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0" /></body>`);
          try { await sendEmail({ to, subject, html, text: m.text, replyTo: org.contact_email, fromName: org.name, orgId: org.id }); }
          catch (e) { await db.from("collection_emails").delete().eq("id", row.id); throw e; }
          await db.from("collection_notes").insert({ organisation_id: org.id, customer_id: customerId, kind: "email", body: `Emailed the overdue-fee warning (${n} invoice${n === 1 ? "" : "s"}, ${money(total, cur, { cents: true })}; fee ${money(firstAmount, cur, { cents: true })} after ${first}) to ${to}.` });
          res.sent++;
          await new Promise((r) => setTimeout(r, 550));   // stay under the email service's per-second limit
        } catch (e) { res.errors.push(e instanceof Error ? e.message : String(e)); if (res.errors.length > 20) break; }
      }
    } catch (e) { res.errors.push(e instanceof Error ? e.message : String(e)); }
    out[org.id] = res;
  }
  return out;
}
