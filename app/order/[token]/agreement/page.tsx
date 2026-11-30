import { notFound } from "next/navigation";
import { CalendarClock, Download, FileSignature, Package, Scale, Tag } from "lucide-react";
import { createServiceClient } from "@/lib/integrations/runtime";
import { customerByToken, todayIn } from "@/lib/wholesale/orders";
import { contractState, currentTerm, noticeDeadline, type ContractRow } from "@/lib/wholesale/contracts";
import { fmtDate, money } from "@/lib/format";
import { RenewalReminder } from "./reminder";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your agreement", robots: { index: false, follow: false } };

/** The customer's supply agreement: term, renewal and notice dates, pricing, equipment, the file, and their opt-in reminder. */
export default async function AgreementPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = createServiceClient();
  const found = await customerByToken(db, token);
  if (!found) notFound();
  const { customer: c, org } = found;
  const { data } = await db.from("wholesale_contracts")
    .select("id, customer_id, title, status, start_date, end_date, term_months, auto_renew, notice_days, contact_name, contact_email, signed, signed_on, signed_by, price_per_kg, price_note, minimum_kg_month, equipment, document_path, document_name, visible_to_customer, reminder_opt_in, reminder_days, reminder_email, reminder_opted_at, reminder_sent_for")
    .eq("customer_id", c.id).eq("visible_to_customer", true).neq("status", "draft").order("end_date", { ascending: false, nullsFirst: true });
  const list = ((data ?? []) as unknown as ContractRow[]);
  const today = todayIn(org.timezone);
  const k = list.find((x) => x.status === "active") ?? list[0];
  const title = (
    <header className="mb-6">
      <h1 className="text-[2rem] font-bold leading-tight tracking-tight text-ink sm:text-[2.75rem]">Your agreement</h1>
      <p className="mt-1 text-[1.125rem] text-ink-muted">{c.name}</p>
    </header>
  );
  if (!k) return <main className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-10">{title}<p className="text-ink-muted">There&apos;s no agreement to show here yet. Questions? Contact {org.name}{org.contact_email ? ` at ${org.contact_email}` : ""}.</p></main>;

  const t = currentTerm(k, today);
  const notice = noticeDeadline(k, t.end);
  const s = contractState(k, today);
  const equipment = Array.isArray(k.equipment) ? k.equipment : [];
  const facts: [typeof Tag, string, string][] = [
    ...(t.start ? [[CalendarClock, "Current term started", fmtDate(t.start, "long")] as [typeof Tag, string, string]] : []),
    ...(t.end ? [[CalendarClock, k.auto_renew ? "Current term ends (renews automatically)" : "Term ends", fmtDate(t.end, "long")] as [typeof Tag, string, string]] : []),
    ...(notice ? [[CalendarClock, "To stop it renewing, give written notice by", fmtDate(notice, "long")] as [typeof Tag, string, string]] : []),
    ...(k.price_per_kg != null ? [[Tag, "Coffee price", `${money(Number(k.price_per_kg), org.currency, { cents: true })} per kg (ex GST)`] as [typeof Tag, string, string]] : []),
    ...(k.minimum_kg_month != null ? [[Scale, "Monthly minimum", `${Number(k.minimum_kg_month)} kg`] as [typeof Tag, string, string]] : []),
  ];

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-10">
      {title}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <section className="rounded-3xl bg-surface p-6 ring-1 ring-line">
            <div className="flex flex-wrap items-start gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[color-mix(in_srgb,var(--pb)_12%,transparent)] text-[var(--pb)]"><FileSignature className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <h2 className="text-[1.25rem] font-semibold text-ink">{k.title}</h2>
                <p className="mt-0.5 text-[0.9375rem] text-ink-muted">{s.label}{k.term_months ? ` · ${k.term_months}-month term` : ""}{k.signed && k.signed_on ? ` · signed ${fmtDate(k.signed_on)}${k.signed_by ? ` by ${k.signed_by}` : ""}` : ""}</p>
              </div>
              {k.document_path && <a href={`/order/${token}/agreement/file/${k.id}`} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--pb)] px-5 text-[0.9375rem] font-semibold text-white hover:brightness-95"><Download className="h-4 w-4" />Download</a>}
            </div>
            {facts.length > 0 && (
              <dl className="mt-5 divide-y divide-line border-t border-line">
                {facts.map(([I, label, value]) => (
                  <div key={label} className="flex items-start gap-3 py-3"><I className="mt-0.5 h-5 w-5 shrink-0 text-ink-muted" /><dt className="flex-1 text-[0.9375rem] text-ink-muted">{label}</dt><dd className="text-right text-[0.9375rem] font-semibold text-ink">{value}</dd></div>
                ))}
              </dl>
            )}
            {k.price_note && <p className="mt-4 rounded-2xl bg-zinc-50 px-4 py-3 text-[0.875rem] leading-relaxed text-ink">{k.price_note}</p>}
            {!k.document_path && <p className="mt-4 text-[0.875rem] text-ink-muted">A copy of the agreement will appear here to download once it&apos;s on file.</p>}
          </section>
          {equipment.length > 0 && (
            <section className="rounded-3xl bg-surface p-6 ring-1 ring-line">
              <h2 className="flex items-center gap-2 text-[1.125rem] font-semibold text-ink"><Package className="h-5 w-5 text-ink-muted" />Equipment on loan</h2>
              <p className="mt-1 text-[0.875rem] text-ink-muted">Owned by {org.name} and looked after under your agreement.</p>
              <ul className="mt-3 divide-y divide-line border-t border-line">
                {equipment.map((e, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-[0.9375rem]"><span className="text-ink">{e.qty} × {e.item}</span>{e.serial && <span className="text-[0.8125rem] text-ink-muted">Serial {e.serial}</span>}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <div className="space-y-6">
          {k.status === "active" && t.end && (
            <RenewalReminder token={token} contractId={k.id} on={k.reminder_opt_in} days={k.reminder_days} email={k.reminder_email} defaultEmail={k.contact_email || c.email || c.billing_email} termEnd={t.end} />
          )}
          <section className="rounded-3xl bg-surface p-6 text-[0.9375rem] ring-1 ring-line">
            <h2 className="font-semibold text-ink">Questions about your agreement?</h2>
            <p className="mt-1 text-ink-muted">Contact {org.name}{org.contact_email ? <> at <a href={`mailto:${org.contact_email}`} className="font-medium text-[var(--pb)] hover:underline">{org.contact_email}</a></> : null}. Notice to end the agreement must be given in writing.</p>
          </section>
        </div>
      </div>
    </main>
  );
}
