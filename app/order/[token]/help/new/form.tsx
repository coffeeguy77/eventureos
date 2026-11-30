"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { TICKET_KINDS } from "@/lib/wholesale/ticket-kinds";
import { raiseTicket } from "../actions";
import { cn } from "@/lib/cn";

const field = "w-full rounded-xl bg-surface px-4 text-[1rem] text-ink ring-1 ring-inset ring-line-strong outline-none focus:ring-2 focus:ring-[var(--pb)]";

export function NewTicketForm({ token, orders, venues, defaultOrder, defaultKind, defaultName }: { token: string; orders: { id: string; label: string }[]; venues: { id: string; name: string }[]; defaultOrder: string; defaultKind: string; defaultName: string }) {
  const router = useRouter();
  const [orderId, setOrderId] = useState(defaultOrder);
  const [venueId, setVenueId] = useState("");
  const [kind, setKind] = useState(defaultKind in TICKET_KINDS ? defaultKind : "");
  const [message, setMessage] = useState("");
  const [name, setName] = useState(defaultName);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const submit = () => start(async () => {
    setErr(null);
    if (!kind) { setErr("Choose what the problem is."); return; }
    const r = await raiseTicket(token, { orderId: orderId || null, venueId: venueId || null, kind, message, name }).catch(() => ({ ok: false as const, error: "Couldn't reach us — check your connection and try again." }));
    if (!r.ok) { setErr(r.error); return; }
    router.push(`/order/${token}/help/${r.id}`);
  });
  return (
    <div className="mt-6 space-y-6 rounded-3xl bg-surface p-5 ring-1 ring-line sm:p-7">
      <fieldset>
        <legend className="mb-2 text-[0.9375rem] font-semibold text-ink">What&apos;s the problem?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {Object.entries(TICKET_KINDS).map(([k, label]) => (
            <label key={k} className={cn("flex cursor-pointer items-center gap-3 rounded-xl px-4 py-3 text-[0.9375rem] ring-1 ring-inset", kind === k ? "bg-[color-mix(in_srgb,var(--pb)_10%,transparent)] text-ink ring-[var(--pb)]" : "text-ink ring-line hover:ring-line-strong")}>
              <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="h-4 w-4 accent-[var(--pb)]" />{label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-[0.9375rem] font-semibold text-ink">Which order? <span className="font-normal text-ink-muted">(optional)</span>
          <select value={orderId} onChange={(e) => setOrderId(e.target.value)} className={cn(field, "mt-1.5 h-12")}>
            <option value="">Not about a particular order</option>
            {orders.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select></label>
        {venues.length > 0 && <label className="block text-[0.9375rem] font-semibold text-ink">Which venue? <span className="font-normal text-ink-muted">(optional)</span>
          <select value={venueId} onChange={(e) => setVenueId(e.target.value)} className={cn(field, "mt-1.5 h-12")}>
            <option value="">—</option>{venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select></label>}
      </div>
      <label className="block text-[0.9375rem] font-semibold text-ink">Tell us what happened
        <textarea rows={5} value={message} onChange={(e) => setMessage(e.target.value)} className={cn(field, "mt-1.5 py-3")} placeholder="e.g. We ordered 15 × Royals Blend 1 kg but 12 arrived." /></label>
      <label className="block text-[0.9375rem] font-semibold text-ink">Your name
        <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={cn(field, "mt-1.5 h-12")} /></label>
      {err && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-[0.875rem] text-rose-800 ring-1 ring-inset ring-rose-200">{err}</p>}
      <button type="button" disabled={pending} onClick={submit} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--pb)] px-6 text-[1rem] font-semibold text-white hover:brightness-95 disabled:opacity-50 sm:w-auto">{pending && <Loader2 className="h-4 w-4 animate-spin" />}Send</button>
    </div>
  );
}
