"use client";

import { useEffect, useState, useTransition } from "react";
import { AlertTriangle, BookOpen, Loader2, Plus, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { priceGuideLine, unitKind } from "@/lib/printing/guide";
import { searchGuide, type GuideRow } from "@/app/(app)/printing/price-actions";

const d = (c: number | null) => (c == null ? "No price" : `$${(c / 100).toFixed(2)}`);

/** Add a line to a print job from the sign price guide: find it, enter how many (or size / hours), see the price, add. */
export function GuidePicker({ onAdd }: { onAdd: (line: { description: string; amount: number }) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<GuideRow[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [pick, setPick] = useState<GuideRow | null>(null);
  const [v, setV] = useState({ qty: "1", w: "", h: "", people: "1", hours: "" });
  const [busy, start] = useTransition();
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => start(async () => { const r = await searchGuide(q); if (r.ok) { setRows(r.data); setErr(null); } else setErr(r.error); }), 250);
    return () => clearTimeout(t);
  }, [q, open]);
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-brand-600"><BookOpen className="h-4 w-4" />Add from the price guide</button>;
  const kind = pick ? unitKind(pick.unit) : "each";
  const line = pick ? priceGuideLine(pick, { qty: Number(v.qty), widthMm: Number(v.w), heightMm: Number(v.h), people: Number(v.people), hours: Number(v.hours) }) : null;
  const add = () => { if (line?.ok) { onAdd({ description: line.description.slice(0, 200), amount: line.amount_cents / 100 }); setPick(null); setV({ qty: "1", w: "", h: "", people: "1", hours: "" }); } };
  return (
    <div className="rounded-xl bg-canvas p-3 ring-1 ring-line">
      <div className="flex items-center gap-2">
        <Search className="h-4 w-4 shrink-0 text-ink-muted" />
        <Input autoFocus aria-label="Search the price guide" placeholder="Search: letters 300, magnets 900, hi-vis, install…" value={q} onChange={(e) => setQ(e.target.value)} />
        {busy && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-ink-muted" />}
        <button type="button" aria-label="Close the price guide" onClick={() => { setOpen(false); setPick(null); }} className="grid h-9 w-9 shrink-0 place-items-center text-ink-faint hover:text-ink"><X className="h-4 w-4" /></button>
      </div>
      {err && <p role="alert" className="mt-2 text-[0.8125rem] text-red-700">{err}</p>}
      {pick ? (
        <div className="mt-3 space-y-3">
          <p className="text-[0.875rem] font-medium text-ink">{pick.product}{pick.variant ? ` — ${pick.variant}` : ""} <span className="font-normal text-ink-muted">· {d(pick.price_cents)} per {pick.unit}</span></p>
          {!pick.reviewed && <p className="flex items-start gap-1 text-[0.75rem] text-amber-800"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />Not checked yet{pick.flag ? ` — ${pick.flag}` : ""}. Make sure the price is right before you send it.</p>}
          <div className="flex flex-wrap gap-3">
            {kind === "area" ? <>
              <label className="text-[0.75rem] text-ink-muted">How many<Input inputMode="numeric" className="w-20" value={v.qty} onChange={(e) => setV({ ...v, qty: e.target.value })} /></label>
              <label className="text-[0.75rem] text-ink-muted">Width (mm)<Input inputMode="numeric" className="w-28" value={v.w} onChange={(e) => setV({ ...v, w: e.target.value })} /></label>
              <label className="text-[0.75rem] text-ink-muted">Height (mm)<Input inputMode="numeric" className="w-28" value={v.h} onChange={(e) => setV({ ...v, h: e.target.value })} /></label>
            </> : kind === "person_hour" ? <>
              <label className="text-[0.75rem] text-ink-muted">People<Input inputMode="numeric" className="w-20" value={v.people} onChange={(e) => setV({ ...v, people: e.target.value })} /></label>
              <label className="text-[0.75rem] text-ink-muted">Hours each<Input inputMode="decimal" className="w-24" value={v.hours} onChange={(e) => setV({ ...v, hours: e.target.value })} /></label>
            </> : kind === "hour" ? (
              <label className="text-[0.75rem] text-ink-muted">Hours<Input inputMode="decimal" className="w-24" value={v.hours} onChange={(e) => setV({ ...v, hours: e.target.value })} /></label>
            ) : (
              <label className="text-[0.75rem] text-ink-muted">How many ({pick.unit})<Input inputMode="numeric" className="w-24" value={v.qty} onChange={(e) => setV({ ...v, qty: e.target.value })} /></label>
            )}
          </div>
          {line && (line.ok ? <p className="text-[0.875rem] text-ink">{line.measure}{line.minimumApplied ? " — minimum charge" : ""}: <span className="font-semibold tabular-nums">${(line.amount_cents / 100).toFixed(2)}</span> ex GST</p> : <p className="text-[0.8125rem] text-red-700">{line.error}</p>)}
          <div className="flex gap-2"><Button size="sm" variant="primary" disabled={!line?.ok} onClick={add}><Plus className="h-4 w-4" />Add to job</Button><Button size="sm" variant="ghost" onClick={() => setPick(null)}>Back</Button></div>
        </div>
      ) : (
        <ul className="mt-2 max-h-80 divide-y divide-line overflow-y-auto">
          {rows.map((r) => {
            const ex = unitKind(r.unit) === "example";
            return (
              <li key={r.id}>
                <button type="button" disabled={ex || r.price_cents == null} onClick={() => setPick(r)} className="flex w-full flex-wrap items-center gap-x-3 gap-y-0.5 px-1 py-2 text-left hover:bg-surface disabled:opacity-50">
                  <span className="min-w-0 flex-1 basis-48 text-[0.8125rem] text-ink">{r.product}{r.variant ? <span className="text-ink-muted"> — {r.variant}</span> : null}<span className="block text-[0.6875rem] text-ink-faint">{r.category} · {r.ref}{!r.reviewed ? " · not checked" : ""}{r.flag ? " · flagged" : ""}{ex ? " · example only" : ""}</span></span>
                  <span className="text-[0.8125rem] tabular-nums text-ink">{d(r.price_cents)} <span className="text-ink-muted">/ {r.unit}</span></span>
                </button>
              </li>
            );
          })}
          {!rows.length && !busy && !err && <li className="py-3 text-[0.8125rem] text-ink-muted">Nothing found.</li>}
        </ul>
      )}
    </div>
  );
}
