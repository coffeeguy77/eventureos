"use client";

import { useEffect, useRef, useState } from "react";
import { Eraser, PenLine, Type } from "lucide-react";
import { cn } from "@/lib/cn";

export interface SignatureValue { method: "draw" | "type"; image: string | null; drawn: boolean }

const SCRIPT = "'Snell Roundhand','Segoe Script','Brush Script MT','Apple Chancery',cursive";

/**
 * Sign with a finger, stylus or mouse — or switch to typing your name. The pad shows strokes in the current text colour
 * (so it reads in dark mode); the saved PNG is always dark ink on a clear background so it prints properly.
 */
export function SignaturePad({ name, onChange }: { name: string; onChange: (v: SignatureValue) => void }) {
  const [method, setMethod] = useState<"draw" | "type">("draw");
  const canvas = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<[number, number][][]>([]);
  const drawing = useRef(false);
  const [drawn, setDrawn] = useState(false);

  const paint = () => {
    const c = canvas.current; if (!c) return;
    const ctx = c.getContext("2d"); if (!ctx) return;
    const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    if (c.width !== Math.round(r.width * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, r.width, r.height);
    ctx.strokeStyle = getComputedStyle(c).color; ctx.lineWidth = 2.4; ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (const s of strokes.current) { ctx.beginPath(); s.forEach(([x, y], i) => (i ? ctx.lineTo(x * r.width, y * r.height) : ctx.moveTo(x * r.width, y * r.height))); if (s.length === 1) ctx.lineTo(s[0][0] * r.width + 0.1, s[0][1] * r.height); ctx.stroke(); }
  };
  /** Dark ink on a clear background, 900×300, for the stored copy. */
  const exportPng = () => {
    const out = document.createElement("canvas"); out.width = 900; out.height = 300;
    const ctx = out.getContext("2d"); if (!ctx) return null;
    ctx.strokeStyle = "#141414"; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (const s of strokes.current) { ctx.beginPath(); s.forEach(([x, y], i) => (i ? ctx.lineTo(x * 900, y * 300) : ctx.moveTo(x * 900, y * 300))); if (s.length === 1) ctx.lineTo(s[0][0] * 900 + 0.5, s[0][1] * 300); ctx.stroke(); }
    return out.toDataURL("image/png");
  };
  const emit = (m = method) => {
    const has = strokes.current.some((s) => s.length > 0);
    onChange(m === "draw" ? { method: "draw", image: has ? exportPng() : null, drawn: has } : { method: "type", image: null, drawn: false });
  };

  useEffect(() => { paint(); const f = () => paint(); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); });
  useEffect(() => { emit(method); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [method]);

  const pt = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))];
  };

  return (
    <div>
      <div role="tablist" aria-label="How to sign" className="mb-2 inline-grid grid-cols-2 gap-1 rounded-xl bg-zinc-100 p-1">
        {([["draw", "Draw", PenLine], ["type", "Type", Type]] as const).map(([k, label, I]) => (
          <button key={k} type="button" role="tab" aria-selected={method === k} onClick={() => setMethod(k)}
            className={cn("inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-4 text-[0.875rem] font-medium", method === k ? "bg-surface text-ink shadow-sm" : "text-ink-muted hover:text-ink")}><I className="h-4 w-4" />{label}</button>
        ))}
      </div>
      {method === "draw" ? (
        <div>
          <div className="relative rounded-xl bg-surface ring-1 ring-line-strong">
            <canvas ref={canvas} aria-label="Signature pad — draw your signature" className="block h-40 w-full touch-none text-ink sm:h-44"
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drawing.current = true; strokes.current.push([pt(e)]); setDrawn(true); paint(); }}
              onPointerMove={(e) => { if (!drawing.current) return; strokes.current[strokes.current.length - 1].push(pt(e)); paint(); }}
              onPointerUp={() => { if (drawing.current) { drawing.current = false; emit(); } }}
              onPointerCancel={() => { drawing.current = false; emit(); }} />
            <div aria-hidden className="pointer-events-none absolute inset-x-5 bottom-9 border-b border-dashed border-line-strong" />
            {!drawn && <p aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center text-[0.9375rem] text-ink-faint">Sign here with your finger or mouse</p>}
          </div>
          <button type="button" onClick={() => { strokes.current = []; setDrawn(false); paint(); emit(); }} className="mt-2 inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-ink-muted hover:text-ink"><Eraser className="h-4 w-4" />Clear</button>
        </div>
      ) : (
        <div className="grid h-40 place-items-center rounded-xl bg-surface px-4 ring-1 ring-line-strong sm:h-44">
          {name ? <p className="max-w-full truncate text-[2.25rem] text-ink" style={{ fontFamily: SCRIPT }}>{name}</p> : <p className="text-[1rem] text-ink-faint">Type your full name above — it appears here as your signature</p>}
        </div>
      )}
    </div>
  );
}

/** A stored signature (drawn image or typed name) with who, when. */
export function SignatureShow({ sig, role, tz }: { sig: { name: string; position: string | null; method: "draw" | "type"; image: string | null; at: string } | null; role: string; tz: string }) {
  return (
    <div className="min-w-0 rounded-xl p-4 ring-1 ring-line [break-inside:avoid]">
      <p className="text-[0.75rem] font-semibold text-ink-muted">{role}</p>
      {sig ? (
        <>
          <div className="mt-1 flex h-20 items-center">
            {sig.method === "draw" && sig.image
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={sig.image} alt={`Signature of ${sig.name}`} className="h-20 w-auto max-w-full object-contain dark:invert print:invert-0" />
              : <p className="truncate text-[1.875rem] text-ink" style={{ fontFamily: SCRIPT }}>{sig.name}</p>}
          </div>
          <p className="border-t border-line pt-2 text-[0.875rem] font-semibold text-ink">{sig.name}{sig.position ? <span className="font-normal text-ink-muted"> · {sig.position}</span> : null}</p>
          <p className="text-[0.75rem] text-ink-muted">Signed electronically {new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: tz }).format(new Date(sig.at))}</p>
        </>
      ) : <p className="mt-6 border-t border-dashed border-line-strong pt-2 text-[0.875rem] text-ink-muted">Not signed yet</p>}
    </div>
  );
}
