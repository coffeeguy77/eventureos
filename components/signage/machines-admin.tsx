"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { recordActual, saveMachine, setValidated } from "@/app/(app)/printing/machines/actions";

type Mat = { slug: string; name: string; filament_profile?: string; visible?: boolean };
type Q = { slug: string; name: string; process_profile?: string; layer_mm?: number };
export interface MachineRow { id: string; slug: string; name: string; slicer: string; printer_profile: string; colours: number; bed_x_mm: number; bed_y_mm: number; bed_z_mm: number; materials: Mat[]; qualities: Q[]; validated: boolean; visible: boolean }
export interface SliceRow { id: string; machine_slug: string; material: string; quality: string; infill_pct: number; colours: number; status: string; print_seconds: number | null; grams: number | null; actual_seconds: number | null; actual_grams: number | null; error: string | null; created_at: string }

function useAct() {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, ok = "Saved.") => start(async () => { const r = await fn(); setMsg(r.ok ? { ok: true, text: ok } : { ok: false, text: r.error ?? "Couldn't save." }); if (r.ok) router.refresh(); });
  return { busy, msg, run };
}

function Machine({ m, slices }: { m: MachineRow; slices: SliceRow[] }) {
  const { busy, msg, run } = useAct();
  const [v, setV] = useState({ ...m, materials: m.materials ?? [], qualities: m.qualities ?? [] });
  const checks = slices.filter((s) => s.machine_slug === m.slug && s.actual_seconds && s.print_seconds);
  const drift = checks.length ? Math.round((checks.reduce((a, s) => a + s.actual_seconds! / s.print_seconds!, 0) / checks.length - 1) * 100) : null;
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-[1.0625rem] font-semibold text-ink">{m.name}</h2>
        <Badge tone="neutral">{m.slicer === "prusaslicer" ? "PrusaSlicer" : "OrcaSlicer (Bambu profiles)"}</Badge>
        {m.validated ? <Badge tone="green">Checked against real prints</Badge> : <Badge tone="amber">Estimates until checked</Badge>}
        {drift != null && <span className="text-[0.75rem] text-ink-muted">Real prints run {drift >= 0 ? `${drift}% longer` : `${-drift}% shorter`} than the slicer on average ({checks.length} checked)</span>}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <label className="text-[0.75rem] text-ink-muted">Name<Input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></label>
        <label className="text-[0.75rem] text-ink-muted sm:col-span-2">Slicer printer profile (exact name)<Input value={v.printer_profile} onChange={(e) => setV({ ...v, printer_profile: e.target.value })} /></label>
        <label className="text-[0.75rem] text-ink-muted">Build size X (mm)<Input inputMode="numeric" value={v.bed_x_mm} onChange={(e) => setV({ ...v, bed_x_mm: Number(e.target.value) })} /></label>
        <label className="text-[0.75rem] text-ink-muted">Y (mm)<Input inputMode="numeric" value={v.bed_y_mm} onChange={(e) => setV({ ...v, bed_y_mm: Number(e.target.value) })} /></label>
        <label className="text-[0.75rem] text-ink-muted">Z (mm)<Input inputMode="numeric" value={v.bed_z_mm} onChange={(e) => setV({ ...v, bed_z_mm: Number(e.target.value) })} /></label>
        <label className="text-[0.75rem] text-ink-muted">Colours it can print<Input inputMode="numeric" value={v.colours} onChange={(e) => setV({ ...v, colours: Number(e.target.value) })} /></label>
        <label className="flex items-center gap-2 self-end text-[0.8125rem] text-ink"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={v.visible} onChange={(e) => setV({ ...v, visible: e.target.checked })} />Customers can choose it</label>
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div>
          <p className="text-[0.8125rem] font-semibold text-ink">Materials</p>
          <ul className="mt-2 space-y-2">{v.materials.map((x, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2">
              <Input aria-label="Code" value={x.slug} onChange={(e) => setV({ ...v, materials: v.materials.map((y, k) => (k === i ? { ...y, slug: e.target.value } : y)) })} className="w-20" />
              <Input aria-label="Name" value={x.name} onChange={(e) => setV({ ...v, materials: v.materials.map((y, k) => (k === i ? { ...y, name: e.target.value } : y)) })} className="w-28" />
              <Input aria-label="Filament profile" placeholder="Filament profile (optional)" value={x.filament_profile ?? ""} onChange={(e) => setV({ ...v, materials: v.materials.map((y, k) => (k === i ? { ...y, filament_profile: e.target.value } : y)) })} className="min-w-0 flex-1 basis-40" />
              <label className="flex items-center gap-1 text-[0.75rem] text-ink-muted"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={x.visible !== false} onChange={(e) => setV({ ...v, materials: v.materials.map((y, k) => (k === i ? { ...y, visible: e.target.checked } : y)) })} />On</label>
              <Button size="sm" variant="ghost" aria-label="Remove material" onClick={() => setV({ ...v, materials: v.materials.filter((_, k) => k !== i) })}><Trash2 className="h-4 w-4" /></Button>
            </li>))}</ul>
          <Button size="sm" variant="ghost" className="mt-1" onClick={() => setV({ ...v, materials: [...v.materials, { slug: "", name: "", visible: true }] })}><Plus className="h-4 w-4" />Add material</Button>
          <p className="mt-1 text-[0.75rem] text-ink-muted">Each material code needs a filament price in Prices (e.g. fil:petg:kg).</p>
        </div>
        <div>
          <p className="text-[0.8125rem] font-semibold text-ink">Qualities</p>
          <ul className="mt-2 space-y-2">{v.qualities.map((x, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2">
              <Input aria-label="Code" value={x.slug} onChange={(e) => setV({ ...v, qualities: v.qualities.map((y, k) => (k === i ? { ...y, slug: e.target.value } : y)) })} className="w-24" />
              <Input aria-label="Name" value={x.name} onChange={(e) => setV({ ...v, qualities: v.qualities.map((y, k) => (k === i ? { ...y, name: e.target.value } : y)) })} className="min-w-0 flex-1 basis-32" />
              <Input aria-label="Layer height (mm)" inputMode="decimal" value={x.layer_mm ?? ""} onChange={(e) => setV({ ...v, qualities: v.qualities.map((y, k) => (k === i ? { ...y, layer_mm: Number(e.target.value) } : y)) })} className="w-20" />
              <Input aria-label="Process profile" placeholder="Process profile (optional)" value={x.process_profile ?? ""} onChange={(e) => setV({ ...v, qualities: v.qualities.map((y, k) => (k === i ? { ...y, process_profile: e.target.value } : y)) })} className="min-w-0 flex-1 basis-40" />
              <Button size="sm" variant="ghost" aria-label="Remove quality" onClick={() => setV({ ...v, qualities: v.qualities.filter((_, k) => k !== i) })}><Trash2 className="h-4 w-4" /></Button>
            </li>))}</ul>
          <Button size="sm" variant="ghost" className="mt-1" onClick={() => setV({ ...v, qualities: [...v.qualities, { slug: "", name: "" }] })}><Plus className="h-4 w-4" />Add quality</Button>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="primary" disabled={busy} onClick={() => run(() => saveMachine(m.id, v))}>Save printer</Button>
        <Button size="sm" disabled={busy} onClick={() => run(() => setValidated(m.id, !m.validated), m.validated ? "Quotes for this printer are estimates again." : "Quotes for this printer are now instant.")}>{m.validated ? "Mark as not checked" : "Mark slicer results as checked"}</Button>
      </div>
      {msg && <p role={msg.ok ? "status" : "alert"} className={`mt-2 text-[0.8125rem] ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>{msg.text}</p>}
    </Card>
  );
}

function Actual({ s }: { s: SliceRow }) {
  const { busy, msg, run } = useAct();
  const [h, setH] = useState(""), [g, setG] = useState("");
  if (s.actual_seconds) return <span className="text-[0.75rem] text-ink-muted">Real: {(s.actual_seconds / 3600).toFixed(2)} h · {Number(s.actual_grams).toFixed(0)} g</span>;
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <Input aria-label="Real hours" placeholder="hours" inputMode="decimal" value={h} onChange={(e) => setH(e.target.value)} className="h-8 w-20" />
      <Input aria-label="Real grams" placeholder="grams" inputMode="decimal" value={g} onChange={(e) => setG(e.target.value)} className="h-8 w-20" />
      <Button size="sm" disabled={busy} onClick={() => run(() => recordActual(s.id, h, g), "Recorded.")}>Record real print</Button>
      {msg && !msg.ok && <span role="alert" className="text-[0.75rem] text-red-700">{msg.text}</span>}
    </span>
  );
}

export function MachinesAdmin({ machines, slices }: { machines: MachineRow[]; slices: SliceRow[] }) {
  return (
    <div className="space-y-5">
      {machines.map((m) => <Machine key={m.id} m={m} slices={slices} />)}
      <Card className="overflow-hidden">
        <div className="border-b border-line px-4 py-3"><h2 className="text-[0.9375rem] font-semibold text-ink">Recent slices</h2><p className="text-[0.75rem] text-ink-muted">After printing a customer&rsquo;s job, record the real time and filament to check the slicer.</p></div>
        {!slices.length ? <p className="px-4 py-5 text-[0.875rem] text-ink-muted">No models sliced yet.</p> : (
          <ul className="divide-y divide-line">{slices.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-2.5 text-[0.8125rem]">
              <span className="min-w-0 flex-1 basis-56 text-ink">{machines.find((m) => m.slug === s.machine_slug)?.name ?? s.machine_slug} · {s.material.toUpperCase()} · {s.quality} · {s.infill_pct}%{s.colours > 1 ? ` · ${s.colours} colours` : ""}</span>
              {s.status === "done" ? <span className="tabular-nums text-ink">{((s.print_seconds ?? 0) / 3600).toFixed(2)} h · {Number(s.grams).toFixed(0)} g</span> : <Badge tone="red">Failed{s.error ? `: ${s.error.slice(0, 60)}` : ""}</Badge>}
              {s.status === "done" && <Actual s={s} />}
            </li>))}</ul>
        )}
      </Card>
    </div>
  );
}
