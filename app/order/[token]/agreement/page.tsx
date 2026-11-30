import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarClock, Download, FileSignature, Package, PenLine, Scale, Tag } from "lucide-react";
import { createServiceClient } from "@/lib/integrations/runtime";
import { customerByToken, todayIn } from "@/lib/wholesale/orders";
import { contractState, currentTerm, noticeDeadline, type ContractRow } from "@/lib/wholesale/contracts";
import { fmtDate, money } from "@/lib/format";
import { RenewalReminder } from "./reminder";
import { AgreementDoc } from "@/components/wholesale/agreement-doc";
import { SignatureShow } from "@/components/wholesale/signature-pad";
import { PortalSignForm } from "@/components/wholesale/sign-form";
import { PrintButton } from "@/components/wholesale/print-button";
import { SIGN_COLS, agreementText } from "@/lib/wholesale/agreement-server";
import { cleanSchedule } from "@/lib/wholesale/agreement";
import { declineBy, offerOpen, previousContract } from "@/lib/wholesale/contracts";
import { DeclineRenewal } from "./decline";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your contract", robots: { index: false, follow: false } };

/** The customer's supply agreement: term, renewal and notice dates, pricing, equipment, the file, and their opt-in reminder. */
export default async function AgreementPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = createServiceClient();
  const found = await customerByToken(db, token);
  if (!found || found.access.role !== "owner") notFound();
  const { customer: c, org } = found;
  const { data } = await db.from("wholesale_contracts").select(SIGN_COLS)
    .eq("customer_id", c.id).eq("visible_to_customer", true).neq("status", "draft").order("end_date", { ascending: false, nullsFirst: true });
  const list = ((data ?? []) as unknown as ContractRow[]);
  const today = todayIn(org.timezone);
  const { data: o } = await db.from("organisations").select("settings").eq("id", org.id).single();
  // A renewal is offered from 6 months before the current term ends (clause 2.5)
  const toSign = list.find((x) => x.status === "sent" && !x.customer_signature && offerOpen(x, previousContract(x, list), today));
  const prevOfSign = toSign ? previousContract(toSign, list) : null;
  const lastDecline = declineBy(prevOfSign);
  // the one to show facts for: the active agreement, else the newest
  const k = list.find((x) => x.status === "active") ?? list.find((x) => x !== toSign) ?? toSign;
  const title = (
    <header className="mb-6">
      <h1 className="text-[2rem] font-bold leading-tight tracking-tight text-ink sm:text-[2.75rem]">Contract</h1>
      <p className="mt-1 text-[1.125rem] text-ink-muted">{c.name}</p>
    </header>
  );
  if (!k) return <main className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-10">{title}<p className="text-ink-muted">There&apos;s no contract to show here yet — when {org.name} sends you one to sign, it appears here. Questions? Contact {org.name}{org.contact_email ? ` at ${org.contact_email}` : ""}.</p></main>;

  const t = currentTerm(k, today);
  const notice = noticeDeadline(k, t.end);
  const s = contractState(k, today);
  const equipment = Array.isArray(k.equipment) ? k.equipment : [];
  const facts: [typeof Tag, string, string][] = [
    ...(t.start ? [[CalendarClock, t.start > today ? "Starts" : "Current term started", fmtDate(t.start, "long")] as [typeof Tag, string, string]] : []),
    ...(t.end ? [[CalendarClock, k.auto_renew ? "Current term ends (renews automatically)" : "Term ends", fmtDate(t.end, "long")] as [typeof Tag, string, string]] : []),
    ...(notice ? [[CalendarClock, "To stop it renewing, give written notice by", fmtDate(notice, "long")] as [typeof Tag, string, string]] : []),
    ...(k.price_per_kg != null ? [[Tag, "Coffee price", `${money(Number(k.price_per_kg), org.currency, { cents: true })} per kg (ex GST)`] as [typeof Tag, string, string]] : []),
    ...(k.minimum_kg_month != null ? [[Scale, "Monthly minimum", `${Number(k.minimum_kg_month)} kg`] as [typeof Tag, string, string]] : []),
  ];

  const hasDigital = (x: ContractRow) => !!x.agreement_md || cleanSchedule(x.schedule).rows.length > 0;
  const tz = org.timezone;
  const legal = (x: ContractRow) => cleanSchedule(x.schedule).rows.find((r) => /legal name/i.test(r.label))?.value || c.name;
  const fullDoc = (x: ContractRow, open: boolean) => {
    const a = agreementText(x, o?.settings, org.name);
    return (
      <details open={open} className="group rounded-3xl bg-surface ring-1 ring-line print:block" id={`agreement-${x.id}`}>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 sm:px-7 print:hidden">
          <span className="text-[1.0625rem] font-semibold text-ink">{open ? "The agreement" : `Read the full agreement — ${x.title}`}</span>
          <span className="text-[0.875rem] font-medium text-[var(--pb)] group-open:hidden">Show</span>
        </summary>
        <div className="border-t border-line px-5 pb-6 pt-5 sm:px-7 print:border-0 print:p-0">
          <AgreementDoc md={a.md} />
          <h2 className="mb-3 mt-8 text-[1.1875rem] font-bold tracking-tight text-ink">Signatures</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <SignatureShow role={`Supplier: ${org.name}`} sig={x.supplier_signature ?? null} tz={tz} />
            <SignatureShow role={`Customer: ${legal(x)}`} sig={x.customer_signature ?? null} tz={tz} />
            {x.guarantor_required && <SignatureShow role="Guarantor" sig={x.guarantor_signature ?? null} tz={tz} />}
          </div>
          {x.agreement_md && <p className="mt-4 break-all text-[0.6875rem] text-ink-faint">Agreement fingerprint (SHA-256): {a.hash}</p>}
          <div className="mt-5 print:hidden"><PrintButton /></div>
        </div>
      </details>
    );
  };

  if (toSign) {
    const a = agreementText(toSign, o?.settings, org.name);
    return (
      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-8 sm:py-10">
        {title}
        <div className="mb-6 flex items-start gap-3 rounded-2xl bg-[color-mix(in_srgb,var(--pb)_10%,transparent)] p-4 ring-1 ring-inset ring-[color-mix(in_srgb,var(--pb)_25%,transparent)] print:hidden">
          <PenLine className="mt-0.5 h-5 w-5 shrink-0 text-[var(--pb)]" />
          <p className="text-[0.9375rem] text-ink"><strong className="font-semibold">{org.name} has sent you an agreement to sign.</strong> Read it below, then sign at the bottom. <a href="#sign" className="font-semibold text-[var(--pb)] underline-offset-2 hover:underline">Go to signing</a></p>
        </div>
        <article className="rounded-3xl bg-surface p-5 ring-1 ring-line sm:p-8 print:p-0 print:ring-0">
          <AgreementDoc md={a.md} />
          {toSign.supplier_signature && <><h2 className="mb-3 mt-8 text-[1.1875rem] font-bold tracking-tight text-ink">Signed for {org.name}</h2><div className="grid gap-3 sm:grid-cols-2"><SignatureShow role={`Supplier: ${org.name}`} sig={toSign.supplier_signature} tz={tz} /></div></>}
        </article>
        {prevOfSign && (
          <div className="mt-6 rounded-3xl bg-surface p-5 ring-1 ring-line sm:p-7 print:hidden">
            <h2 className="text-[1.25rem] font-bold tracking-tight text-ink">Your choice</h2>
            <p className="mt-1 text-[0.9375rem] text-ink-muted">Your current agreement runs until {fmtDate(prevOfSign.end_date!, "long")}. Sign below to accept the new one{lastDecline ? <>, or decline it by <strong className="font-semibold text-ink">{fmtDate(lastDecline, "long")}</strong></> : null}. If you do neither, it isn&apos;t cancelled — the new agreement starts when the current one ends (clause 2.6).</p>
            <p className="mt-2"><Link href={`/order/${token}/agreement/${prevOfSign.id}`} className="text-[0.9375rem] font-medium text-[var(--pb)] underline-offset-2 hover:underline">Read your current contract</Link></p>
            {lastDecline && today <= lastDecline && <div className="mt-4"><DeclineRenewal token={token} contractId={toSign.id} until={fmtDate(prevOfSign.end_date!, "long")} /></div>}
          </div>
        )}
        <div className="mt-6"><PortalSignForm token={token} contractId={toSign.id} hash={a.hash} legalName={legal(toSign)} defaultEmail={toSign.contact_email || c.email || ""} guarantor={!!toSign.guarantor_required && !toSign.guarantor_signature} /></div>
      </main>
    );
  }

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
                <p className="mt-0.5 text-[0.9375rem] text-ink-muted">{s.label}{k.term_months ? ` · ${k.term_months}-month term` : ""}{k.signed ? ` · signed${k.signed_on ? ` ${fmtDate(k.signed_on)}` : ""}${k.signed_by ? ` by ${k.signed_by}` : ""}` : ""}</p>
              </div>
              <Link href={`/order/${token}/agreement/${k.id}`} className="inline-flex h-11 items-center gap-2 rounded-xl px-5 text-[0.9375rem] font-semibold text-[var(--pb)] ring-[1.5px] ring-inset ring-[var(--pb)] hover:bg-[color-mix(in_srgb,var(--pb)_8%,transparent)]">Read the contract</Link>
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
            {!k.document_path && !hasDigital(k) && <p className="mt-4 text-[0.875rem] text-ink-muted">A copy of the agreement will appear here once it&apos;s on file.</p>}
            {k.status === "sent" && k.customer_signature && <p className="mt-4 text-[0.875rem] text-ink-muted">Thanks — you&apos;ve signed. {org.name} will countersign it, and the signed copy stays here.</p>}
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
      {list.length > 1 && (
        <section className="mt-6 rounded-3xl bg-surface p-6 ring-1 ring-line">
          <h2 className="text-[1.125rem] font-semibold text-ink">All your contracts</h2>
          <ul className="mt-3 divide-y divide-line border-t border-line">
            {list.map((x) => <li key={x.id}><Link href={`/order/${token}/agreement/${x.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 text-[0.9375rem] hover:text-[var(--pb)]"><span className="font-medium text-ink">{x.title}</span><span className="text-ink-muted">{x.start_date ? fmtDate(x.start_date) : "—"} to {x.end_date ? fmtDate(x.end_date) : "—"} · {x.status === "ended" ? "Ended" : x.status === "sent" ? "Offered" : "Active"}</span></Link></li>)}
          </ul>
        </section>
      )}
    </main>
  );
}
