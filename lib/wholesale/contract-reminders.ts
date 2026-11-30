import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { emailConfigured, sendEmail } from "@/lib/email/send";
import { contractRenewalEmail } from "@/lib/email/templates";
import { fmtDate } from "@/lib/format";
import { orderLink, todayIn } from "./orders";
import { currentTerm, noticeDeadline, reminderDue, type ContractRow } from "./contracts";

/**
 * Daily: email the customers who OPTED IN to a renewal reminder, once per term, `reminder_days` before it ends.
 * Nobody is reminded unless they switched it on themselves (reminder_opt_in defaults to false).
 * Quietly does nothing before migration 0127.
 */
export async function runContractReminders(db: SupabaseClient) {
  if (!emailConfigured()) return { skipped: "email not set up" };
  const { data, error } = await db.from("wholesale_contracts")
    .select("id, organisation_id, customer_id, title, status, start_date, end_date, term_months, auto_renew, notice_days, reminder_opt_in, reminder_days, reminder_email, reminder_sent_for, visible_to_customer, contact_email, customer:wholesale_customers(name, email, billing_email, order_token, active), org:organisations(name, timezone, brand_colour, logo_url, contact_email)")
    .eq("reminder_opt_in", true).eq("status", "active").eq("visible_to_customer", true);
  if (error) return { skipped: error.message };
  type Row = ContractRow & { organisation_id: string; customer: { name: string; email: string | null; billing_email: string | null; order_token: string; active: boolean } | null; org: { name: string; timezone: string; brand_colour: string | null; logo_url: string | null; contact_email: string | null } | null };
  let sent = 0; const failed: string[] = [];
  for (const k of (data ?? []) as unknown as Row[]) {
    if (!k.customer || !k.org || !k.customer.active) continue;
    const today = todayIn(k.org.timezone);
    const t = currentTerm(k, today);
    if (!reminderDue(k, t.end, today)) continue;
    const to = k.reminder_email || k.contact_email || k.customer.email || k.customer.billing_email;
    if (!to) continue;
    try {
      const m = contractRenewalEmail({ businessName: k.org.name, customerName: k.customer.name, title: k.title, termEnd: fmtDate(t.end!, "long"), notice: noticeDeadline(k, t.end) ? fmtDate(noticeDeadline(k, t.end)!, "long") : null,
        autoRenew: k.auto_renew, url: `${orderLink(k.customer.order_token)}/agreement`, brand: k.org.brand_colour, logoUrl: k.org.logo_url });
      await sendEmail({ to, subject: m.subject, html: m.html, text: m.text, replyTo: k.org.contact_email, fromName: k.org.name, orgId: k.organisation_id });
      await db.from("wholesale_contracts").update({ reminder_sent_for: t.end }).eq("id", k.id);
      sent++;
    } catch (e) { failed.push(`${k.id}: ${e instanceof Error ? e.message : String(e)}`); }
  }
  return { sent, failed };
}
