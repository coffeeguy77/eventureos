"use client";

import { useState, useTransition } from "react";
import { CreditCard, Loader2, ShieldCheck } from "lucide-react";
import { addCard } from "./actions";

/** The card on file: charged when each order is placed. The account holder adds or replaces it on Stripe's own page. */
export function CardOnFile({ token, card, owner, notice }: { token: string; card: { brand: string | null; last4: string | null; exp: string | null } | null; owner: boolean; notice: { ok: boolean; text: string } | null }) {
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const label = card ? `${card.brand ? card.brand[0].toUpperCase() + card.brand.slice(1) : "Card"} ending ${card.last4 ?? "…"}${card.exp ? ` · expires ${card.exp}` : ""}` : null;
  return (
    <section className="rounded-3xl bg-surface p-6 ring-1 ring-line md:col-span-2">
      <h2 className="flex items-center gap-2 text-[1.125rem] font-semibold text-ink"><CreditCard className="h-5 w-5 text-ink-muted" />Payment card</h2>
      <p className="mt-1 text-[0.9375rem] text-ink-muted">Your card is charged when each order is placed. If the payment doesn&apos;t go through, the order isn&apos;t placed.</p>
      {notice && <p role="status" className={notice.ok ? "mt-3 rounded-xl bg-emerald-50 px-4 py-3 text-[0.875rem] text-emerald-800 ring-1 ring-inset ring-emerald-200" : "mt-3 rounded-xl bg-amber-50 px-4 py-3 text-[0.875rem] text-amber-900 ring-1 ring-inset ring-amber-200"}>{notice.text}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <p className="min-w-0 flex-1 text-[1rem] font-semibold text-ink">{label ?? <span className="font-normal text-ink-muted">No card saved yet.</span>}</p>
        {owner
          ? <button type="button" disabled={pending} onClick={() => start(async () => { setErr(null); const r = await addCard(token).catch(() => ({ ok: false as const, error: "Couldn't reach us." })); if (!r.ok) setErr(r.error); else window.location.href = r.data; })}
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-[var(--pb)] px-5 text-[0.9375rem] font-semibold text-white hover:brightness-95 disabled:opacity-50">{pending && <Loader2 className="h-4 w-4 animate-spin" />}{card ? "Replace card" : "Add a card"}</button>
          : <p className="text-[0.875rem] text-ink-muted">Ask the account holder to {card ? "change" : "add"} the card.</p>}
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-[0.75rem] text-ink-muted"><ShieldCheck className="h-4 w-4" />Card details are entered on Stripe&apos;s secure page and kept by Stripe — never stored here.</p>
      {err && <p role="alert" className="mt-2 text-[0.875rem] text-rose-700">{err}</p>}
    </section>
  );
}
