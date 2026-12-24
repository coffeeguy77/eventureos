import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { appBaseUrl } from "@/lib/integrations/registry";
import { bankFor, bankNeedsWorkType, feeRateFor, readFees, readTerms, termsSummary, type BankDetails, type WorkType } from "./core";

type InvRef = { id: string; organisation_id?: string; event_id?: string | null; quote_id?: string | null; project_id?: string | null; bank_account?: string | null; customer_id?: string | null };

/** Where an invoice came from, so the right bank account can be printed on it. Looked up from what the invoice is attached to. */
export async function invoiceWorkType(db: SupabaseClient, inv: InvRef): Promise<WorkType> {
  const has = async (table: string, col = "invoice_id") => {
    const { data, error } = await db.from(table).select("id").eq(col, inv.id).limit(1);
    return !error && !!data?.length;
  };
  const [machine, print, hire, klass, club, hosting, ticket, ticketQuote, block, aiJob, time, update] = await Promise.all([
    has("machine_jobs"), has("print_jobs"), has("hire_bookings"), has("bookings"), has("cart_club_bookings"), has("hosting_accounts"), has("support_tickets"),
    has("support_ticket_quotes"), has("nh_blocks"), has("nh_ai_jobs"), has("nh_project_time", "billed_invoice_id"), has("support_ticket_updates", "billed_invoice_id"),
  ]);
  if (machine) return "machines";
  if (print) return "printing";
  if (hire) return "hire";
  if (klass) return "classes";
  if (hosting || ticket || ticketQuote || block || aiJob || time || update || inv.project_id) return "websites";
  if (club || inv.event_id || inv.quote_id) return "events";
  return "other";
}

/**
 * The bank details to show for one invoice (PDF, pay page, emails): the account picked for that invoice, else the
 * account that takes its kind of work, else the main account. `inv.bank_account` and the links are read here when missing.
 */
export async function bankForInvoice(db: SupabaseClient, settings: unknown, inv: InvRef): Promise<BankDetails | null> {
  if (!bankFor(settings) && !bankNeedsWorkType(settings)) return null;
  let row = inv;
  if (row.bank_account === undefined || row.event_id === undefined || row.quote_id === undefined) {
    const { data } = await db.from("invoices").select("id, event_id, quote_id, project_id, bank_account").eq("id", inv.id).maybeSingle();
    if (data) row = { ...inv, ...(data as InvRef) };
  }
  const type = bankNeedsWorkType(settings) ? await invoiceWorkType(db, row) : null;
  return bankFor(settings, type, row.bank_account ?? null);
}

/** The short payment-terms line for a quote or invoice: the overdue charge (this customer's own rate if they have one) and a link to the full terms. */
export function termsLineFor(org: { slug?: string | null; settings: unknown }, customerId?: string | null): string | null {
  const fees = readFees(org.settings);
  const termsUrl = org.slug && readTerms(org.settings) ? `${appBaseUrl()}/p/${org.slug}/terms` : null;
  return termsSummary({ fees, rate: customerId ? feeRateFor(fees, customerId) : fees.percent, termsUrl });
}
