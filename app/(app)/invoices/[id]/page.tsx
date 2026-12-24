import Link from "next/link";
import { InvoiceBonus } from "@/components/bonuses/invoice-bonus";
import { readBonusRates, type BonusKind } from "@/lib/bonuses/core";
import { AccountPanel } from "@/components/accounts/account-panel";
import { appBaseUrl } from "@/lib/integrations/registry";
import { CopyField } from "@/app/(app)/settings/integrations/stripe/copy-field";
import { notFound } from "next/navigation";
import { ArrowUpRight, Mail, Phone } from "lucide-react";
import { canManage, getMembers, requireOrg } from "@/lib/context";
import { Card, CardHeader, EmptyState, Field } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ActivityFeed } from "@/components/records/activity-feed";
import { NextActionBanner } from "@/components/records/next-action";
import type { NextAction } from "@/lib/next-action";
import { INVOICE_STATUS, QUOTE_STATUS } from "@/lib/status";
import { daysBetween, fmtDate, fmtDateTime, money, relative, todayISO, zonedTimeUTC } from "@/lib/format";
import type { ActivityLog, InvoiceStatus, QuoteStatus } from "@/lib/types";
import { cn } from "@/lib/cn";
import { EmailInvoiceButton, InvoiceActions } from "./controls";
import { DocMenu } from "./doc-menu";
import { PayInto } from "@/components/invoices/pay-into";
import { readBankAccounts } from "@/lib/accounts/core";
import { bankForInvoice } from "@/lib/accounts/bank-server";
import { readInvoicePrefs } from "@/lib/customers/invoice-prefs";
import { InvoiceJobPicker } from "@/components/invoices/link-job";
import { ChangeInvoiceCustomer } from "@/components/invoices/change-customer";
import { belongsToCompany } from "@/lib/customers/company-match";
import { OldLines } from "@/components/history/old-lines";
import { copyJobs, copyPeople, forView, loadMatchContext } from "@/lib/quotes/history";
import { matchLines, type XeroLine } from "@/lib/quotes/xero-import";
import { InvoiceLinesEditor, type PriceItem } from "@/components/invoices/lines-editor";
import { startLines } from "@/lib/invoices/lines";
import { quoteItemsForInvoice } from "@/lib/invoices/quote-lines";

export const metadata = { title: "Invoice" };

const KIND_LABEL: Record<string, string> = { deposit: "Deposit invoice", final: "Final invoice", full: "Invoice", other: "Invoice" };

type Inv = {
  id: string; number: string; kind: string; issue_date: string; due_date: string | null; subtotal: number; tax_total: number; total: number;
  amount_paid: number; balance: number; status: InvoiceStatus; currency: string; xero_invoice_id: string | null; xero_synced_at: string | null;
  quote_id: string | null; created_at: string; updated_at: string; reference: string | null; line_items: XeroLine[] | null;
  origin?: string; created_by: string | null;
  emailed_at?: string | null; email_count?: number; first_viewed_at?: string | null; last_viewed_at?: string | null; view_count?: number; reminders?: { key: string; at: string }[];
  customer: { id: string; name: string; email: string | null; phone: string | null; company: string | null; kind: string } | null;
  event: { id: string; number: number; name: string; event_date: string | null; venue: string | null } | null;
};
type Version = {
  id: string; version_number: number; status: QuoteStatus; total: number; subtotal: number; tax_total: number; published_at: string;
  snapshot: { sections: { title: string; items: { name: string; quantity: number; unit: string | null; line_total: number; optional: boolean }[] }[] };
  quote: { number: number; title: string } | null;
};

