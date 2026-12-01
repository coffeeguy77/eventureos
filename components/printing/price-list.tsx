"use client";

import { Fragment, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/form";
import { importGuide, saveGuideItem, type GuideRow } from "@/app/(app)/printing/price-actions";

const d = (c: number | null | undefined) => (c == null ? "—" : `$${(c / 100).toFixed(2)}`);
const dv = (c: number | null | undefined) => (c == null ? "" : (c / 100).toFixed(2));
type Row = GuideRow & { price_2023_cents: number | null; cost_cents: number | null; source_page: number | null };

function RowEdit({ r, onDone }: { r: Row; onDone: () => void }) {
  const router = useRouter();
  const [v, setV] = useState({ price: dv(r.price_cents), minimum: dv(r.minimum_cents), cost: dv(r.cost_cents) });
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const save = (extra: { reviewed?: boolean } = {}) => start(async () => {
    const res = await saveGuideItem(r.id, { ...v, ...extra });
    if (!res.ok) { setMsg(res.error); return; }
    onDone(); router.refresh();
  });
  return (
    <div className="space-y-3 bg-canvas px-4 py-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-[0.75rem] text-ink-muted">Price ex GST ($ per {r.unit})<Input inputMode="decimal" value={v.price} onChange={(e) => setV({ ...v, price: e.target.value })} /></label>
        <label className="text-[0.75rem] text-ink-muted">Minimum charge ($, optional)<Input inputMode="decimal" value={v.minimum} onChange={(e) => setV({ ...v, minimum: e.target.value })} /></label>
        <label className="text-[0.75rem] text-ink-muted">Your cost ($, optional — never shown to customers)<Input inputMode="decimal" value={v.cost} onChange={(e) => setV({ ...v, cost: e.target.value })} /></label>
      </div>
      <p className="text-[0.75rem] text-ink-muted">2023 benchmark {d(r.price_2023_cents)}{r.source_page ? ` · guide page ${r.source_page}` : ""}</p>
      {msg && <p role="alert" className="text-[0.8125rem] text-red-700">{msg}</p>}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="primary" disabled={busy} onClick={() => save({ reviewed: true })}><Check className="h-4 w-4" />Save &amp; mark checked</Button>
        <Button size="sm" disabled={busy} onClick={() => save()}>Save</Button>
        <Button size="sm" variant="ghost" onClick={onDone}>Cancel</Button>
      </div>
    </div>
  );
}

/** The price guide rows, grouped by product, with edit / checked / shown-to-customers controls. */
export function GuideTable({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const toggle = (r: Row, patch: { reviewed?: boolean; enabled?: boolean }) => start(async () => { setErr(null); const res = await saveGuideItem(r.id, patch); if (!res.ok) setErr(res.error); else router.refresh(); });
  let last = "";
  return (
    <Card className="overflow-hidden">
      {err && <p role="alert" className="border-b border-line bg-red-50 px-4 py-2 text-[0.8125rem] text-red-800">{err}</p>}
      <ul className="divide-y divide-line">
        {rows.map((r) => {
          const head = `${r.category} · ${r.product}`;
          const show = head !== last; last = head;
          return (
            <Fragment key={r.id}>
              {show && <li className="bg-canvas px-4 py-2 text-[0.75rem] font-semibold text-ink-muted">{head}</li>}
              <li>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5">
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="text-[0.875rem] text-ink">{r.variant || r.product}<span className="ml-2 text-[0.75rem] text-ink-faint">{r.ref}</span></p>
                    {r.flag && <p className="mt-0.5 flex items-start gap-1 text-[0.75rem] text-amber-800"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{r.flag}</p>}
                  </div>
                  <p className="w-40 text-right text-[0.875rem] tabular-nums text-ink">{d(r.price_cents)} <span className="text-[0.75rem] text-ink-muted">/ {r.unit}</span>{r.minimum_cents ? <span className="block text-[0.6875rem] text-ink-muted">min {d(r.minimum_cents)}</span> : null}</p>
                  <label className="flex items-center gap-1.5 text-[0.75rem] text-ink-muted"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={r.reviewed} disabled={busy} onChange={(e) => toggle(r, { reviewed: e.target.checked })} />Checked</label>
                  <label className={`flex items-center gap-1.5 text-[0.75rem] ${r.reviewed ? "text-ink-muted" : "text-ink-faint"}`}><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={r.enabled} disabled={busy || !r.reviewed} onChange={(e) => toggle(r, { enabled: e.target.checked })} />Customers</label>
                  <Button size="sm" variant="ghost" aria-label={`Edit ${r.ref}`} onClick={() => setOpen(open === r.id ? null : r.id)}><Pencil className="h-4 w-4" /></Button>
                </div>
                {open === r.id && <RowEdit r={r} onDone={() => setOpen(null)} />}
              </li>
            </Fragment>
          );
        })}
      </ul>
    </Card>
  );
}

/** Import (or top up) the price guide: shows what will be added first. Never changes prices already here. */
export function GuideImport({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [preview, setPreview] = useState<{ total: number; adding: number; already: number; flagged: number; shells: number } | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, start] = useTransition();
  const look = () => start(async () => { const r = await importGuide(false); if (r.ok) setPreview(r.data); else setMsg({ ok: false, text: r.error }); });
  const go = () => start(async () => { const r = await importGuide(true); if (!r.ok) { setMsg({ ok: false, text: r.error }); return; } setMsg({ ok: true, text: `Added ${r.data.adding} prices — all off until checked.` }); setPreview(null); router.refresh(); });
  return (
    <div className={compact ? "text-[0.8125rem] text-ink-muted" : ""}>
      {!compact && <><h2 className="text-[1.0625rem] font-semibold text-ink">Import the sign price guide</h2><p className="mt-1 text-[0.875rem] text-ink-muted">460 prices across lettering, vehicle signage, apparel, engraving, safety signage, stickers and installation. Each one comes in switched off and marked &ldquo;to check&rdquo;. Odd-looking rows are flagged.</p></>}
      {!preview ? <Button size="sm" className={compact ? "" : "mt-3"} disabled={busy} onClick={look}>{compact ? "Check for missing price guide rows" : "Preview the import"}</Button> : (
        <div className="mt-2 space-y-2">
          <p className="text-[0.875rem] text-ink">{preview.adding} to add · {preview.already} already here · {preview.flagged} of the new ones flagged to check.</p>
          {preview.adding > 0 ? <Button size="sm" variant="primary" disabled={busy} onClick={go}>Add {preview.adding} prices</Button> : <p className="text-[0.8125rem] text-ink-muted">Nothing to add.</p>}
        </div>
      )}
      {msg && <p role={msg.ok ? "status" : "alert"} className={`mt-2 text-[0.8125rem] ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>{msg.text}</p>}
    </div>
  );
}
