"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { SignaturePad, type SignatureValue } from "@/components/wholesale/signature-pad";
import { declineRenewal } from "./actions";

const field = "mt-1.5 h-12 w-full rounded-xl bg-surface px-4 text-[1rem] text-ink ring-1 ring-inset ring-line-strong outline-none focus:ring-2 focus:ring-[var(--pb)]";

/** Decline the renewal — signed (drawn or typed), after reading what declining means. */
export function DeclineRenewal({ token, contractId, until }: { token: string; contractId: string; until: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [position, setPosition] = useState("");
  const [sig, setSig] = useState<SignatureValue>({ method: "draw", image: null, drawn: false });
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="inline-flex h-12 items-center rounded-xl px-5 text-[0.9375rem] font-semibold text-ink ring-1 ring-inset ring-line-strong hover:bg-zinc-50">Decline the new agreement</button>;
  return (
    <div className="rounded-2xl bg-zinc-50 p-4 ring-1 ring-inset ring-line sm:p-5">
      <h3 className="text-[1.0625rem] font-semibold text-ink">Decline the new agreement</h3>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[0.9375rem] text-ink">
        <li>Your current contract stays active until <strong className="font-semibold">{until}</strong>, on its existing terms.</li>
        <li>When it ends, all equipment must be returned in full working order and fair condition, without damage.</li>
        <li>Any missing items must be replaced at the full replacement cost in the contract&apos;s schedule — that cost only.</li>
      </ul>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block text-[0.875rem] font-medium text-ink">Full name<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={field} /></label>
        <label className="block text-[0.875rem] font-medium text-ink">Position<input value={position} onChange={(e) => setPosition(e.target.value)} autoComplete="organization-title" className={field} /></label>
      </div>
      <div className="mt-4"><p className="mb-1.5 text-[0.875rem] font-medium text-ink">Signature</p><SignaturePad name={name} onChange={setSig} /></div>
      <label className="mt-4 flex items-start gap-3 text-[0.9375rem] text-ink"><input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[var(--pb)]" checked={ok} onChange={(e) => setOk(e.target.checked)} />I understand the points above and I&apos;m authorised to decline for our business.</label>
      {err && <p role="alert" className="mt-3 text-[0.875rem] text-rose-700">{err}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" disabled={pending || !ok || name.trim().length < 2} onClick={() => start(async () => { setErr(null); const r = await declineRenewal(token, contractId, { name, position, method: sig.method, image: sig.image }).catch(() => ({ ok: false as const, error: "Couldn't reach us." })); if (!r.ok) setErr(r.error); else router.refresh(); })}
          className="inline-flex h-12 items-center gap-2 rounded-xl bg-rose-700 px-5 text-[0.9375rem] font-semibold text-white hover:bg-rose-800 disabled:opacity-50">{pending && <Loader2 className="h-4 w-4 animate-spin" />}Sign and decline</button>
        <button type="button" onClick={() => setOpen(false)} className="inline-flex h-12 items-center rounded-xl px-4 text-[0.9375rem] font-medium text-ink-muted hover:text-ink">Cancel</button>
      </div>
    </div>
  );
}
