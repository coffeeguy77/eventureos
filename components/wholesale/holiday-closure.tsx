"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Gift, Mail, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError, Input, Label, Select } from "@/components/ui/form";
import { SettingsCard } from "@/components/wholesale/settings-form";
import { saveHolidayClosure, sendHolidayEmailAll, sendHolidayEmailTest, type HolidayInput } from "@/app/(app)/wholesale/actions";

const MODES: { key: HolidayInput["planner"]; label: string; hint: string }[] = [
  { key: "off", label: "Off", hint: "Nobody sees the planner" },
  { key: "test", label: "Test", hint: "Only you — open a customer's portal while signed in" },
  { key: "live", label: "Live", hint: "Every customer sees it until the last delivery" },
];

/**
 * Wholesale → Settings: the Christmas (holiday) closure — closed dates, last and first deliveries, how the big order
 * is split on the labels, the customer planner (off / test / live) and the mail-out (test to yourself first).
 */
export function HolidayClosureCard({ initial, customers, canEdit, portalLive }: { initial: HolidayInput; customers: { id: string; name: string; token: string; hasEmail: boolean }[]; canEdit: boolean; portalLive: boolean }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [who, setWho] = useState(customers.find((c) => c.hasEmail)?.id ?? "");
  const [confirmAll, setConfirmAll] = useState(false);
  const [mailMsg, setMailMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const set = <K extends keyof HolidayInput>(k: K, val: HolidayInput[K]) => { setV((x) => ({ ...x, [k]: val })); setMsg(null); };
  const withEmail = customers.filter((c) => c.hasEmail).length;
  const token = customers.find((c) => c.id === who)?.token;
  const save = () => start(async () => { const r = await saveHolidayClosure(v); setMsg(r.ok ? { ok: true, text: "Saved." } : { ok: false, text: r.error }); if (r.ok) router.refresh(); });

  return (
    <SettingsCard icon={Gift} title="Christmas closure">
      <p className="-mt-2 mb-5 max-w-3xl text-[0.875rem] text-ink-muted">No deliveries can be chosen while you&apos;re closed, and standing orders skip those weeks. Customers get a planner that works out one bigger order from their last 3 months, labelled into ready-to-use and fresh-roast coffee.</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div><Label htmlFor="h_last">Last delivery</Label><Input id="h_last" type="date" value={v.last_delivery} disabled={!canEdit} onChange={(e) => set("last_delivery", e.target.value)} /></div>
        <div><Label htmlFor="h_from">Closed from</Label><Input id="h_from" type="date" value={v.from} disabled={!canEdit} onChange={(e) => set("from", e.target.value)} /></div>
        <div><Label htmlFor="h_to">Closed to</Label><Input id="h_to" type="date" value={v.to} disabled={!canEdit} onChange={(e) => set("to", e.target.value)} /></div>
        <div><Label htmlFor="h_back">First delivery back</Label><Input id="h_back" type="date" value={v.resume_delivery} disabled={!canEdit} onChange={(e) => set("resume_delivery", e.target.value)} /></div>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div><Label htmlFor="h_ready" hint="from delivery">Ready-to-use coffee covers</Label>
          <div className="flex items-center gap-2"><Input id="h_ready" type="number" min={0} max={60} value={v.ready_days} disabled={!canEdit} onChange={(e) => set("ready_days", Number(e.target.value))} className="w-24" /><span className="text-[0.875rem] text-ink-muted">days — the rest is fresh roast</span></div></div>
        <div><Label htmlFor="h_roast" hint="shown on labels">Fresh roast is roasted</Label><Input id="h_roast" value={v.roast_window} disabled={!canEdit} placeholder="14–16 Dec" onChange={(e) => set("roast_window", e.target.value)} /></div>
      </div>
      <div className="mt-4"><Label htmlFor="h_msg" hint="optional — top of the planner and in the email">Your note to customers</Label>
        <textarea id="h_msg" rows={3} value={v.message} disabled={!canEdit} onChange={(e) => set("message", e.target.value)} className="w-full rounded-lg bg-surface px-3 py-2 text-[0.9375rem] text-ink ring-1 ring-inset ring-line-strong focus:outline-none focus:ring-2 focus:ring-brand-400" /></div>

      <div className="mt-5">
        <p className="text-[0.875rem] font-semibold text-ink">Public holidays customers can tick</p>
        <ul className="mt-2 grid gap-2">
          {v.holidays.map((h, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2">
              <Input type="date" value={h.date} disabled={!canEdit} onChange={(e) => set("holidays", v.holidays.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)))} className="w-44" />
              <Input value={h.name} disabled={!canEdit} onChange={(e) => set("holidays", v.holidays.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} className="min-w-0 flex-1" />
              {canEdit && <button type="button" aria-label={`Remove ${h.name}`} onClick={() => set("holidays", v.holidays.filter((_, j) => j !== i))} className="grid h-11 w-11 place-items-center rounded-lg text-ink-muted ring-1 ring-line hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>}
            </li>
          ))}
        </ul>
        {canEdit && <button type="button" onClick={() => set("holidays", [...v.holidays, { date: "", name: "" }])} className="mt-2 inline-flex items-center gap-1.5 text-[0.875rem] font-medium text-brand-700 dark:text-brand-300"><Plus className="h-4 w-4" />Add a holiday</button>}
      </div>

      <div className="mt-5">
        <p className="text-[0.875rem] font-semibold text-ink">Customer planner</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Customer planner">
          {MODES.map((m) => (
            <button key={m.key} type="button" role="radio" aria-checked={v.planner === m.key} disabled={!canEdit} onClick={() => set("planner", m.key)}
              className={`rounded-xl px-4 py-3 text-left ring-1 ring-inset ${v.planner === m.key ? "bg-brand-50 ring-2 ring-brand-500 dark:bg-brand-950/40" : "bg-canvas ring-line"}`}>
              <span className="block text-[0.9375rem] font-semibold text-ink">{m.label}</span><span className="block text-[0.8125rem] text-ink-muted">{m.hint}</span>
            </button>
          ))}
        </div>
      </div>

      {canEdit && <div className="mt-5 flex flex-wrap items-center gap-3"><Button variant="primary" onClick={save} disabled={pending}>{pending ? "Saving…" : "Save closure"}</Button>{msg && (msg.ok ? <span className="text-[0.875rem] text-emerald-700 dark:text-emerald-300">{msg.text}</span> : <FormError message={msg.text} />)}</div>}

      <div className="mt-6 border-t border-line pt-5">
        <p className="flex items-center gap-2 text-[0.9375rem] font-semibold text-ink"><Mail className="h-4 w-4" />Try it, then email customers</p>
        <p className="mt-1 text-[0.8125rem] text-ink-muted">Pick a customer to see their planner exactly as they will (you need the planner on Test or Live, and to be signed in), or email their version to yourself.</p>
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <div className="min-w-0 flex-1 sm:max-w-sm"><Label htmlFor="h_who">Customer</Label>
            <Select id="h_who" value={who} onChange={(e) => setWho(e.target.value)}>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}{c.hasEmail ? "" : " (no email)"}</option>)}</Select></div>
          {token && <a href={`/order/${token}/holiday`} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-1.5 rounded-lg px-4 text-[0.875rem] font-semibold text-ink ring-1 ring-line hover:ring-brand-400">Open their planner<ExternalLink className="h-4 w-4" /></a>}
          {canEdit && <Button variant="secondary" disabled={pending || !who} onClick={() => start(async () => { const r = await sendHolidayEmailTest(who); setMailMsg(r.ok ? { ok: true, text: `Test email sent to you (${r.data}).` } : { ok: false, text: r.error }); })}>Email me a test</Button>}
        </div>
        {canEdit && (
          <div className="mt-4 rounded-xl bg-canvas p-4 ring-1 ring-line">
            <p className="text-[0.875rem] text-ink">Send everyone their planner link: <span className="font-semibold">{withEmail} active customer{withEmail === 1 ? "" : "s"}</span> with an email address.</p>
            {(v.planner !== "live" || !portalLive) && <p className="mt-1 text-[0.8125rem] text-ink-muted">Ready when the planner is Live{portalLive ? "" : " and the customer portal is turned on (above)"} — test it first.</p>}
            {!confirmAll ? (
              <Button variant="primary" className="mt-3" disabled={pending || initial.planner !== "live" || !portalLive || !withEmail} onClick={() => setConfirmAll(true)}>Email all customers…</Button>
            ) : (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-[0.875rem] font-semibold text-ink">Send to {withEmail} customers now?</span>
                <Button variant="primary" disabled={pending} onClick={() => start(async () => { const r = await sendHolidayEmailAll(); setConfirmAll(false); setMailMsg(r.ok ? { ok: true, text: `Sent to ${r.data.sent} customer${r.data.sent === 1 ? "" : "s"}.${r.data.skipped.length ? ` Skipped: ${r.data.skipped.join(", ")}.` : ""}` } : { ok: false, text: r.error }); })}>Yes, send</Button>
                <Button variant="secondary" onClick={() => setConfirmAll(false)}>Cancel</Button>
              </div>
            )}
          </div>
        )}
        {mailMsg && <div className="mt-3">{mailMsg.ok ? <p className="text-[0.875rem] text-emerald-700 dark:text-emerald-300">{mailMsg.text}</p> : <FormError message={mailMsg.text} />}</div>}
      </div>
    </SettingsCard>
  );
}
