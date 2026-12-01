"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Minus, Pause, Play, Plus, Repeat, Truck, X } from "lucide-react";
import { placeStandard, saveStandardLines, setStandingActive } from "./actions";

export interface StandardView {
  id: string; name: string; note: string | null; active: boolean; repeatWeeks: number | null; nextLabel: string | null; venue: string | null;
  lines: { product_id: string; quantity: number; name: string; price: number; available: boolean; min: number }[];
}

const fmt = (n: number, cur: string) => new Intl.NumberFormat("en-AU", { style: "currency", currency: cur }).format(n);

function One({ token, s, currency, fulfilment, dates, poNumber, requiresPo, canEdit, askOrderer, ordererName }: { token: string; s: StandardView; currency: string; fulfilment: string; dates: { iso: string; label: string }[]; poNumber: string; requiresPo: boolean; canEdit: boolean; askOrderer: boolean; ordererName: string }) {
  const router = useRouter();
  const [qty, setQty] = useState<Record<string, number>>(Object.fromEntries(s.lines.map((l) => [l.product_id, l.quantity])));
  const [po, setPo] = useState(poNumber);
  const [byName, setByName] = useState(ordererName);
  const [byEmail, setByEmail] = useState("");
  const [when, setWhen] = useState(dates[0]?.iso ?? "");
  const [pickup, setPickup] = useState(fulfilment === "pickup");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, start] = useTransition();
  const lines = s.lines.filter((l) => (qty[l.product_id] ?? 0) > 0);
  const changed = s.lines.some((l) => (qty[l.product_id] ?? 0) !== l.quantity);
  const goods = lines.reduce((t, l) => t + l.price * (qty[l.product_id] ?? 0), 0);
  const posted = fulfilment === "post" && !pickup;
  const set = (id: string, n: number) => setQty((q) => ({ ...q, [id]: Math.max(0, Math.min(1000, Math.round(n) || 0)) }));
  const payload = () => lines.map((l) => ({ product_id: l.product_id, quantity: qty[l.product_id] }));

  const place = () => {
    setMsg(null);
    if (requiresPo && !po.trim()) { setMsg({ ok: false, text: "Enter your purchase order number." }); return; }
    start(async () => {
      const r = await placeStandard(token, s.id, payload(), po.trim() || null, pickup ? "pickup" : "delivery", posted ? null : when, askOrderer ? { name: byName.trim() || null, email: byEmail.trim() || null } : null);
      if (!r.ok) { setMsg({ ok: false, text: r.error }); return; }
      if (r.redirect) { window.location.href = r.redirect; return; }
      router.push(`/order/${token}?ok=${encodeURIComponent(r.number)}`);
    });
  };
  const save = () => start(async () => { const r = await saveStandardLines(token, s.id, payload()); setMsg(r.ok ? { ok: true, text: "Saved — this is now your standard order." } : { ok: false, text: r.error }); if (r.ok) router.refresh(); });
  const toggle = () => start(async () => { const r = await setStandingActive(token, s.id, !s.active); if (!r.ok) setMsg({ ok: false, text: r.error }); else router.refresh(); });

  return (
    <section className="rounded-3xl bg-surface p-5 ring-1 ring-line sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[1.375rem] font-bold text-ink">{s.name}</h2>
          {s.venue && <p className="text-[0.9375rem] text-ink-muted">For {s.venue}</p>}
        </div>
        {s.repeatWeeks && (
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.8125rem] font-medium ring-1 ring-inset ${s.active ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-zinc-100 text-zinc-700 ring-zinc-200"}`}>
              <Repeat className="h-3.5 w-3.5" />{s.active ? `Every ${s.repeatWeeks === 1 ? "week" : `${s.repeatWeeks} weeks`}` : "Paused"}
            </span>
            {canEdit && <button type="button" onClick={toggle} disabled={busy} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[0.8125rem] font-semibold text-ink ring-1 ring-line hover:bg-zinc-50 disabled:opacity-50">{s.active ? <><Pause className="h-4 w-4" />Pause</> : <><Play className="h-4 w-4" />Restart</>}</button>}
          </div>
        )}
      </div>
      {s.repeatWeeks && s.active && s.nextLabel && <p className="mt-2 text-[0.9375rem] text-ink">We place this for you automatically. Next one: <span className="font-semibold">{s.nextLabel}</span>. Change the quantities below and press Save to change what&apos;s sent.</p>}

      <ul className="mt-4 divide-y divide-line border-y border-line">
        {s.lines.map((l) => {
          const q = qty[l.product_id] ?? 0;
          return (
            <li key={l.product_id} className={`flex flex-wrap items-center gap-3 py-3 ${q === 0 ? "opacity-50" : ""}`}>
              <div className="min-w-0 flex-1">
                <p className="text-[1rem] font-medium text-ink">{l.name}</p>
                <p className="text-[0.875rem] text-ink-muted">{l.available ? `${fmt(l.price, currency)} each` : "Not available at the moment"}</p>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" aria-label={`One less ${l.name}`} onClick={() => set(l.product_id, q - 1)} className="grid h-10 w-10 place-items-center rounded-lg ring-1 ring-line hover:bg-zinc-50"><Minus className="h-4 w-4" /></button>
                <input inputMode="numeric" aria-label={`${l.name} quantity`} value={q} onChange={(e) => set(l.product_id, Number(e.target.value))} className="h-10 w-16 rounded-lg border border-line-strong bg-surface text-center text-[1rem] tabular-nums text-ink" />
                <button type="button" aria-label={`One more ${l.name}`} onClick={() => set(l.product_id, q + 1)} className="grid h-10 w-10 place-items-center rounded-lg ring-1 ring-line hover:bg-zinc-50"><Plus className="h-4 w-4" /></button>
                <button type="button" aria-label={`Remove ${l.name}`} onClick={() => set(l.product_id, 0)} className="ml-1 grid h-10 w-10 place-items-center rounded-lg text-ink-muted hover:bg-zinc-50 hover:text-ink"><X className="h-4 w-4" /></button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 flex justify-between text-[1rem] text-ink"><span>Products</span><span className="font-semibold tabular-nums">{fmt(goods, currency)}</span></p>
      <p className="text-[0.8125rem] text-ink-muted">Plus delivery and GST where they apply — shown on your confirmation.</p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block text-[0.875rem] font-medium text-ink">Purchase order {requiresPo ? <span className="font-normal text-ink-muted">(needed)</span> : <span className="font-normal text-ink-muted">(optional)</span>}
          <input value={po} onChange={(e) => setPo(e.target.value.slice(0, 60))} placeholder="PO number" className="mt-1.5 h-11 w-full rounded-xl border border-line-strong bg-surface px-3 text-[1rem] text-ink placeholder:text-ink-faint" />
        </label>
        {posted
          ? <p className="flex items-center gap-2 self-end rounded-xl bg-zinc-50 px-3 py-2.5 text-[0.9375rem] text-ink ring-1 ring-line"><Truck className="h-5 w-5 shrink-0 text-ink-muted" />Posted by courier as soon as we receive it</p>
          : <label className="block text-[0.875rem] font-medium text-ink">{pickup ? "Ready for pickup" : "Delivery day"}
              <select value={when} onChange={(e) => setWhen(e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-line-strong bg-surface px-3 text-[1rem] text-ink">
                {dates.map((d) => <option key={d.iso} value={d.iso}>{d.label}</option>)}
              </select>
            </label>}
      </div>
      {askOrderer && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-[0.875rem] font-medium text-ink">Your name
            <input value={byName} onChange={(e) => setByName(e.target.value.slice(0, 120))} autoComplete="name" className="mt-1.5 h-11 w-full rounded-xl border border-line-strong bg-surface px-3 text-[1rem] text-ink" />
          </label>
          <label className="block text-[0.875rem] font-medium text-ink">Your email <span className="font-normal text-ink-muted">(we&apos;ll send you the invoice)</span>
            <input type="email" value={byEmail} onChange={(e) => setByEmail(e.target.value.slice(0, 200))} autoComplete="email" inputMode="email" className="mt-1.5 h-11 w-full rounded-xl border border-line-strong bg-surface px-3 text-[1rem] text-ink" />
          </label>
        </div>
      )}
      {fulfilment === "either" && <label className="mt-3 flex items-center gap-2 text-[0.9375rem] text-ink"><input type="checkbox" checked={pickup} onChange={(e) => setPickup(e.target.checked)} className="h-5 w-5" />I&apos;ll pick it up</label>}

      {msg && <p role={msg.ok ? "status" : "alert"} className={`mt-4 rounded-xl px-4 py-3 text-[0.9375rem] ring-1 ring-inset ${msg.ok ? "bg-emerald-50 text-emerald-900 ring-emerald-200" : "bg-red-50 text-red-800 ring-red-200"}`}>{msg.text}</p>}
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={place} disabled={busy || !lines.length} className="inline-flex h-12 flex-1 items-center justify-center rounded-xl bg-[var(--pb)] px-6 text-[1rem] font-semibold text-white hover:brightness-95 disabled:opacity-50 sm:flex-none">{busy ? "Working…" : "Place this order"}</button>
        {canEdit && changed && <button type="button" onClick={save} disabled={busy || !lines.length} className="inline-flex h-12 items-center rounded-xl px-5 text-[0.9375rem] font-semibold text-ink ring-1 ring-line hover:bg-zinc-50 disabled:opacity-50">Save as my standard order</button>}
      </div>
    </section>
  );
}

export function StandardOrders(p: { token: string; list: StandardView[]; currency: string; fulfilment: string; dates: { iso: string; label: string }[]; poNumber: string; requiresPo: boolean; canEdit: boolean; askOrderer: boolean; ordererName: string }) {
  return <div className="mt-6 space-y-6">{p.list.map((s) => <One key={s.id} s={s} {...p} />)}</div>;
}
