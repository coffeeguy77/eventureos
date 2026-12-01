"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, FileText, UploadCloud, X } from "lucide-react";

/** Artwork the customer adds: checked in the browser (type, size, image resolution at the print size), with previews. */
export const ARTWORK_TYPES = /\.(pdf|ai|eps|svg|png|jpe?g|tiff?|psd|zip|cdr|indd|webp|gif)$/i;
const MAX = 200 * 1024 * 1024;

export interface ArtCheck { ok: boolean; level: "good" | "warn" | "bad"; text: string; preview: string | null }

/** Effective resolution of an image printed at the chosen size (pixels per inch). */
export const ppiAt = (px: number, mm: number) => (mm > 0 ? Math.round(px / (mm / 25.4)) : 0);

export async function checkArtwork(f: File, printMm?: { w?: number; h?: number }): Promise<ArtCheck> {
  if (!ARTWORK_TYPES.test(f.name)) return { ok: false, level: "bad", text: "Please send PDF, AI, EPS, SVG, PNG, JPG, TIFF, PSD or ZIP.", preview: null };
  if (f.size > MAX) return { ok: false, level: "bad", text: "Over 200 MB — please send a smaller file or a link.", preview: null };
  if (/^image\/(png|jpeg|webp|gif)$/.test(f.type)) {
    const url = URL.createObjectURL(f);
    try {
      const bmp = await createImageBitmap(f);
      const w = printMm?.w ?? 0, h = printMm?.h ?? 0;
      if (w > 0 && h > 0) {
        const ppi = Math.min(ppiAt(bmp.width, w), ppiAt(bmp.height, h));
        const ratioArt = bmp.width / bmp.height, ratioPrint = w / h;
        const shape = Math.abs(ratioArt - ratioPrint) / ratioPrint > 0.08 ? " Its shape doesn't match the size you chose — we'll check the fit with you." : "";
        if (ppi < 72) return { ok: true, level: "warn", text: `${bmp.width} × ${bmp.height} px — about ${ppi} ppi at this size, which may print soft. Vector artwork (PDF, AI, EPS, SVG) or a bigger image is best.${shape}`, preview: url };
        return { ok: true, level: shape ? "warn" : "good", text: `${bmp.width} × ${bmp.height} px — about ${ppi} ppi at this size.${shape}`, preview: url };
      }
      return { ok: true, level: "good", text: `${bmp.width} × ${bmp.height} px`, preview: url };
    } catch { return { ok: true, level: "good", text: "Image received", preview: url }; }
  }
  if (/\.pdf$/i.test(f.name)) return { ok: true, level: "good", text: "PDF received — we check every file before it prints.", preview: URL.createObjectURL(f) };
  return { ok: true, level: "good", text: "Received — we check every file before it prints.", preview: null };
}

export function ArtworkDrop({ files, onChange, printMm, onPreview }: { files: File[]; onChange: (f: File[]) => void; printMm?: { w?: number; h?: number }; onPreview?: (url: string | null) => void }) {
  const [checks, setChecks] = useState<Map<File, ArtCheck>>(new Map());
  const [over, setOver] = useState(false);
  useEffect(() => {
    let live = true;
    Promise.all(files.map(async (f) => [f, await checkArtwork(f, printMm)] as const)).then((rows) => {
      if (!live) return;
      setChecks(new Map(rows));
      onPreview?.(rows.find(([f, c]) => c.preview && /^image\//.test(f.type))?.[1].preview ?? null);
    });
    return () => { live = false; };
  }, [files, printMm?.w, printMm?.h]); // eslint-disable-line react-hooks/exhaustive-deps
  const add = (list: FileList | null) => { if (!list) return; onChange([...files, ...Array.from(list)].slice(0, 10)); };
  return (
    <div>
      <label onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-7 text-center transition-colors ${over ? "border-[var(--or)] bg-[var(--or-soft)]" : "border-[#F6A77A] bg-[var(--paper)] hover:bg-[var(--mist)]"}`}>
        <UploadCloud className="h-8 w-8 text-[var(--or)]" aria-hidden />
        <span className="mt-2 text-[0.9375rem] font-medium text-[var(--ink)]">Drag &amp; drop your file here or click to browse</span>
        <span className="mt-1 text-[0.8125rem] text-[var(--muted)]">PDF, AI, EPS, SVG, PNG, JPG, TIFF (up to 200 MB). No artwork yet? Add it later.</span>
        <input type="file" multiple className="sr-only" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      </label>
      {files.length > 0 && (
        <ul className="mt-3 space-y-2">
          {files.map((f, i) => {
            const c = checks.get(f);
            return (
              <li key={`${f.name}-${i}`} className="flex items-start gap-3 rounded-lg bg-[var(--mist)] p-2.5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded bg-[var(--paper)] ring-1 ring-[var(--line)]">{c?.preview && /^image\//.test(f.type) ? <img src={c.preview} alt="" className="h-full w-full object-cover" /> : <FileText className="h-5 w-5 text-[var(--muted)]" aria-hidden />}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.875rem] font-medium text-[var(--ink)]">{f.name} <span className="font-normal text-[var(--muted)]">· {(f.size / 1048576).toFixed(1)} MB</span></p>
                  {c && <p className={`mt-0.5 flex items-start gap-1 text-[0.8125rem] ${c.level === "good" ? "text-emerald-700" : c.level === "warn" ? "text-amber-800" : "text-red-700"}`}>{c.level === "good" ? <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />}{c.text}</p>}
                </div>
                <button type="button" aria-label={`Remove ${f.name}`} onClick={() => onChange(files.filter((_, k) => k !== i))} className="rounded p-1 text-[var(--muted)] hover:text-[var(--ink)]"><X className="h-4 w-4" /></button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
