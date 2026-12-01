"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, UploadCloud } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { fitsBed, readModel, sha256, sizeOf, type Mesh } from "@/lib/signage/mesh";
import type { FormMachine } from "@/lib/signage/form";
import { ModelViewer } from "./model-viewer";

export interface ModelState { sliceId: string | null; summary: string; files: File[] }

/**
 * 3D printing: the customer's STL/3MF is read and shown in the browser, uploaded once (by its fingerprint, so the same
 * file isn't sent twice), then sliced on our slicing service for the chosen printer, material, quality and infill.
 * The price comes from the slicer's real print time and filament — not from guessing at the volume.
 */
export function ModelPanel({ slug, machines, preview, onChange }: { slug: string; machines: FormMachine[]; preview: boolean; onChange: (s: ModelState) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [mesh, setMesh] = useState<Mesh | null>(null);
  const [path, setPath] = useState<{ hash: string; ext: string } | null>(null);
  const [m, setM] = useState(machines[0]?.slug ?? "");
  const machine = machines.find((x) => x.slug === m) ?? machines[0];
  const [mat, setMat] = useState(machine?.materials[0]?.slug ?? "");
  const [quality, setQuality] = useState(machine?.qualities.find((x) => x.slug === "standard")?.slug ?? machine?.qualities[0]?.slug ?? "");
  const [infill, setInfill] = useState(20);
  const [colours, setColours] = useState(1);
  const [state, setState] = useState<{ busy: string | null; err: string | null; ok: string | null }>({ busy: null, err: null, ok: null });

  useEffect(() => { if (machine && !machine.materials.some((x) => x.slug === mat)) setMat(machine.materials[0]?.slug ?? ""); if (machine && colours > machine.colours) setColours(machine.colours); }, [m]); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = async (f: File | undefined) => {
    if (!f) return;
    if (!/\.(stl|3mf)$/i.test(f.name)) { setState({ busy: null, err: "Please upload an STL or 3MF file.", ok: null }); return; }
    if (f.size > 100 * 1024 * 1024) { setState({ busy: null, err: "That model is over 100 MB — please send a smaller file.", ok: null }); return; }
    setState({ busy: "Reading your model…", err: null, ok: null }); setMesh(null); setPath(null); setFile(f);
    try {
      const me = await readModel(f);
      setMesh(me);
      if (me.colours > 1) setColours(Math.min(me.colours, Math.max(...machines.map((x) => x.colours))));
      setState({ busy: "Uploading…", err: null, ok: null });
      const hash = await sha256(f), ext = f.name.split(".").pop()!.toLowerCase();
      const r = await fetch(`/api/public/signage/${slug}/model`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: f.name, size: f.size, hash, ext, preview }) }).then((x) => x.json());
      if (!r.ok) throw new Error(r.error);
      if (r.token) {
        const { error } = await createClient().storage.from("print-artwork").uploadToSignedUrl(r.path, r.token, f, { contentType: "application/octet-stream" });
        if (error) throw new Error("The upload didn't finish — please try again.");
      }
      setPath({ hash, ext });
      setState({ busy: null, err: null, ok: null });
    } catch (e) { setState({ busy: null, err: e instanceof Error ? e.message : "Couldn't read that model.", ok: null }); }
  };

  // slice whenever the model or the settings change
  useEffect(() => {
    if (!path || !machine) { onChange({ sliceId: null, summary: "", files: file ? [file] : [] }); return; }
    if (mesh && !fitsBed(mesh, machine.bed)) { setState({ busy: null, err: `This model is bigger than the ${machine.name}'s ${machine.bed.join(" × ")} mm build area. Try the other printer, or ask us about printing it in parts.`, ok: null }); onChange({ sliceId: null, summary: "", files: file ? [file] : [] }); return; }
    let live = true;
    setState({ busy: "Slicing your model for an accurate price…", err: null, ok: null });
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/public/signage/${slug}/slice`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...path, machine: machine.slug, material: mat, quality, infill, colours, preview }) }).then((x) => x.json());
        if (!live) return;
        const summary = `${machine.name}, ${machine.materials.find((x) => x.slug === mat)?.name ?? mat}, ${machine.qualities.find((x) => x.slug === quality)?.name ?? quality}, ${infill}% infill${colours > 1 ? `, ${colours} colours` : ""}`;
        if (!r.ok) { setState({ busy: null, err: null, ok: r.error ?? "We'll work out the price from your model and confirm it." }); onChange({ sliceId: null, summary, files: file ? [file] : [] }); return; }
        setState({ busy: null, err: null, ok: `About ${(r.print_seconds / 3600).toFixed(1)} h of printing and ${Math.round(r.grams)} g of ${machine.materials.find((x) => x.slug === mat)?.name ?? mat} per copy.` });
        onChange({ sliceId: r.sliceId, summary, files: [] });
      } catch { if (live) setState({ busy: null, err: "Couldn't reach the slicer — please try again.", ok: null }); }
    }, 400);
    return () => { live = false; clearTimeout(t); };
  }, [path, machine?.slug, mat, quality, infill, colours]); // eslint-disable-line react-hooks/exhaustive-deps

  const sel = "mt-1 h-12 w-full rounded-lg bg-[var(--paper)] px-3 text-[1rem] text-[var(--ink)] ring-1 ring-[var(--line)]";
  return (
    <div className="grid gap-6 md:grid-cols-[1.1fr_1fr]">
      <div>
        {mesh ? <ModelViewer mesh={mesh} /> : (
          <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#F6A77A] bg-[var(--paper)] px-4 text-center hover:bg-[var(--mist)]">
            <UploadCloud className="h-9 w-9 text-[var(--or)]" aria-hidden />
            <span className="mt-2 text-[0.9375rem] font-medium text-[var(--ink)]">Upload your STL or 3MF file</span>
            <span className="mt-1 text-[0.8125rem] text-[var(--muted)]">Up to 100 MB. You&rsquo;ll see it in 3D straight away.</span>
            <input type="file" accept=".stl,.3mf" className="sr-only" onChange={(e) => choose(e.target.files?.[0])} />
          </label>
        )}
        {mesh && <label className="mt-2 inline-flex cursor-pointer text-[0.875rem] font-semibold text-[var(--or-deep)] underline">Use a different file<input type="file" accept=".stl,.3mf" className="sr-only" onChange={(e) => choose(e.target.files?.[0])} /></label>}
        {mesh && <p className="mt-1 text-[0.8125rem] text-[var(--muted)]">{file?.name} · {mesh.triangles.toLocaleString()} triangles · {(mesh.volumeMm3 / 1000).toFixed(1)} cm³{mesh.colours > 1 ? ` · ${mesh.colours} colours painted` : ""}</p>}
      </div>
      <div className="space-y-4">
        <label className="block text-[0.875rem] font-semibold text-[var(--ink)]">Printer<select value={m} onChange={(e) => setM(e.target.value)} className={sel}>{machines.map((x) => <option key={x.slug} value={x.slug}>{x.name}{x.colours > 1 ? ` — up to ${x.colours} colours` : ""}</option>)}</select></label>
        <label className="block text-[0.875rem] font-semibold text-[var(--ink)]">Material<select value={mat} onChange={(e) => setMat(e.target.value)} className={sel}>{machine?.materials.map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}</select></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-[0.875rem] font-semibold text-[var(--ink)]">Quality<select value={quality} onChange={(e) => setQuality(e.target.value)} className={sel}>{machine?.qualities.map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}</select></label>
          <label className="block text-[0.875rem] font-semibold text-[var(--ink)]">Infill<select value={infill} onChange={(e) => setInfill(Number(e.target.value))} className={sel}>{[10, 15, 20, 30, 50, 100].map((x) => <option key={x} value={x}>{x}%</option>)}</select></label>
        </div>
        {machine && machine.colours > 1 && <label className="block text-[0.875rem] font-semibold text-[var(--ink)]">Colours<select value={colours} onChange={(e) => setColours(Number(e.target.value))} className={sel}>{Array.from({ length: machine.colours }, (_, i) => i + 1).map((x) => <option key={x} value={x}>{x === 1 ? "One colour" : `${x} colours`}</option>)}</select></label>}
        {mesh && machine && <p className="text-[0.8125rem] text-[var(--muted)]">{fitsBed(mesh, machine.bed) ? `Fits the ${machine.name} (${machine.bed.join(" × ")} mm).` : `Too big for the ${machine.name}.`} Model size {Object.values(sizeOf(mesh)).join(" × ")} mm.</p>}
        {state.busy && <p className="flex items-center gap-2 text-[0.875rem] text-[var(--muted)]"><Loader2 className="h-4 w-4 animate-spin" />{state.busy}</p>}
        {state.err && <p role="alert" className="flex items-start gap-2 text-[0.875rem] text-red-700"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{state.err}</p>}
        {state.ok && <p className="flex items-start gap-2 text-[0.875rem] text-emerald-700"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />{state.ok}</p>}
      </div>
    </div>
  );
}
