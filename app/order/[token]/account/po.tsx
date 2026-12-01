"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileText } from "lucide-react";
import { updatePoNumber } from "../standard/actions";

/** The customer's current purchase order number — used on every order until they change it. */
export function PoNumber({ token, current, required }: { token: string; current: string; required: boolean }) {
  const router = useRouter();
  const [v, setV] = useState(current);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, start] = useTransition();
  const save = () => start(async () => {
    const r = await updatePoNumber(token, v);
    setMsg(r.ok ? { ok: true, text: "Saved — new orders use this PO." } : { ok: false, text: r.error });
    if (r.ok) router.refresh();
  });
  return (
    <section className="rounded-3xl bg-surface p-6 ring-1 ring-line">
      <h2 className="flex items-center gap-2 text-[1.125rem] font-semibold text-ink"><FileText className="h-5 w-5 text-ink-muted" />Purchase order</h2>
      <p className="mt-1 text-[0.9375rem] text-ink-muted">{required ? "A PO number is needed on every order." : "Added to your orders and invoices."} When you get a new PO, update it here.</p>
      <div className="mt-3 flex gap-2">
        <input value={v} onChange={(e) => setV(e.target.value.slice(0, 60))} aria-label="Purchase order number" placeholder="PO number" className="h-11 min-w-0 flex-1 rounded-xl border border-line-strong bg-surface px-3 text-[1rem] text-ink placeholder:text-ink-faint" />
        <button type="button" onClick={save} disabled={busy || v.trim() === current} className="h-11 shrink-0 rounded-xl bg-[var(--pb)] px-5 text-[0.9375rem] font-semibold text-white hover:brightness-95 disabled:opacity-40">{busy ? "Saving…" : "Save"}</button>
      </div>
      {msg && <p role={msg.ok ? "status" : "alert"} className={`mt-2 text-[0.875rem] ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>{msg.text}</p>}
    </section>
  );
}
