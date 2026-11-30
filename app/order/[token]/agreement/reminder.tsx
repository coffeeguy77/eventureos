"use client";

import { useState, useTransition } from "react";
import { BellRing, Loader2 } from "lucide-react";
import { setRenewalReminder } from "./actions";
import { addDays } from "@/lib/wholesale/contracts";
import { fmtDate } from "@/lib/format";

/** The customer's own renewal reminder — off until they switch it on. */
export function RenewalReminder({ token, contractId, on, days, email, defaultEmail, termEnd }: {
  token: string; contractId: string; on: boolean; days: number; email: string | null; defaultEmail: string | null; termEnd: string | null;
}) {
  const [enabled, setEnabled] = useState(on);
  const [d, setD] = useState(days || 60);
  const [to, setTo] = useState(email ?? defaultEmail ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const save = (next: boolean) => start(async () => {
    setMsg(null);
    const r = await setRenewalReminder(token, contractId, next, d, to);
    if (r.ok) { setEnabled(next); setMsg({ ok: true, text: next ? "Reminder on. We'll email you once, before the term ends." : "Reminder off." }); }
    else setMsg({ ok: false, text: r.error });
  });
  const when = termEnd ? fmtDate(addDays(termEnd, -d), "long") : null;
  return (
    <section className="rounded-3xl bg-surface p-6 ring-1 ring-line">
      <div className="flex items-start gap-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[color-mix(in_srgb,var(--pb)_12%,transparent)] text-[var(--pb)]"><BellRing className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[1.125rem] font-semibold text-ink">Renewal reminder</h2>
          <p className="mt-1 text-[0.9375rem] text-ink-muted">Optional. Switch it on and we&apos;ll email you before your term ends, so you have time to decide. It&apos;s off unless you turn it on.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-[10rem_minmax(0,1fr)]">
            <label className="text-[0.875rem] font-medium text-ink">Remind me
              <select value={d} onChange={(e) => setD(Number(e.target.value))} disabled={pending} className="mt-1.5 h-11 w-full rounded-xl border border-line-strong bg-surface px-3 text-[1rem] text-ink">
                <option value={30}>30 days before</option><option value={60}>60 days before</option><option value={90}>90 days before</option>
              </select></label>
            <label className="text-[0.875rem] font-medium text-ink">Send it to
              <input type="email" value={to} onChange={(e) => setTo(e.target.value)} disabled={pending} placeholder="you@yourbusiness.com.au" className="mt-1.5 h-11 w-full rounded-xl border border-line-strong bg-surface px-3 text-[1rem] text-ink placeholder:text-ink-faint" /></label>
          </div>
          {when && <p className="mt-2 text-[0.8125rem] text-ink-muted">That&apos;s on or around {when}.</p>}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {enabled
              ? <><button type="button" disabled={pending} onClick={() => save(true)} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--pb)] px-5 text-[0.9375rem] font-semibold text-white hover:brightness-95 disabled:opacity-50">{pending && <Loader2 className="h-4 w-4 animate-spin" />}Save changes</button>
                  <button type="button" disabled={pending} onClick={() => save(false)} className="inline-flex h-11 items-center rounded-xl px-5 text-[0.9375rem] font-medium text-ink ring-1 ring-line-strong hover:bg-zinc-50 disabled:opacity-50">Turn reminder off</button></>
              : <button type="button" disabled={pending} onClick={() => save(true)} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--pb)] px-5 text-[0.9375rem] font-semibold text-white hover:brightness-95 disabled:opacity-50">{pending && <Loader2 className="h-4 w-4 animate-spin" />}Turn reminder on</button>}
            <span className={`text-[0.875rem] ${enabled ? "font-medium text-emerald-700" : "text-ink-muted"}`}>{enabled ? "On" : "Off"}</span>
          </div>
          {msg && <p role="status" className={`mt-2 text-[0.875rem] ${msg.ok ? "text-emerald-700" : "text-rose-700"}`}>{msg.text}</p>}
        </div>
      </div>
    </section>
  );
}
