"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { declineRenewal } from "./actions";

/** Decline the renewal offer — asks for a name and a second press, because it ends the arrangement at the current term's end. */
export function DeclineRenewal({ token, contractId, until }: { token: string; contractId: string; until: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="inline-flex h-11 items-center rounded-xl px-5 text-[0.9375rem] font-semibold text-ink ring-1 ring-inset ring-line-strong hover:bg-zinc-50">Decline the new agreement</button>;
  return (
    <div className="rounded-2xl bg-zinc-50 p-4 ring-1 ring-inset ring-line">
      <p className="text-[0.9375rem] text-ink">Declining means your current agreement ends on <strong className="font-semibold">{until}</strong> and isn&apos;t renewed. The equipment is collected after that (clause 8.7).</p>
      <label className="mt-3 block text-[0.875rem] font-medium text-ink">Your full name
        <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className="mt-1.5 h-11 w-full rounded-xl bg-surface px-4 text-[1rem] text-ink ring-1 ring-inset ring-line-strong outline-none focus:ring-2 focus:ring-[var(--pb)] sm:max-w-xs" /></label>
      {err && <p role="alert" className="mt-2 text-[0.875rem] text-rose-700">{err}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={pending || name.trim().length < 2} onClick={() => start(async () => { setErr(null); const r = await declineRenewal(token, contractId, name).catch(() => ({ ok: false as const, error: "Couldn't reach us." })); if (!r.ok) setErr(r.error); else router.refresh(); })}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-rose-700 px-5 text-[0.9375rem] font-semibold text-white hover:bg-rose-800 disabled:opacity-50">{pending && <Loader2 className="h-4 w-4 animate-spin" />}Yes, decline</button>
        <button type="button" onClick={() => setOpen(false)} className="inline-flex h-11 items-center rounded-xl px-4 text-[0.9375rem] font-medium text-ink-muted hover:text-ink">Cancel</button>
      </div>
    </div>
  );
}