export default async function InvoicePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ send?: string }> }) {
  const sp = await searchParams;
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase, org, role, user } = await requireOrg();
  const tz = org.timezone;
  const today = todayISO(tz);

  const cols = "id, number, kind, issue_date, due_date, subtotal, tax_total, total, amount_paid, balance, status, currency, xero_invoice_id, xero_synced_at, quote_id, created_by, pay_token, created_at, updated_at, reference, line_items, customer:customers(id, name, email, phone, company, kind, invoice_prefs), event:events(id, number, name, event_date, venue)";
  let { data, error } = await supabase.from("invoices").select(`${cols}, origin, emailed_at, email_count, first_viewed_at, last_viewed_at, view_count, reminders, bank_account`).eq("id", id).eq("organisation_id", org.id).maybeSingle();
  // Before the 0058 / 0059 database updates these columns don't exist
  if (error && /origin|emailed_at|email_count|viewed|view_count|reminders|bank_account/.test(error.message)) ({ data, error } = await supabase.from("invoices").select(cols).eq("id", id).eq("organisation_id", org.id).maybeSingle());
  if (error) throw new Error(`Could not load invoice: ${error.message}`);
  if (!data) notFound();
  const inv = data as unknown as Inv;
  const cur = inv.currency || org.currency;

  const { data: stripeInt } = await supabase.from("integrations").select("status").eq("organisation_id", org.id).eq("provider", "stripe").maybeSingle();
  const stripeOn = stripeInt?.status === "connected";
  const payLink = `${appBaseUrl()}/pay/${(inv as unknown as { pay_token: string }).pay_token}`;
  const [payRes, actRes, verRes, members, creditRes] = await Promise.all([
    supabase.from("payments").select("id, amount, paid_at, method, reference, xero_payment_id, created_by").eq("organisation_id", org.id).eq("invoice_id", inv.id).order("paid_at", { ascending: false }),
    supabase.from("activity_logs").select("*").eq("organisation_id", org.id).eq("entity_id", inv.id).order("created_at", { ascending: false }).limit(100),
    inv.quote_id
      ? supabase.from("quote_versions").select("id, version_number, status, total, subtotal, tax_total, published_at, snapshot, quote:quotes!quote_versions_quote_id_organisation_id_fkey(number, title)")
        .eq("organisation_id", org.id).eq("quote_id", inv.quote_id).order("version_number", { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    getMembers(org.id),
    // Before the 0047 database update there's no credits table — treat as none
    supabase.from("invoice_credits").select("id, number, amount, credit_date, reason, xero_credit_note_id, created_by").eq("organisation_id", org.id).eq("invoice_id", inv.id).order("credit_date", { ascending: false }),
  ]);
  // The client's jobs, newest first, to link this invoice to
  const { data: jobRows } = inv.customer ? await supabase.from("events").select("id, number, name, event_date").eq("organisation_id", org.id).eq("customer_id", inv.customer.id).order("event_date", { ascending: false, nullsFirst: false }).limit(40) : { data: [] };
  const jobs = ((jobRows ?? []) as { id: string; number: number; name: string; event_date: string | null }[]).map((j) => ({ id: j.id, label: `EV-${j.number} · ${j.event_date ? fmtDate(j.event_date) : "no date"} · ${j.name}` }));
  const credits = (creditRes.error ? [] : creditRes.data ?? []) as { id: string; number: string; amount: number; credit_date: string; reason: string; xero_credit_note_id: string | null; created_by: string | null }[];
  const credited = credits.reduce((t, c) => t + Number(c.amount), 0);
  const received = Math.max(0, Number(inv.amount_paid) - credited);
  for (const r of [payRes, actRes, verRes]) if (r.error) throw new Error(`Could not load invoice details: ${r.error.message}`);
  const payments = payRes.data ?? [];
  const activity = (actRes.data ?? []) as ActivityLog[];
  const versions = (verRes.data ?? []) as unknown as Version[];
  const version = versions.find((v) => v.status === "accepted") ?? versions[0] ?? null;
  const names = Object.fromEntries(members.map((m) => [m.id, m.full_name ?? m.email]));
  // Invoices raised in Xero (no EventureOS quote): show their lines against today's price list, with "Copy to new quote"
  const oldView = !version && inv.line_items?.length
    ? await loadMatchContext(org.id).then(({ priceList, aliases }) => forView(matchLines(inv.line_items!, priceList, aliases), priceList)).catch(() => null)
    : null;
  const copyList = oldView && inv.customer ? await copyPeople(supabase, org.id, inv.customer.id, inv.event?.id ?? null).catch(() => []) : [];
  const copyJobList = oldView && inv.customer ? await copyJobs(supabase, org.id, inv.customer.id).catch(() => []) : [];

  // Raised here (not brought in from Xero): its lines can be changed — "Edit invoice"
  const fromXero = inv.origin ? inv.origin === "xero" : !!inv.xero_invoice_id && !inv.quote_id && !inv.created_by && inv.kind === "other";
  const editable = !fromXero;
  const label = `${KIND_LABEL[inv.kind] ?? "Invoice"}${inv.event?.name ? ` — ${inv.event.name}` : ""}`;
  const myLines = editable ? startLines({ kind: inv.kind, total: Number(inv.total), line_items: inv.line_items, xero_invoice_id: inv.xero_invoice_id, label },
    await quoteItemsForInvoice(supabase, org.id, inv.quote_id).catch(() => null)) : [];
  const edited = Array.isArray(inv.line_items) && !!(inv.line_items[0] as { inc?: boolean } | undefined)?.inc;
  const priceList: PriceItem[] = editable && canManage(role) && inv.status !== "void"
    ? (((await supabase.from("services").select("id, name, description, unit_price, tax_rate, unit, code, xero_account_code, category").eq("organisation_id", org.id).eq("active", true).order("category").order("position")).data ?? []) as { id: string; name: string; description: string | null; unit_price: number; tax_rate: number; unit: string | null; code: string | null; xero_account_code: string | null; category: string | null }[])
      .map((x) => ({ id: x.id, name: x.name, description: x.description, unit_price: Number(x.unit_price), tax_rate: Number(x.tax_rate), unit: x.unit, code: x.code, account: x.xero_account_code, category: x.category }))
    : [];
  const s = INVOICE_STATUS[inv.status];
  const xeroManaged = !!inv.xero_invoice_id;
  const open = ["awaiting_payment", "part_paid", "overdue"].includes(inv.status);
  // Sales bonuses (0081): people with rates, and who this invoice is credited to
  const { data: bonusOrg } = await supabase.from("organisations").select("settings").eq("id", org.id).single();
  const rateMap = readBonusRates(bonusOrg?.settings);
  const bonusMembers = Object.keys(rateMap).length ? await getMembers(org.id) : [];
  const bonusPeople = Object.entries(rateMap).map(([id, r]) => ({ id, name: bonusMembers.find((m) => m.id === id)?.full_name ?? "Team member", ...r }));
  const { data: bonusRow } = bonusPeople.length ? await supabase.from("sales_bonuses").select("user_id, kind, rate, status").eq("organisation_id", org.id).eq("invoice_id", inv.id).neq("status", "cancelled").maybeSingle() : { data: null };
  const bonusNow = bonusRow ? { userId: bonusRow.user_id as string, kind: bonusRow.kind as BonusKind, rate: Number(bonusRow.rate), status: bonusRow.status as string } : null;
  const late = open && !!inv.due_date && inv.due_date < today && Number(inv.balance) > 0;
  const lateDays = late && inv.due_date ? daysBetween(inv.due_date, today) : 0;

  const na: NextAction =
    inv.status === "void" ? { label: "Void — no action needed", urgency: "done" }
      : inv.status === "paid" || Number(inv.balance) <= 0 ? { label: credited > 0 ? (received > 0 ? "Settled — part paid, the rest credited" : "Settled — fully credited") : "Paid in full", detail: payments[0] ? `Last payment ${fmtDateTime(payments[0].paid_at, tz, "date")}` : undefined, urgency: "done" }
        : inv.status === "draft" ? { label: "Send the invoice to the customer", detail: xeroManaged ? "Approve it in Xero" : "Mark it as sent once it’s gone out", urgency: "normal" }
          : late ? { label: `Chase payment — ${money(inv.balance, cur)} is ${lateDays} day${lateDays === 1 ? "" : "s"} overdue`, detail: inv.customer?.email ?? undefined, urgency: "overdue" }
            : {
              label: `Await payment of ${money(inv.balance, cur)}`,
              due: inv.due_date ? zonedTimeUTC(inv.due_date, "23:59", tz) : null,
              urgency: inv.due_date && daysBetween(today, inv.due_date) <= 2 ? "soon" : "normal",
            };

  // Send or download: invoice (to pay), receipts, the paid tax invoice
  const payAsc = [...payments].sort((a, b) => a.paid_at.localeCompare(b.paid_at));
  // More than one bank account: this invoice can be pointed at a particular one
  const bankChoices = readBankAccounts(org.settings).filter((a) => a.on && a.name && a.bsb.length === 6 && a.account.length >= 4).map((a) => ({ id: a.id, label: a.label || a.name }));
  const usualBank = bankChoices.length > 1 ? await bankForInvoice(supabase, org.settings, { id: inv.id, event_id: inv.event?.id ?? null, quote_id: inv.quote_id ?? null, bank_account: null }) : null;
  const docMenu = (
    <DocMenu invoiceId={inv.id} number={inv.number} business={org.name} owing={Number(inv.balance) > 0} paid={Number(inv.balance) <= 0 && inv.status !== "void"}
      canEmail={canManage(role)} customerFirst={null} draft={inv.status === "draft"} ap={readInvoicePrefs((inv.customer as unknown as { invoice_prefs?: unknown } | null)?.invoice_prefs)}
      payments={payAsc.map((p, n) => ({ id: p.id, label: `${inv.number}-R${n + 1} · ${money(p.amount, cur)} · ${fmtDateTime(p.paid_at, tz, "date")}` }))} />
  );
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3 sm:gap-4">
        <div className="min-w-0 flex-1 basis-72">
          <div className="mb-1 flex items-center gap-2 text-[0.75rem] text-ink-faint">
            <Link href="/invoices" className="hover:text-ink">Invoices</Link><span>/</span><span>{inv.number}</span>
          </div>
          <h1 className={cn("break-words text-[1.25rem] font-semibold tracking-tight text-ink sm:text-[1.375rem]", inv.status === "void" && "text-ink-muted line-through")}>
            {inv.number} <span className="font-normal text-ink-muted">· {KIND_LABEL[inv.kind] ?? "Invoice"}</span>
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.8125rem] text-ink-muted">
            <Badge tone={s.tone} dot>{s.label}</Badge>
            {inv.customer && <Link href={`/clients/${inv.customer.id}`} className="font-medium text-ink hover:text-brand-700">{inv.customer.name}</Link>}
            <span>Issued {fmtDate(inv.issue_date)}</span>
            <span className={cn(late && "font-medium text-rose-700")}>Due {fmtDate(inv.due_date)}{late ? ` · ${lateDays}d overdue` : ""}</span>
            {inv.emailed_at !== undefined && inv.status !== "void" && (
              <span className={cn("text-[0.7812rem] font-medium", inv.emailed_at ? "text-ink" : "text-amber-700")}>
                {inv.emailed_at
                  ? <>Emailed {fmtDateTime(inv.emailed_at, tz)}{(inv.email_count ?? 0) > 1 ? ` (${inv.email_count} emails)` : ""} · {inv.view_count ? <span className="text-emerald-700">viewed {inv.view_count}× · last {relative(inv.last_viewed_at!)}</span> : "not opened yet"}{inv.reminders?.length ? ` · ${inv.reminders.length} reminder${inv.reminders.length === 1 ? "" : "s"}` : ""}</>
                  : inv.status === "paid" ? null : "Not sent to the client yet"}
              </span>
            )}
            <span className={cn("text-[0.7812rem]", xeroManaged ? "text-emerald-700" : "text-ink-faint")}>
              {xeroManaged ? `Synced with Xero · ${inv.xero_synced_at ? `last sync ${relative(inv.xero_synced_at)}` : "awaiting first sync"}` : "Not in Xero"}
            </span>
          </div>
        </div>
        <div className="flex w-full items-baseline justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-2.5 sm:block sm:w-auto sm:border-0 sm:bg-transparent sm:p-0 sm:text-right">
          <p className="text-[0.7188rem] font-medium uppercase tracking-wide text-ink-faint">Balance</p>
          <p className={cn("tabular text-[1.5rem] font-semibold tracking-tight", late ? "text-rose-700" : "text-ink")}>{money(inv.balance, cur)}</p>
        </div>
      </div>

      <NextActionBanner action={na} />

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] xl:grid-rows-[auto_1fr]">
        <div className="space-y-6 xl:col-start-1 xl:row-span-2 xl:row-start-1">
          <Card>
            <CardHeader title="Amounts" subtitle={xeroManaged ? "Xero is authoritative for these values" : "Prices include GST"} />
            <dl className={cn("grid grid-cols-2 gap-4 px-5 pb-5", credited ? "sm:grid-cols-6" : "sm:grid-cols-5")}>
              <Field label="Subtotal"><span className="tabular">{money(inv.subtotal, cur)}</span></Field>
              <Field label="GST"><span className="tabular">{money(inv.tax_total, cur)}</span></Field>
              <Field label="Total"><span className="tabular font-semibold">{money(inv.total, cur)}</span></Field>
              <Field label="Paid"><span className="tabular text-emerald-700">{money(received, cur)}</span></Field>
              {credited > 0 && <Field label="Credited"><span className="tabular text-amber-700">{money(credited, cur)}</span></Field>}
              <Field label="Balance"><span className={cn("tabular font-semibold", late && "text-rose-700")}>{money(inv.balance, cur)}</span></Field>
            </dl>
            {Number(inv.total) > 0 && (
              <div className="px-5 pb-5">
                <div className="h-1.5 overflow-hidden rounded-full bg-zinc-100">
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.min(100, (Number(inv.amount_paid) / Number(inv.total)) * 100)}%` }} />
                </div>
                <p className="mt-1 text-[0.7188rem] text-ink-faint">{Math.round((Number(inv.amount_paid) / Number(inv.total)) * 100)}% paid</p>
              </div>
            )}
          </Card>

          {editable ? (
            <Card>
              <InvoiceLinesEditor invoiceId={inv.id} lines={myLines} currency={cur} canEdit={canManage(role) && inv.status !== "void"} xero={xeroManaged} paid={Number(inv.amount_paid)} priceList={priceList}
                subtitle={edited ? "Edited here · prices include GST" : version?.quote ? `From quote Q-${version.quote.number} · ${version.quote.title} · prices include GST` : "Prices include GST"} />
            </Card>
          ) : oldView ? (
            <OldLines lines={oldView.lines} options={oldView.options} currency={cur} canEdit={canManage(role)}
              source="invoice" sourceId={inv.id} people={copyList} jobs={copyJobList} defaultName={inv.reference || inv.event?.name || inv.customer?.name || ""} total={Number(inv.total)} />
          ) : (
          <Card>
            <CardHeader
              title={version?.quote ? `From quote Q-${version.quote.number} · ${version.quote.title}` : "Line summary"}
              subtitle={version ? `Version ${version.version_number} · ${money(version.total, cur)} quote total` : undefined}
              action={version && <Badge tone={QUOTE_STATUS[version.status].tone}>{QUOTE_STATUS[version.status].label}</Badge>}
            />
            {!version ? (
              <EmptyState title="Not linked to a quote">This invoice was raised for a set amount rather than from a quote.</EmptyState>
            ) : (
              <div className="px-5 pb-5">
                {version.snapshot.sections.map((sec) => (
                  <div key={sec.title} className="mb-3">
                    <p className="mb-1 text-[0.7188rem] font-semibold uppercase tracking-wide text-ink-faint">{sec.title}</p>
                    <ul className="divide-y divide-line">
                      {sec.items.map((it, idx) => (
                        <li key={idx} className={cn("flex items-baseline justify-between gap-3 py-1.5 text-[0.8125rem]", it.optional && "text-ink-faint")}>
                          <span className="min-w-0 truncate text-ink">{it.name}{it.optional ? " (optional)" : ""} <span className="text-ink-faint">× {Number(it.quantity)}{it.unit ? ` ${it.unit}` : ""}</span></span>
                          <span className="tabular shrink-0 text-ink-muted">{money(it.line_total, cur)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-zinc-50 px-3 py-2 text-[0.8125rem]">
                  <span className="text-ink-muted">
                    {KIND_LABEL[inv.kind] ?? "Invoice"}
                    {Number(version.total) > 0 && Number(inv.total) !== Number(version.total) ? ` · ${Math.round((Number(inv.total) / Number(version.total)) * 100)}% of quote` : ""}
                  </span>
                  <span className="tabular font-semibold text-ink">{money(inv.total, cur)}</span>
                </div>
              </div>
            )}
          </Card>
          )}

          <Card>
            <CardHeader title="Payments" subtitle={`${money(received, cur)} received${credited ? ` · ${money(credited, cur)} credited` : ""}`}
              action={inv.status !== "draft" && inv.status !== "void" ? docMenu : undefined} />
            {credits.length > 0 && (
              <ul className="divide-y divide-line border-t border-line bg-amber-50/40">
                {credits.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="text-[0.8125rem] font-medium text-ink">{fmtDate(c.credit_date)} · Credit note {c.number}</p>
                      <p className="truncate text-[0.75rem] text-ink-muted" title={c.reason}>{c.reason}{c.xero_credit_note_id ? " · In Xero" : ""}{c.created_by && names[c.created_by] ? ` · by ${names[c.created_by]}` : ""}</p>
                    </div>
                    <span className="tabular shrink-0 text-[0.8438rem] font-medium text-amber-700">−{money(c.amount, cur)}</span>
                  </li>
                ))}
              </ul>
            )}
            {payments.length === 0 ? (credits.length ? null : <EmptyState title="No payments yet" />) : (
              <ul className="divide-y divide-line border-t border-line">
                {payments.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="text-[0.8125rem] font-medium text-ink">{fmtDateTime(p.paid_at, tz, "date")} · {p.method ?? "Payment"}</p>
                      <p className="truncate text-[0.75rem] text-ink-muted">
                        {p.reference ? `Ref ${p.reference} · ` : ""}{p.xero_payment_id ? "From Xero" : `Recorded manually${p.created_by && names[p.created_by] ? ` by ${names[p.created_by]}` : ""}`}
                      </p>
                    </div>
                    <span className="flex shrink-0 items-center gap-3">
                      <span className="tabular text-[0.8438rem] font-medium text-emerald-700">{money(p.amount, cur)}</span>
                      {inv.status !== "void" && <a href={`/invoices/${inv.id}/receipt/${p.id}`} target="_blank" rel="noopener" className="text-[0.75rem] font-semibold text-brand-600 hover:underline">Receipt</a>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* On phones/tablets: actions, customer and event come first; activity goes last. */}
        <div className="order-first space-y-6 xl:order-none xl:col-start-2 xl:row-start-1">
          <Card>
            <CardHeader title="Actions" action={inv.status !== "draft" && inv.status !== "void" ? docMenu : undefined} />
            {canManage(role) && inv.status !== "void" && Number(inv.balance) > 0 && inv.customer && (
              <EmailInvoiceButton invoiceId={inv.id} autoOpen={sp.send === "1"} after={{
                clientId: inv.customer.id, clientName: inv.customer.name, eventId: inv.event?.id ?? "", tz,
                emailsHref: inv.event ? `/events/${inv.event.id}?tab=communication` : `/clients/${inv.customer.id}?tab=emails`,
              }} />
            )}
            {editable && canManage(role) && inv.status !== "void" && (
              <div className="px-5 pb-3"><a href="#edit-invoice" className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg text-[0.8125rem] font-medium text-ink ring-1 ring-inset ring-line-strong hover:bg-zinc-50 sm:h-8 dark:hover:bg-white/[0.04]">Edit invoice lines</a></div>
            )}
            <InvoiceActions id={inv.id} number={inv.number} status={inv.status} balance={Number(inv.balance)} balanceLabel={money(inv.balance, cur)}
              paid={Number(inv.amount_paid)} paidLabel={money(inv.amount_paid, cur)} today={today} xeroManaged={xeroManaged} canManage={canManage(role)} />
          </Card>

          {bankChoices.length > 1 && inv.status !== "void" && Number(inv.balance) > 0 && (
            <Card>
              <CardHeader title="Paid into" subtitle="Which bank account this invoice shows" />
              <PayInto invoiceId={inv.id} chosen={(inv as unknown as { bank_account?: string | null }).bank_account ?? null} usual={usualBank?.name ?? null} accounts={bankChoices} canEdit={canManage(role)} />
            </Card>
          )}

          {/* Sales bonus: who made the sale (new build / maintenance) */}
          {canManage(role) && inv.status !== "void" && bonusPeople.length > 0 && (
            <InvoiceBonus invoiceId={inv.id} people={bonusPeople} current={bonusNow} exGst={Number(inv.subtotal)} currency={cur} locked={bonusNow?.status === "paid"} />
          )}

          {/* Owing: call the customer and log it here — the same records as Accounts */}
          {canManage(role) && inv.status !== "void" && inv.status !== "draft" && Number(inv.balance) > 0 && inv.customer && (
            <AccountPanel db={supabase} orgId={org.id} customerId={inv.customer.id} invoiceId={inv.id} today={today} timezone={tz} currency={cur} actorId={user.id} />
          )}

          {open && Number(inv.balance) > 0 && (
            <Card>
              <CardHeader title="Card payment link" subtitle={stripeOn ? `The customer pays ${money(inv.balance, cur)} by card — no login needed.` : undefined} />
              <div className="px-5 pb-5 text-[0.8125rem]">
                {stripeOn ? <CopyField value={payLink} label="Copy link" />
                  : <p className="text-ink-muted">Connect Stripe to send customers a link to pay by card. <Link href="/settings/integrations/stripe" className="font-medium text-brand-700 underline">Set up card payments</Link></p>}
              </div>
            </Card>
          )}

          <Card>
            <CardHeader title="Customer" action={inv.customer && <Link href={`/clients/${inv.customer.id}`} className="text-[0.7812rem] font-medium text-brand-600 hover:text-brand-700">View record</Link>} />
            <div className="px-5 pb-5">
              <p className="break-words text-[0.875rem] font-semibold text-ink">{inv.customer?.name ?? "—"}</p>
              {inv.customer?.company && inv.customer.company !== inv.customer.name && <p className="text-[0.7812rem] text-ink-muted">{inv.customer.company}</p>}
              <ul className="mt-3 space-y-1.5 text-[0.8125rem] text-ink">
                {inv.customer?.email && <li className="flex min-w-0 items-center gap-2"><Mail className="h-4 w-4 shrink-0 text-ink-faint" /><a href={`mailto:${inv.customer.email}`} className="min-w-0 break-all hover:text-brand-700">{inv.customer.email}</a></li>}
                {inv.customer?.phone && <li className="flex items-center gap-2"><Phone className="h-4 w-4 shrink-0 text-ink-faint" /><a href={`tel:${inv.customer.phone.replace(/\s+/g, "")}`} className="hover:text-brand-700">{inv.customer.phone}</a></li>}
              </ul>
            </div>
            {canManage(role) && inv.status !== "void" && inv.customer && (
              <ChangeInvoiceCustomer invoiceId={inv.id} hasJob={!!inv.event} inXero={!!inv.xero_invoice_id}
                suggestion={inv.customer.kind === "company" ? null : await belongsToCompany(supabase, org.id, inv.customer.id, inv.customer.email).catch(() => null)} />
            )}
          </Card>

          <Card>
            <CardHeader title="Event" />
            {inv.event ? (
              <Link href={`/events/${inv.event.id}?tab=invoice`} className="mx-5 mb-5 flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2.5 hover:border-brand-200">
                <div className="min-w-0">
                  <p className="truncate text-[0.8438rem] font-medium text-ink">{inv.event.name}</p>
                  <p className="truncate text-[0.75rem] text-ink-muted">EV-{inv.event.number} · {fmtDate(inv.event.event_date)}{inv.event.venue ? ` · ${inv.event.venue}` : ""}</p>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-faint" />
              </Link>
            ) : !canManage(role) || !jobs.length ? <p className="px-5 pb-5 text-[0.7812rem] text-ink-muted">Not linked to an event.</p> : null}
            {canManage(role) && jobs.length > 0 && <InvoiceJobPicker invoiceId={inv.id} current={inv.event?.id ?? null} jobs={jobs} />}
          </Card>

        </div>
        <div className="space-y-6 xl:col-start-2 xl:row-start-2 xl:self-start">
          <Card>
            <CardHeader title="Activity" subtitle="Every change to this invoice" />
            <ActivityFeed items={activity} names={names} tz={tz} />
          </Card>
        </div>
      </div>
      <p className="mt-8 text-[0.7188rem] text-ink-faint">Created {fmtDateTime(inv.created_at, tz)} · last updated {relative(inv.updated_at)}</p>
    </div>
  );
}
