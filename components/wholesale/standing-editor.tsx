"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Repeat, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select, Textarea } from "@/components/ui/form";
import { deleteStanding, saveStanding, type StandingInput } from "@/app/(app)/wholesale/standing-actions";
import { fmtDate } from "@/lib/format";

export interface StandingRow { id: string; name: string; lines: { product_id: string; quantity: number }[]; repeat_weeks: number | null; next_date: string | null; venue_id: string | null; note: string | null; active: boolean; last_error: string | null }

/** Office: the customer's standard order (placed by them with one tap) and standing orders (placed automatically). */
export function StandingEditor({ customerId, rows, products, venues, nextDelivery, canEdit }: {
  customerId: string; rows: StandingRow[]; products: { id: string; name: string }[]; venues: { id: string; name: string }[]; nextDelivery: string; canEdit: boolean;
}) {
  const router = useRouter();
  const [edit, setEdit] = useState<StandingInput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const pname = (id: string) => products.find((p) => p.id === id)?.name ?? "Product no longer listed";
  const blank = (): StandingInput => ({ id: null, customer_id: customerId, name: "Standard order", lines: [], repeat_weeks: null, next_date: nextDelivery, venue_id: null, note: null, active: true });
  const save = () => edit && start(async () => { setError(null); const r = await saveStanding(edit); if (!r.ok) { setError(r.error); return; } setEdit(null); router.refresh(); });
  const remove = (id: string) => start(async () => { const r = await deleteStanding(id, customerId); if (!r.ok) setError(r.error); else router.refresh(); });
  const setLine = (i: number, patch: Partial<{ product_id: string; quantity: number }>) => edit && setEdit({ ...edit, lines: edit.lines.map((l, k) => (k === i ? { ...l, ...patch } : l)) });

  return (
    <section className="rounded-2xl bg-surface p-5 ring-1 ring-line">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600"><Repeat className="h-[18px] w-[18px]" /></span>
        <div className="flex-1">
          <h2 className="text-[1.0625rem] font-semibold text-ink">Standard &amp; standing orders</h2>
          <p className="text-[0.8125rem] text-ink-muted">A standard order is ready for the customer to place with one tap (Standard order tab in their portal). Set it to repeat and it&apos;s placed automatically 3 days before each delivery day.</p>
        </div>
        {canEdit && !edit && <Button size="sm" onClick={() => setEdit(blank())}><Plus className="h-4 w-4" />Add</Button>}
      </div>

      {rows.length === 0 && !edit && <p className="text-[0.875rem] text-ink-muted">None yet.</p>}
      <ul className="divide-y divide-line">
        {rows.map((s) => (
          <li key={s.id} className="py-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="flex-1 font-semibold text-ink">{s.name}</p>
              {s.repeat_weeks ? <Badge tone={s.active ? "green" : "neutral"}>{s.active ? `Every ${s.repeat_weeks === 1 ? "week" : `${s.repeat_weeks} weeks`}${s.next_date ? ` · next ${fmtDate(s.next_date)}` : ""}` : "Paused"}</Badge> : <Badge tone="neutral">One tap</Badge>}
              {canEdit && <>
                <Button size="sm" variant="ghost" aria-label={`Edit ${s.name}`} onClick={() => setEdit({ id: s.id, customer_id: customerId, name: s.name, lines: s.lines, repeat_weeks: s.repeat_weeks, next_date: s.next_date ?? nextDelivery, venue_id: s.venue_id, note: s.note, active: s.active })}><Pencil className="h-4 w-4" /></Button>
                <Button size="sm" variant="ghost" aria-label={`Delete ${s.name}`} disabled={busy} onClick={() => remove(s.id)}><Trash2 className="h-4 w-4" /></Button>
              </>}
            </div>
            <p className="mt-1 text-[0.875rem] text-ink-muted">{s.lines.map((l) => `${l.quantity} × ${pname(l.product_id)}`).join(" · ")}{s.venue_id ? ` — ${venues.find((v) => v.id === s.venue_id)?.name ?? ""}` : ""}</p>
            {s.last_error && <p className="mt-1 text-[0.8125rem] text-red-700">Last attempt didn&apos;t go through: {s.last_error}</p>}
          </li>
        ))}
      </ul>

      {edit && (
        <div className="mt-4 space-y-4 rounded-xl bg-zinc-50 p-4 ring-1 ring-line">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label htmlFor="so-name">Name</Label><Input id="so-name" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></div>
            {venues.length > 0 && <div><Label htmlFor="so-venue">Venue</Label><Select id="so-venue" value={edit.venue_id ?? ""} onChange={(e) => setEdit({ ...edit, venue_id: e.target.value || null })}><option value="">{venues.length === 1 ? venues[0].name : "Choose…"}</option>{venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</Select></div>}
          </div>
          <div>
            <Label>Products</Label>
            <ul className="space-y-2">
              {edit.lines.map((l, i) => (
                <li key={i} className="flex gap-2">
                  <Select aria-label="Product" value={l.product_id} onChange={(e) => setLine(i, { product_id: e.target.value })} className="min-w-0 flex-1">
                    <option value="">Choose a product…</option>
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </Select>
                  <Input aria-label="Quantity" inputMode="numeric" value={String(l.quantity)} onChange={(e) => setLine(i, { quantity: Number(e.target.value.replace(/\D/g, "")) || 0 })} className="w-20" />
                  <Button variant="ghost" aria-label="Remove line" onClick={() => setEdit({ ...edit, lines: edit.lines.filter((_, k) => k !== i) })}><X className="h-4 w-4" /></Button>
                </li>
              ))}
            </ul>
            <Button size="sm" className="mt-2" onClick={() => setEdit({ ...edit, lines: [...edit.lines, { product_id: "", quantity: 1 }] })}><Plus className="h-4 w-4" />Add a product</Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label htmlFor="so-repeat">Repeat</Label>
              <Select id="so-repeat" value={edit.repeat_weeks ?? ""} onChange={(e) => setEdit({ ...edit, repeat_weeks: e.target.value ? Number(e.target.value) : null })}>
                <option value="">Don&apos;t repeat — the customer places it</option>
                {Array.from({ length: 12 }, (_, k) => k + 1).map((n) => <option key={n} value={n}>Every {n === 1 ? "week" : `${n} weeks`} — placed automatically</option>)}
              </Select>
            </div>
            {edit.repeat_weeks && <div><Label htmlFor="so-next">Next delivery day</Label><Input id="so-next" type="date" value={edit.next_date ?? ""} onChange={(e) => setEdit({ ...edit, next_date: e.target.value || null })} /></div>}
          </div>
          {edit.repeat_weeks && <label className="flex items-center gap-2 text-[0.875rem] text-ink"><input type="checkbox" checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} className="h-4 w-4" />On (untick to pause)</label>}
          <div><Label htmlFor="so-note">Note on each order</Label><Textarea id="so-note" rows={2} value={edit.note ?? ""} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></div>
          {error && <p role="alert" className="text-[0.875rem] text-red-700">{error}</p>}
          <div className="flex gap-2"><Button variant="primary" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save"}</Button><Button variant="ghost" onClick={() => { setEdit(null); setError(null); }}>Cancel</Button></div>
        </div>
      )}
      {error && !edit && <p role="alert" className="mt-2 text-[0.875rem] text-red-700">{error}</p>}
    </section>
  );
}
