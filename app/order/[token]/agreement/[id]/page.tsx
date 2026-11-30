import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, PenLine } from "lucide-react";
import { createServiceClient } from "@/lib/integrations/runtime";
import { customerByToken, todayIn } from "@/lib/wholesale/orders";
import { SIGN_COLS, agreementText } from "@/lib/wholesale/agreement-server";
import { cleanSchedule } from "@/lib/wholesale/agreement";
import { contractState, type ContractRow, type SignatureJson } from "@/lib/wholesale/contracts";
import { AgreementDoc } from "@/components/wholesale/agreement-doc";
import { SignatureShow } from "@/components/wholesale/signature-pad";
import { PrintButton } from "@/components/wholesale/print-button";
import { fmtDate, money } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Contract", robots: { index: false, follow: false } };

/** One contract, readable online: the full digital agreement with its signatures — or, for one signed on paper, what's on file. */
export default async function ContractView({ params }: { params: Promise<{ token: string; id: string }> }) {
  const { token, id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = createServiceClient();
  const found = await customerByToken(db, token);
  if (!found || found.access.role !== "owner") notFound();
  const { customer: c, org } = found;
  const { data } = await db.from("wholesale_contracts").select(`${SIGN_COLS}, declined_signature`).eq("id", id).eq("customer_id", c.id).eq("visible_to_customer", true).neq("status", "draft").maybeSingle();
  if (!data) notFound();
  const k = data as unknown as ContractRow & { declined_signature: SignatureJson | null };
  const digital = !!k.agreement_md || cleanSchedule(k.schedule).rows.length > 0;
  const s = contractState(k, todayIn(org.timezone));
  const tz = org.timezone;
  const legal = cleanSchedule(k.schedule).rows.find((r) => /legal name/i.test(r.label))?.value || c.name;
  const equipment = Array.isArray(k.equipment) ? k.equipment : [];
  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:px-8 sm:py-10">
      <Link href={`/order/${token}/agreement`} className="inline-flex items-center gap-1.5 text-[0.875rem] font-medium text-ink-muted hover:text-ink print:hidden"><ArrowLeft className="h-4 w-4" />Contract</Link>
      <p className="mt-3 text-[0.9375rem] text-ink-muted">{k.declined_signature ? "Declined" : s.label}{k.start_date ? ` · ${fmtDate(k.start_date, "long")} to ${k.end_date ? fmtDate(k.end_date, "long") : "—"}` : ""}</p>
      {k.status === "sent" && !k.customer_signature && !k.declined_signature && (
        <Link href={`/order/${token}/agreement#sign`} className="mt-3 inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--pb)] px-5 text-[0.9375rem] font-semibold text-white hover:brightness-95 print:hidden"><PenLine className="h-4 w-4" />Accept or decline</Link>
      )}
      <article className="mt-5 rounded-3xl bg-surface p-5 ring-1 ring-line sm:p-8 print:p-0 print:ring-0">
        {digital ? <AgreementDoc md={agreementText(k, org.settings, org.name).md} /> : (
          <>
            <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight text-ink">{k.title}</h1>
            <p className="mt-3 rounded-2xl bg-zinc-50 px-4 py-3 text-[0.9375rem] text-ink">This agreement was signed on paper{k.signed_by ? ` by ${k.signed_by}` : ""}{k.signed_on ? ` on ${fmtDate(k.signed_on, "long")}` : ""}. Its main terms are below{k.document_path ? "; the signed copy can be downloaded from the Contract page." : "."}</p>
            <dl className="mt-5 divide-y divide-line border-y border-line text-[0.9375rem]">
              {([["Term", `${k.term_months} months${k.auto_renew ? `, renewing automatically unless notice is given at least ${k.notice_days} days before the end` : ""}`], ["Starts", k.start_date ? fmtDate(k.start_date, "long") : null], ["Ends", k.end_date ? fmtDate(k.end_date, "long") : null], ["Coffee price", k.price_per_kg != null ? `${money(Number(k.price_per_kg), org.currency, { cents: true })} per kg (ex GST)` : null], ["Price changes", k.price_note]] as [string, string | null][]).filter(([, v]) => v).map(([l, v]) => (
                <div key={l} className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2.5"><dt className="text-ink-muted">{l}</dt><dd className="text-right text-ink">{v}</dd></div>
              ))}
            </dl>
            {equipment.length > 0 && <><h2 className="mb-2 mt-6 text-[1.1875rem] font-bold tracking-tight text-ink">Equipment</h2>
              <ul className="divide-y divide-line border-y border-line text-[0.9375rem]">{equipment.map((e, i) => <li key={i} className="flex flex-wrap justify-between gap-2 py-2.5"><span className="text-ink">{e.qty} × {e.item}</span>{e.serial && <span className="text-ink-muted">Serial {e.serial}</span>}</li>)}</ul></>}
          </>
        )}
        {digital && (
          <>
            <h2 className="mb-3 mt-8 text-[1.1875rem] font-bold tracking-tight text-ink">Signatures</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <SignatureShow role={`Supplier: ${org.name}`} sig={k.supplier_signature ?? null} tz={tz} />
              {k.declined_signature ? <SignatureShow role={`Declined for ${legal}`} sig={k.declined_signature} tz={tz} /> : <SignatureShow role={`Customer: ${legal}`} sig={k.customer_signature ?? null} tz={tz} />}
              {k.guarantor_required && <SignatureShow role="Guarantor" sig={k.guarantor_signature ?? null} tz={tz} />}
            </div>
          </>
        )}
      </article>
      <div className="mt-5 print:hidden"><PrintButton /></div>
    </main>
  );
}
