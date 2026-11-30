"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Pencil, Plus, Receipt, Trash2, Undo2, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select } from "@/components/ui/form";
import { billHireNow, deleteHire, deleteVenue, returnHire, saveHire, saveVenue, type VenueInput } from "@/app/(app)/wholesale/venue-actions";
import type { HireRate } from "@/lib/wholesale/hire";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/cn";

export interface VenueRow { id: string; name: string; address1: string | null; address2: string | null; suburb: string | null; state: string | null; postcode: string | null; delivery_instructions: string | null; deliver_to: string | null; active: boolean }
export interface HireRow { id: string; venue_id: string | null; item: string; serial: string | null; weekly_rate: number; start_date: string; returned_on: string | null; billed_through: string | null; notes: string | null }

const money = (n: number) => `$${Number(n).toLocaleString("en-AU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const addr = (v: VenueRow) => [v.address1, v.address2, [v.suburb, v.state, v.postcode].filter(Boolean).join(" ")].filter(Boolean).join(", ");

function Section({ icon: I, title, action, children }: { icon: typeof MapPin; title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-surface p-5 ring-1 ring-line">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600"><I className="h-[18px] w-[18px]" /></span>
        <h2 className="flex-1 text-[1.0625rem] font-semibold text-ink">{title}</h2>{action}
      </div>
      {children}
    </section>
  );
}

function VenueForm({ customerId, venue, venues, onDone }: { customerId: string; venue: VenueRow | null; venues: VenueRow[]; onDone: () => void }) {
  const router = useRouter();
  const [f, setF] = useState<VenueInput>({ id: venue?.id ?? null, customer_id: customerId, name: venue?.name ?? "", address1: venue?.address1 ?? "", address2: venue?.address2 ?? "", suburb: venue?.suburb ?? "", state: venue?.state ?? "ACT", postcode: venue?.postcode ?? "", delivery_instructions: venue?.delivery_instructions ?? "", deliver_to: venue?.deliver_to ?? "", active: venue?.active ?? true });
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = (k: keyof VenueInput, v: string | boolean) => setF((x) => ({ ...x, [k]: v }));
  const targets = venues.filter((v) => v.id !== venue?.id && !v.deliver_to);
  return (
    <div className="space-y-3 rounded-xl bg-zinc-50 p-4 ring-1 ring-inset ring-line">
      <div className="grid gap-3 sm:grid-cols-2">
        <div><Label htmlFor="vn">Venue name</Label><Input id="vn" value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Museum café" /></div>
        <div><Label htmlFor="vt" hint="where its coffee goes">Deliver to</Label>
          <Select id="vt" value={f.deliver_to ?? ""} onChange={(e) => set("deliver_to", e.target.value)}><option value="">This venue&apos;s address</option>{targets.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</Select></div>
      </div>
      {!f.deliver_to && <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div><Label htmlFor="va1">Address</Label><Input id="va1" value={f.address1} onChange={(e) => set("address1", e.target.value)} /></div>
        <div><Label htmlFor="va2">Address line 2</Label><Input id="va2" value={f.address2} onChange={(e) => set("address2", e.target.value)} /></div>
        <div className="grid grid-cols-[minmax(0,1fr)_5rem_6rem] gap-3 sm:col-span-2">
          <div><Label htmlFor="vs">Suburb</Label><Input id="vs" value={f.suburb} onChange={(e) => set("suburb", e.target.value)} /></div>
          <div><Label htmlFor="vst">State</Label><Input id="vst" value={f.state} onChange={(e) => set("state", e.target.value)} /></div>
          <div><Label htmlFor="vp">Postcode</Label><Input id="vp" inputMode="numeric" value={f.postcode} onChange={(e) => set("postcode", e.target.value)} /></div>
        </div>
        <div className="sm:col-span-2"><Label htmlFor="vi">Delivery instructions</Label><Input id="vi" value={f.delivery_instructions} onChange={(e) => set("delivery_instructions", e.target.value)} /></div>
      </div>}
      <label className="flex items-center gap-2 text-[0.8125rem] text-ink"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={f.active} onChange={(e) => set("active", e.target.checked)} />Can be ordered for</label>
      {err && <p role="alert" className="text-[0.8125rem] text-rose-700">{err}</p>}
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" disabled={pending} onClick={() => start(async () => { const r = await saveVenue(f); if (!r.ok) { setErr(r.error); return; } router.refresh(); onDone(); })}>Save venue</Button>
        <Button variant="ghost" onClick={onDone}>Cancel</Button>
        {venue && <Button variant="ghost" className="ml-auto" disabled={pending} onClick={() => start(async () => { const r = await deleteVenue(venue.id, customerId); if (!r.ok) { setErr(r.error); return; } router.refresh(); onDone(); })}><Trash2 className="h-4 w-4" />Delete</Button>}
      </div>
    </div>
  );
}

function HireForm({ customerId, venues, rates, hire, onDone }: { customerId: string; venues: VenueRow[]; rates: HireRate[]; hire: HireRow | null; onDone: () => void }) {
  const router = useRouter();
  const today = new Date().toISOString().slice(0, 10);
  const [f, setF] = useState({ item: hire?.item ?? "", serial: hire?.serial ?? "", weekly_rate: hire ? String(hire.weekly_rate) : "", start_date: hire?.start_date ?? today, venue_id: hire?.venue_id ?? (venues.length === 1 ? venues[0].id : ""), notes: hire?.notes ?? "" });
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));
  const billed = !!hire?.billed_through;
  return (
    <div className="space-y-3 rounded-xl bg-zinc-50 p-4 ring-1 ring-inset ring-line">
      {!hire && rates.length > 0 && <div><Label htmlFor="hp">From the hire price list</Label>
        <Select id="hp" value="" onChange={(e) => { const r = rates[Number(e.target.value)]; if (r) setF((x) => ({ ...x, item: r.name, weekly_rate: String(r.weekly) })); }}>
          <option value="">Choose…</option>{rates.map((r, i) => <option key={i} value={i}>{r.name} — {money(r.weekly)}/week + GST</option>)}
        </Select></div>}
      <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div><Label htmlFor="hi">Item</Label><Input id="hi" value={f.item} onChange={(e) => set("item", e.target.value)} /></div>
        <div><Label htmlFor="hs">Serial number</Label><Input id="hs" value={f.serial} onChange={(e) => set("serial", e.target.value)} /></div>
        <div className="grid grid-cols-2 gap-3 sm:col-span-2 sm:grid-cols-3">
          <div><Label htmlFor="hr" hint="before GST">Per week</Label><Input id="hr" inputMode="decimal" value={f.weekly_rate} onChange={(e) => set("weekly_rate", e.target.value)} /></div>
          <div><Label htmlFor="hd">Hire starts</Label><Input id="hd" type="date" value={f.start_date} disabled={billed} onChange={(e) => set("start_date", e.target.value)} /></div>
          {venues.length > 0 && <div className="col-span-2 sm:col-span-1"><Label htmlFor="hv">Venue</Label><Select id="hv" value={f.venue_id} onChange={(e) => set("venue_id", e.target.value)}><option value="">—</option>{venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</Select></div>}
        </div>
        <div className="sm:col-span-2"><Label htmlFor="hn" hint="office only">Notes</Label><Input id="hn" value={f.notes} onChange={(e) => set("notes", e.target.value)} /></div>
      </div>
      <p className="text-[0.75rem] text-ink-muted">Charged every week from the start date (GST added) on a weekly hire invoice, until you mark it returned. A week that has begun is charged in full.</p>
      {err && <p role="alert" className="text-[0.8125rem] text-rose-700">{err}</p>}
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" disabled={pending} onClick={() => start(async () => { const r = await saveHire({ id: hire?.id ?? null, customer_id: customerId, ...f }); if (!r.ok) { setErr(r.error); return; } router.refresh(); onDone(); })}>{hire ? "Save" : "Start hire"}</Button>
        <Button variant="ghost" onClick={onDone}>Cancel</Button>
        {hire && !billed && <Button variant="ghost" className="ml-auto" disabled={pending} onClick={() => start(async () => { const r = await deleteHire(hire.id, customerId); if (!r.ok) { setErr(r.error); return; } router.refresh(); onDone(); })}><Trash2 className="h-4 w-4" />Delete</Button>}
      </div>
    </div>
  );
}

/** A customer's venues (each can be delivered to another venue) and the equipment they hire, per venue. */
export function VenuesHire({ customerId, venues, hires, rates, canEdit }: { customerId: string; venues: VenueRow[]; hires: HireRow[]; rates: HireRate[]; canEdit: boolean }) {
  const router = useRouter();
  const [venueEdit, setVenueEdit] = useState<string | "new" | null>(null);
  const [hireEdit, setHireEdit] = useState<string | "new" | null>(null);
  const [retId, setRetId] = useState<string | null>(null);
  const [retDate, setRetDate] = useState(new Date().toISOString().slice(0, 10));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const name = (id: string | null) => venues.find((v) => v.id === id)?.name ?? null;
  const onHire = hires.filter((h) => !h.returned_on);
  const back = hires.filter((h) => h.returned_on);
  const weekly = onHire.reduce((t, h) => t + Number(h.weekly_rate), 0);

  return (
    <div className="space-y-6">
      <Section icon={MapPin} title="Venues" action={canEdit && venueEdit === null ? <Button size="sm" onClick={() => setVenueEdit("new")}><Plus className="h-4 w-4" />Add venue</Button> : undefined}>
        <p className="-mt-2 mb-3 text-[0.8125rem] text-ink-muted">For customers with more than one site. When they order, they choose the venue; a venue can be delivered to another venue (e.g. everything to their main site).</p>
        {venues.length === 0 && venueEdit === null && <p className="text-[0.875rem] text-ink-muted">No venues — orders go to the customer&apos;s own address.</p>}
        <ul className="space-y-2">
          {venues.map((v) => venueEdit === v.id
            ? <li key={v.id}><VenueForm customerId={customerId} venue={v} venues={venues} onDone={() => setVenueEdit(null)} /></li>
            : <li key={v.id} className="flex flex-wrap items-center gap-3 rounded-xl px-3 py-2.5 ring-1 ring-inset ring-line">
                <div className="min-w-0 flex-1"><p className="flex flex-wrap items-center gap-2 text-[0.9375rem] font-semibold text-ink">{v.name}{!v.active && <Badge tone="slate">Not ordering</Badge>}</p>
                  <p className="text-[0.8125rem] text-ink-muted">{v.deliver_to ? `Delivered to ${name(v.deliver_to) ?? "another venue"}` : addr(v) || "No address yet"}</p></div>
                {canEdit && <Button size="sm" variant="ghost" onClick={() => setVenueEdit(v.id)}><Pencil className="h-4 w-4" />Edit</Button>}
              </li>)}
          {venueEdit === "new" && <li><VenueForm customerId={customerId} venue={null} venues={venues} onDone={() => setVenueEdit(null)} /></li>}
        </ul>
      </Section>

      <Section icon={Wrench} title="Equipment on hire" action={canEdit ? <div className="flex flex-wrap gap-2">
        {onHire.length > 0 && <Button size="sm" disabled={pending} onClick={() => start(async () => { const r = await billHireNow(customerId); setMsg(r.ok ? { ok: true, text: r.data } : { ok: false, text: r.error }); router.refresh(); })}><Receipt className="h-4 w-4" />Invoice hire now</Button>}
        {hireEdit === null && <Button size="sm" onClick={() => setHireEdit("new")}><Plus className="h-4 w-4" />Hire equipment</Button>}</div> : undefined}>
        <p className="-mt-2 mb-3 text-[0.8125rem] text-ink-muted">Weekly hire, GST added, invoiced every Monday until returned.{onHire.length > 0 ? ` On hire now: ${money(weekly)} a week + GST.` : ""}</p>
        {msg && <p role="status" className={cn("mb-3 text-[0.8125rem]", msg.ok ? "text-emerald-700" : "text-rose-700")}>{msg.text}</p>}
        {hireEdit === "new" && <div className="mb-3"><HireForm customerId={customerId} venues={venues} rates={rates} hire={null} onDone={() => setHireEdit(null)} /></div>}
        {onHire.length === 0 && hireEdit !== "new" && <p className="text-[0.875rem] text-ink-muted">Nothing on hire.</p>}
        <ul className="space-y-2">
          {onHire.map((h) => hireEdit === h.id
            ? <li key={h.id}><HireForm customerId={customerId} venues={venues} rates={rates} hire={h} onDone={() => setHireEdit(null)} /></li>
            : <li key={h.id} className="rounded-xl px-3 py-2.5 ring-1 ring-inset ring-line">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="min-w-0 flex-1"><p className="text-[0.9375rem] font-semibold text-ink">{h.item}{h.serial ? <span className="font-normal text-ink-muted"> · serial {h.serial}</span> : null}</p>
                    <p className="text-[0.8125rem] text-ink-muted">{money(h.weekly_rate)}/week + GST · from {fmtDate(h.start_date)}{name(h.venue_id) ? ` · ${name(h.venue_id)}` : ""} · {h.billed_through ? `invoiced to ${fmtDate(h.billed_through)}` : "not invoiced yet"}</p></div>
                  {canEdit && <><Button size="sm" variant="ghost" onClick={() => setHireEdit(h.id)}><Pencil className="h-4 w-4" />Edit</Button><Button size="sm" onClick={() => { setRetId(h.id); setMsg(null); }}><Undo2 className="h-4 w-4" />Returned</Button></>}
                </div>
                {retId === h.id && <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-line pt-3">
                  <div><Label htmlFor={`rd-${h.id}`}>Returned on</Label><Input id={`rd-${h.id}`} type="date" value={retDate} onChange={(e) => setRetDate(e.target.value)} /></div>
                  <Button variant="primary" disabled={pending} onClick={() => start(async () => { const r = await returnHire(h.id, customerId, retDate); if (!r.ok) setMsg({ ok: false, text: r.error }); setRetId(null); router.refresh(); })}>Stop hire</Button>
                  <Button variant="ghost" onClick={() => setRetId(null)}>Cancel</Button>
                </div>}
              </li>)}
        </ul>
        {back.length > 0 && <details className="mt-4"><summary className="cursor-pointer text-[0.8125rem] font-medium text-ink-muted">Returned ({back.length})</summary>
          <ul className="mt-2 divide-y divide-line text-[0.8125rem]">{back.map((h) => <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span className="text-ink">{h.item}{name(h.venue_id) ? ` · ${name(h.venue_id)}` : ""}</span><span className="text-ink-muted">{fmtDate(h.start_date)} – {fmtDate(h.returned_on)}{canEdit && <button type="button" className="ml-3 font-medium text-brand-700 hover:underline" onClick={() => start(async () => { await returnHire(h.id, customerId, null); router.refresh(); })}>Undo</button>}</span></li>)}</ul></details>}
      </Section>
    </div>
  );
}
