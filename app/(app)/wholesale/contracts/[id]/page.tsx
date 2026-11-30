import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { canManage, requireOrg } from "@/lib/context";
import { Badge } from "@/components/ui/badge";
import { AgreementDoc } from "@/components/wholesale/agreement-doc";
import { SignatureShow } from "@/components/wholesale/signature-pad";
import { OfficeSignForm } from "@/components/wholesale/sign-form";
import { SigningActions } from "@/components/wholesale/signing-actions";
import { SIGN_COLS, agreementText } from "@/lib/wholesale/agreement-server";
import { cleanSchedule, missingForSigning, readAgreementTemplate } from "@/lib/wholesale/agreement";
import { contractState, type ContractRow } from "@/lib/wholesale/contracts";
import { todayIn } from "@/lib/wholesale/orders";
import { fmtDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Agreement" };

/** One supply agreement as the customer sees it, with the signatures, sign-for-the-business and send-for-signing. */
export default async function ContractPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase, org, role, profile } = await requireOrg();
  const { data, error } = await supabase.from("wholesale_contracts").select(`${SIGN_COLS}, customer:wholesale_customers(id, name)`).eq("id", id).eq("organisation_id", org.id).maybeSingle();
  if (error) return <p className="text-[0.875rem] text-ink-muted">Digital signing needs its database update first: run <span className="font-mono">supabase/migrations/0129_wholesale_contract_signing.sql</span>, then refresh.</p>;
  if (!data) notFound();
  const c = data as unknown as ContractRow & { customer: { id: string; name: string } | null };
  const a = agreementText(c, org.settings, org.name);
  const t = readAgreementTemplate(org.settings);
  const miss = a.frozen ? [] : missingForSigning({ title: c.title, start_date: c.start_date, term_months: c.term_months, auto_renew: c.auto_renew, notice_days: c.notice_days, schedule: cleanSchedule(c.schedule), equipment: Array.isArray(c.equipment) ? c.equipment : [], guarantor_required: !!c.guarantor_required }, t);
  const s = contractState(c, todayIn(org.timezone));
  const manager = canManage(role);
  const tz = org.timezone;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/wholesale/customers/${c.customer_id}?tab=agreement`} className="inline-flex items-center gap-1.5 text-[0.875rem] font-medium text-ink-muted hover:text-ink"><ArrowLeft className="h-4 w-4" />{c.customer?.name ?? "Customer"}</Link>
        <div className="flex flex-wrap items-center gap-2"><Badge tone={s.tone}>{s.label}</Badge>{a.frozen && <Badge tone="slate">Wording locked</Badge>}</div>
      </div>

      {manager && <SigningActions id={c.id} status={c.status} customerSigned={!!c.customer_signature} supplierSigned={!!c.supplier_signature} missing={miss} sentAt={c.sent_at ? fmtDateTime(c.sent_at, tz, "date") : null} />}

      <article className="mt-5 rounded-2xl bg-surface p-5 ring-1 ring-line sm:p-8 print:p-0 print:ring-0">
        <AgreementDoc md={a.md} />
        <h2 className="mb-3 mt-8 text-[1.1875rem] font-bold tracking-tight text-ink">Signatures</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <SignatureShow role={`Supplier: ${org.name}`} sig={c.supplier_signature ?? null} tz={tz} />
          <SignatureShow role={`Customer: ${c.customer?.name ?? ""}`} sig={c.customer_signature ?? null} tz={tz} />
          {c.guarantor_required && <SignatureShow role="Guarantor" sig={c.guarantor_signature ?? null} tz={tz} />}
        </div>
        {a.frozen && <p className="mt-4 break-all text-[0.6875rem] text-ink-faint">Agreement fingerprint (SHA-256): {a.hash}</p>}
      </article>

      {manager && !c.supplier_signature && c.status !== "ended" && <div className="mt-5"><OfficeSignForm contractId={c.id} hash={a.hash} orgName={org.name} defaultName={profile.full_name ?? ""} /></div>}
    </div>
  );
}
