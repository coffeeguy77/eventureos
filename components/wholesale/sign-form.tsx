"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, PenLine } from "lucide-react";
import { SignaturePad, type SignatureValue } from "@/components/wholesale/signature-pad";
import { signAgreement } from "@/app/order/[token]/agreement/actions";
import { signAsSupplier } from "@/app/(app)/wholesale/contract-actions";
import { cn } from "@/lib/cn";

type Payload = { name: string; position: string; email: string; method: "draw" | "type"; image: string | null };
const field = "h-12 w-full rounded-xl bg-surface px-4 text-[1rem] text-ink ring-1 ring-inset ring-line-strong outline-none focus:ring-2 focus:ring-[var(--pb,#6d28d9)]";

function Signer({ who, value, onChange, askEmail, positionHint }: { who: string; value: Payload; onChange: (p: Payload) => void; askEmail: boolean; positionHint: string }) {
  const set = (k: keyof Payload, v: string) => onChange({ ...value, [k]: v });
  const id = who.replace(/\W+/g, "-").toLowerCase();
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-[0.875rem] font-medium text-ink" htmlFor={`${id}-name`}>Full name
          <input id={`${id}-name`} className={cn(field, "mt-1.5")} autoComplete="name" value={value.name} onChange={(e) => set("name", e.target.value)} /></label>
        <label className="block text-[0.875rem] font-medium text-ink" htmlFor={`${id}-pos`}>Position <span className="font-normal text-ink-muted">({positionHint})</span>
          <input id={`${id}-pos`} className={cn(field, "mt-1.5")} autoComplete="organization-title" value={value.position} onChange={(e) => set("position", e.target.value)} /></label>
        {askEmail && <label className="block text-[0.875rem] font-medium text-ink sm:col-span-2" htmlFor={`${id}-email`}>Email <span className="font-normal text-ink-muted">(for notices under the agreement)</span>
          <input id={`${id}-email`} type="email" className={cn(field, "mt-1.5")} autoComplete="email" value={value.email} onChange={(e) => set("email", e.target.value)} /></label>}
      </div>
      <div><p className="mb-1.5 text-[0.875rem] font-medium text-ink">Signature</p>
        <SignaturePad name={value.name} onChange={(s: SignatureValue) => onChange({ ...value, method: s.method, image: s.image })} /></div>
    </div>
  );
}

const blank = (email = ""): Payload => ({ name: "", position: "", email, method: "draw", image: null });

/** The customer signs in their portal (plus a guarantor when the agreement needs one). */
export function PortalSignForm({ token, contractId, hash, legalName, defaultEmail, guarantor }: { token: string; contractId: string; hash: string; legalName: string; defaultEmail: string; guarantor: boolean }) {
  const router = useRouter();
  const [s, setS] = useState<Payload>(blank(defaultEmail));
  const [g, setG] = useState<Payload>(blank());
  const [agree, setAgree] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const submit = () => start(async () => {
    setErr(null);
    const r = await signAgreement(token, contractId, hash, { signer: s, guarantor: guarantor ? g : undefined, agree }).catch(() => ({ ok: false as const, error: "Couldn't reach us — check your connection and try again." }));
    if (!r.ok) { setErr(r.error); return; }
    router.refresh();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  return (
    <section id="sign" className="rounded-3xl bg-surface p-5 ring-1 ring-line sm:p-7 print:hidden">
      <h2 className="flex items-center gap-2 text-[1.375rem] font-bold tracking-tight text-ink"><PenLine className="h-5 w-5 text-[var(--pb)]" />Sign the agreement</h2>
      <p className="mt-1 text-[0.9375rem] text-ink-muted">Draw your signature with your finger (or mouse), or switch to Type to sign with your typed name. Both are legally binding.</p>
      <div className="mt-5"><Signer who="Customer" value={s} onChange={setS} askEmail positionHint={`at ${legalName}`} /></div>
      {guarantor && (
        <div className="mt-8 border-t border-line pt-6">
          <h3 className="text-[1.0625rem] font-semibold text-ink">Guarantor</h3>
          <p className="mb-4 text-[0.875rem] text-ink-muted">The guarantor named in the Schedule signs here too (clause 11).</p>
          <Signer who="Guarantor" value={g} onChange={setG} askEmail={false} positionHint="e.g. Director" />
        </div>
      )}
      <label className="mt-6 flex items-start gap-3 rounded-2xl bg-zinc-50 p-4 text-[0.9375rem] text-ink ring-1 ring-inset ring-line">
        <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[var(--pb)]" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
        <span>I have read this agreement, including the Schedule, and I am authorised to sign it for <strong className="font-semibold">{legalName}</strong>. I agree to sign it electronically.</span>
      </label>
      {err && <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-[0.875rem] text-rose-800 ring-1 ring-inset ring-rose-200">{err}</p>}
      <button type="button" disabled={pending || !agree} onClick={submit}
        className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--pb)] px-6 text-[1rem] font-semibold text-white hover:brightness-95 disabled:opacity-50 sm:w-auto">{pending && <Loader2 className="h-4 w-4 animate-spin" />}Sign agreement</button>
      <p className="mt-3 text-[0.75rem] text-ink-muted">We record your name, the date and time, and your device&apos;s IP address with your signature.</p>
    </section>
  );
}

/** The business countersigns in the office. */
export function OfficeSignForm({ contractId, hash, orgName, defaultName }: { contractId: string; hash: string; orgName: string; defaultName: string }) {
  const router = useRouter();
  const [s, setS] = useState<Payload>({ ...blank(), name: defaultName });
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <section className="rounded-2xl bg-surface p-5 ring-1 ring-line sm:p-6 print:hidden">
      <h2 className="flex items-center gap-2 text-[1.125rem] font-semibold text-ink"><PenLine className="h-5 w-5 text-brand-600" />Sign for {orgName}</h2>
      <p className="mb-4 mt-1 text-[0.8125rem] text-ink-muted">You can sign before or after the customer. Signing locks the wording.</p>
      <Signer who="Supplier" value={s} onChange={setS} askEmail={false} positionHint={`at ${orgName}`} />
      {err && <p role="alert" className="mt-3 text-[0.8125rem] text-rose-700">{err}</p>}
      <button type="button" disabled={pending} onClick={() => start(async () => { setErr(null); const r = await signAsSupplier(contractId, s, hash).catch(() => ({ ok: false as const, error: "Couldn't reach the server." })); if (!r.ok) setErr(r.error); else router.refresh(); })}
        className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-brand-600 px-5 text-[0.9375rem] font-semibold text-on-brand hover:bg-brand-700 disabled:opacity-50">{pending && <Loader2 className="h-4 w-4 animate-spin" />}Sign agreement</button>
    </section>
  );
}
