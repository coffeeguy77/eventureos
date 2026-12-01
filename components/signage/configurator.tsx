"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarClock, Check, FileCheck2, Info, Loader2, Save, ShoppingCart } from "lucide-react";
import type { ProductForm } from "@/lib/signage/form";
import type { Quote } from "@/lib/signage/engines";
import { SignageIcon } from "@/lib/signage/icons";
import { addToBasket } from "./basket-store";
import { ArtworkDrop } from "./artwork";
import { ModelPanel, type ModelState } from "./model-panel";

const money = (c: number) => `$${(c / 100).toLocaleString("en-AU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const KIND: Record<string, string> = { finish: "Finishing", cutting: "Cutting", install: "Installation", extra: "Extras" };

/**
 * A product's configurator: choices from the catalogue, the price worked out on the server as you go (from the
 * published price book), artwork checked in the browser, then into the quote basket.
 */
export function Configurator({ slug, base, catSlug, form, preview, initial }: { slug: string; base: string; catSlug: string; form: ProductForm; preview: boolean; initial: { w?: number; h?: number; q?: number } }) {
  const router = useRouter();
  const defaults = form.options.filter((o) => o.is_default).map((o) => o.slug);
  const [w, setW] = useState(initial.w ?? (form.size ? 1200 : 0));
  const [h, setH] = useState(initial.h ?? (form.size ? 600 : 0));
  const [qty, setQty] = useState(initial.q ?? 1);
  const [choices, setChoices] = useState<Record<string, string>>(() => Object.fromEntries(form.dims.filter((d) => d.values.length === 1).map((d) => [d.label, d.values[0]])));
  const [opts, setOpts] = useState<string[]>(defaults);
  const [comps, setComps] = useState<string[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [art, setArt] = useState<string | null>(null);
  const [model, setModel] = useState<ModelState>({ sliceId: null, summary: "", files: [] });
  const [notes, setNotes] = useState("");
  const [q, setQ] = useState<Quote | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const seq = useRef(0);

  const selection = useMemo(() => ({
    ...(form.size ? { width_mm: w, height_mm: h } : {}), qty, choices, options: opts, components: comps,
    ...(form.engine === "print3d" && model.sliceId ? { sliceId: model.sliceId } : {}),
  }), [form.size, form.engine, w, h, qty, choices, opts, comps, model.sliceId]);

  useEffect(() => {
    if (form.mode === "manual" || form.engine === "manual") { setQ(null); return; }
    const n = ++seq.current;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/public/signage/${slug}/quote`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ product: form.slug, selection, preview }) });
        const j = await r.json();
        if (n !== seq.current) return;
        if (!j.ok) { setErr(j.error); setQ(null); } else { setErr(null); setQ(j.quote as Quote); }
      } catch { if (n === seq.current) setErr("Couldn't reach the quote engine — check your connection."); }
      finally { if (n === seq.current) setLoading(false); }
    }, 350);
    return () => clearTimeout(t);
  }, [selection, slug, form.slug, form.mode, form.engine, preview]);

  const area = form.size && w > 0 && h > 0 ? (w * h) / 1e6 : 0;
  const pick = (kind: string, s: string) => {
    const same = form.options.filter((o) => o.kind === kind).map((o) => o.slug);
    setOpts((cur) => (kind === "finish" ? [...cur.filter((x) => !same.includes(x)), ...(s ? [s] : [])] : cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));
  };
  const summary = () => {
    const parts = [
      form.size && w && h ? `${w} × ${h} mm` : "", ...Object.values(choices), ...form.options.filter((o) => opts.includes(o.slug)).map((o) => o.name), ...comps, model.summary,
      `qty ${qty}`,
    ].filter(Boolean);
    return parts.join(", ");
  };
  const add = (goSave = false) => {
    const missing = form.dims.filter((d) => !choices[d.label] && d.values.length > 1);
    if (missing.length) { setErr(`Choose the ${missing.map((d) => d.label.toLowerCase()).join(" and ")}.`); return; }
    if (form.engine === "package" && !comps.length) { setErr("Tick what you need."); return; }
    if (form.engine === "print3d" && !model.sliceId && !model.files.length) { setErr("Upload your STL or 3MF file."); return; }
    addToBasket(slug, { product: form.slug, name: form.name, selection: { ...selection, notes }, summary: summary() }, [...files, ...model.files]);
    setAdded(true);
    router.push(`${base}/quote${goSave ? "?save=1" : ""}`);
  };

  const step = (n: number, t: string, extra?: React.ReactNode) => <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2"><h2 className="text-[1.25rem] font-extrabold tracking-tight text-[var(--ink)]">{n}. {t}</h2>{extra}</div>;
  let n = 0;
  const box = "rounded-xl bg-[var(--paper)] p-5 ring-1 ring-[var(--line)] sm:p-6";
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        {form.siblings.length > 0 && (
          <section className={box}>
            {step(++n, "Choose your material")}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {[{ slug: form.slug, name: form.name, blurb: null as string | null, icon: "", photo_url: null as string | null, me: true }, ...form.siblings.map((s) => ({ ...s, me: false }))].map((s) => (
                <Link key={s.slug} href={s.me ? "#" : `${base}/${catSlug}/${s.slug}${form.size ? `?w=${w}&h=${h}&q=${qty}` : ""}`} aria-current={s.me ? "true" : undefined} scroll={false}
                  className={`rounded-xl p-3 text-left ring-1 transition-colors ${s.me ? "bg-[var(--or-soft)] ring-2 ring-[var(--or)]" : "bg-[var(--paper)] ring-[var(--line)] hover:ring-[var(--or)]"}`}>
                  <span className="flex items-center gap-2 text-[0.9375rem] font-bold text-[var(--ink)]">{s.me && <Check className="h-4 w-4 text-[var(--or-deep)]" aria-hidden />}{s.name}</span>
                  {s.blurb && <span className="mt-1 block text-[0.8125rem] leading-snug text-[var(--muted)]">{s.blurb}</span>}
                </Link>
              ))}
            </div>
          </section>
        )}

        {form.engine === "print3d" ? (
          <section className={box}>{step(++n, "Upload your 3D model")}<ModelPanel slug={slug} machines={form.machines} preview={preview} onChange={setModel} /></section>
        ) : (
          <section className={box}>
            {step(++n, form.size ? "Enter size & quantity" : form.dims.length ? "Choose your options" : "Tell us what you need")}
            <div className="grid gap-6 md:grid-cols-[1fr_1fr]">
              <div className="space-y-4">
                {form.size && (
                  <div className="grid grid-cols-2 gap-3">
                    <label className="text-[0.875rem] font-semibold text-[var(--ink)]">Width (mm)<input type="number" min={10} max={100000} inputMode="numeric" value={w || ""} onChange={(e) => setW(Math.max(0, Math.round(Number(e.target.value))))} className="mt-1 h-12 w-full rounded-lg bg-[var(--paper)] px-3 text-[1rem] font-normal text-[var(--ink)] ring-1 ring-[var(--line)] focus:ring-2 focus:ring-[var(--or)]" /></label>
                    <label className="text-[0.875rem] font-semibold text-[var(--ink)]">Height (mm)<input type="number" min={10} max={100000} inputMode="numeric" value={h || ""} onChange={(e) => setH(Math.max(0, Math.round(Number(e.target.value))))} className="mt-1 h-12 w-full rounded-lg bg-[var(--paper)] px-3 text-[1rem] font-normal text-[var(--ink)] ring-1 ring-[var(--line)] focus:ring-2 focus:ring-[var(--or)]" /></label>
                  </div>
                )}
                {form.dims.map((d) => (
                  <fieldset key={d.label}>
                    <legend className="text-[0.875rem] font-semibold text-[var(--ink)]">{d.label}</legend>
                    {d.values.length <= 8 ? (
                      <div className="mt-1.5 flex flex-wrap gap-2">{d.values.map((v) => <button key={v} type="button" aria-pressed={choices[d.label] === v} onClick={() => setChoices({ ...choices, [d.label]: v })} className={`rounded-lg px-3 py-2 text-[0.875rem] ring-1 ${choices[d.label] === v ? "bg-[var(--or)] font-semibold text-white ring-[var(--or)]" : "bg-[var(--paper)] text-[var(--ink)] ring-[var(--line)] hover:ring-[var(--or)]"}`}>{v}</button>)}</div>
                    ) : (
                      <select value={choices[d.label] ?? ""} onChange={(e) => setChoices({ ...choices, [d.label]: e.target.value })} className="mt-1.5 h-12 w-full rounded-lg bg-[var(--paper)] px-3 text-[1rem] text-[var(--ink)] ring-1 ring-[var(--line)]"><option value="">Choose…</option>{d.values.map((v) => <option key={v}>{v}</option>)}</select>
                    )}
                  </fieldset>
                ))}
                {form.components.length > 0 && (
                  <fieldset>
                    <legend className="text-[0.875rem] font-semibold text-[var(--ink)]">What do you need?</legend>
                    <div className="mt-1.5 space-y-2">{form.components.map((c) => <label key={c} className="flex items-center gap-3 rounded-lg bg-[var(--mist)] px-3 py-2.5 text-[0.9375rem] text-[var(--ink)]"><input type="checkbox" className="h-5 w-5 accent-[#F26B21]" checked={comps.includes(c)} onChange={() => setComps(comps.includes(c) ? comps.filter((x) => x !== c) : [...comps, c])} />{c}</label>)}</div>
                  </fieldset>
                )}
                <label className="block text-[0.875rem] font-semibold text-[var(--ink)]">{form.qtyLabel === "quantity" ? "Quantity" : `How many ${form.qtyLabel}`}
                  <input type="number" min={1} max={100000} inputMode="numeric" value={qty} onChange={(e) => setQty(Math.max(1, Math.round(Number(e.target.value)) || 1))} className="mt-1 h-12 w-full rounded-lg bg-[var(--paper)] px-3 text-[1rem] font-normal text-[var(--ink)] ring-1 ring-[var(--line)] focus:ring-2 focus:ring-[var(--or)]" /></label>
                {area > 0 && <p className="inline-flex rounded-full bg-[var(--mist)] px-3 py-1 text-[0.8125rem] text-[var(--muted)]">Total area: {area.toFixed(2)} m² per unit</p>}
              </div>
              {form.size && (
                <div>
                  <p className="text-[0.875rem] font-semibold text-[var(--ink)]">Print preview</p>
                  <PrintPreview w={w} h={h} art={art} label={form.name} />
                </div>
              )}
            </div>
          </section>
        )}

        {form.options.length > 0 && (
          <section className={box}>
            {step(++n, "Finishing & options")}
            <div className="grid gap-4 sm:grid-cols-2">
              {["finish", "cutting", "install", "extra"].map((k) => {
                const list = form.options.filter((o) => o.kind === k);
                if (!list.length) return null;
                return (
                  <fieldset key={k}>
                    <legend className="text-[0.875rem] font-semibold text-[var(--ink)]">{KIND[k]}</legend>
                    {k === "finish" ? (
                      <select value={opts.find((x) => list.some((o) => o.slug === x)) ?? ""} onChange={(e) => pick("finish", e.target.value)} className="mt-1.5 h-12 w-full rounded-lg bg-[var(--paper)] px-3 text-[1rem] text-[var(--ink)] ring-1 ring-[var(--line)]">
                        {!list.some((o) => o.is_default) && <option value="">None</option>}{list.map((o) => <option key={o.slug} value={o.slug}>{o.name}</option>)}
                      </select>
                    ) : (
                      <div className="mt-1.5 space-y-2">{list.map((o) => (
                        <label key={o.slug} className="flex items-center justify-between gap-3 rounded-lg bg-[var(--mist)] px-3 py-2.5 text-[0.9375rem] text-[var(--ink)]">
                          <span>{o.name}{o.kind === "install" && <span className="block text-[0.75rem] text-[var(--muted)]">Priced after a quick site check</span>}</span>
                          <button type="button" role="switch" aria-checked={opts.includes(o.slug)} aria-label={o.name} onClick={() => pick(k, o.slug)} className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full ${opts.includes(o.slug) ? "bg-[var(--or)]" : "bg-zinc-300"}`}><span className={`inline-block h-6 w-6 rounded-full bg-white shadow transition-transform ${opts.includes(o.slug) ? "translate-x-5" : "translate-x-0.5"}`} /></button>
                        </label>
                      ))}</div>
                    )}
                  </fieldset>
                );
              })}
            </div>
          </section>
        )}

        {form.engine !== "print3d" && (
          <section className={box}>
            {step(++n, "Upload your artwork")}
            <ArtworkDrop files={files} onChange={setFiles} printMm={form.size ? { w, h } : undefined} onPreview={setArt} />
          </section>
        )}
        <section className={box}>
          {step(++n, "Anything else we should know?")}
          <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value.slice(0, 2000))} placeholder="Colours, wording, where it's going, deadlines…" className="w-full rounded-lg bg-[var(--paper)] p-3 text-[1rem] text-[var(--ink)] ring-1 ring-[var(--line)] focus:ring-2 focus:ring-[var(--or)]" />
        </section>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="overflow-hidden rounded-xl ring-1 ring-[var(--line)]">
          <div className="bg-[var(--char)] px-5 py-4 text-white"><p className="text-[1.25rem] font-extrabold tracking-tight">Your quote</p></div>
          <div className="space-y-3 bg-[var(--paper)] p-5 text-[0.9375rem] text-[var(--ink)]">
            <dl className="space-y-1.5">
              <Row k="Product" v={form.name} />
              {form.size && w > 0 && h > 0 && <Row k="Size (W × H)" v={`${w} × ${h} mm`} />}
              {Object.entries(choices).map(([k, v]) => <Row key={k} k={k} v={v} />)}
              <Row k="Quantity" v={String(qty)} />
            </dl>
            <div className="border-t border-[var(--line)] pt-3">
              {form.mode === "manual" || form.engine === "manual" ? <p className="flex items-start gap-2 text-[var(--muted)]"><Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--or)]" />We&rsquo;ll prepare a quote for this one — add it to your quote and send it with your details.</p>
                : err ? <p role="alert" className="text-[0.875rem] text-red-700">{err}</p>
                : !q ? <p className="flex items-center gap-2 text-[var(--muted)]"><Loader2 className="h-4 w-4 animate-spin" />Working out your price…</p>
                : <QuoteBody q={q} loading={loading} />}
            </div>
            <button type="button" onClick={() => add(false)} disabled={added} className="flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-[var(--or)] text-[1.0625rem] font-semibold text-white hover:bg-[var(--or-deep)] disabled:opacity-60"><ShoppingCart className="h-5 w-5" aria-hidden />Add to quote &amp; continue</button>
            <button type="button" onClick={() => add(true)} disabled={added} className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[var(--paper)] font-semibold text-[var(--ink)] ring-1 ring-[var(--ink)] hover:bg-[var(--mist)]"><Save className="h-4 w-4" aria-hidden />Save quote</button>
            {form.turnaround && <p className="flex items-center gap-2 text-[0.8125rem] text-[var(--muted)]"><CalendarClock className="h-4 w-4" aria-hidden />Typical turnaround: {form.turnaround}</p>}
            <p className="flex items-start gap-2 text-[0.75rem] text-[var(--muted)]"><FileCheck2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />Prices are ex GST until the total. We check every file before anything prints.</p>
          </div>
        </div>
      </aside>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) { return <div className="flex justify-between gap-3"><dt className="text-[var(--muted)]">{k}</dt><dd className="text-right font-medium">{v}</dd></div>; }

export function QuoteBody({ q, loading }: { q: Quote; loading?: boolean }) {
  if (q.mode === "manual") return <p className="text-[var(--muted)]">We&rsquo;ll confirm the price for this one — add it to your quote and send it.</p>;
  return (
    <div className={loading ? "opacity-60 transition-opacity" : ""}>
      <ul className="space-y-1.5">{q.lines.map((l, i) => <li key={i} className="flex justify-between gap-3"><span className="text-[var(--muted)]">{l.label}</span><span className="tabular-nums">{l.pending ? "to confirm" : money(l.cents)}</span></li>)}</ul>
      <div className="mt-3 space-y-1 border-t border-[var(--line)] pt-3">
        <div className="flex justify-between font-bold"><span>Subtotal</span><span className="tabular-nums">{money(q.ex_cents)}</span></div>
        <div className="flex justify-between text-[var(--muted)]"><span>GST</span><span className="tabular-nums">{money(q.gst_cents)}</span></div>
      </div>
      <div className="-mx-5 mt-3 bg-[var(--or-soft)] px-5 py-3">
        <div className="flex items-baseline justify-between"><span className="font-bold">{q.mode === "estimate" ? "Estimate (inc GST)" : "Total (inc GST)"}</span><span className="text-[1.75rem] font-extrabold tabular-nums text-[var(--or-deep)]">{money(q.total_cents)}</span></div>
        {q.mode === "estimate" && <p className="mt-1 text-[0.8125rem] text-[var(--muted)]">Likely between {money(Math.round(q.low_cents * (q.ex_cents ? q.total_cents / q.ex_cents : 1)))} and {money(Math.round(q.high_cents * (q.ex_cents ? q.total_cents / q.ex_cents : 1)))} inc GST — we&rsquo;ll confirm before we start.</p>}
      </div>
      {(q.pending.length > 0 || q.notes.length > 0) && <ul className="mt-3 space-y-1 text-[0.8125rem] text-[var(--muted)]">{[...q.notes, ...q.pending].map((x, i) => <li key={i} className="flex items-start gap-1.5"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--or)]" />{x}</li>)}</ul>}
    </div>
  );
}

/** The print to scale (fitted to the box), with the customer's image on it when they've added one. */
function PrintPreview({ w, h, art, label }: { w: number; h: number; art: string | null; label: string }) {
  if (!(w > 0 && h > 0)) return <div className="mt-2 flex aspect-[4/3] items-center justify-center rounded-lg bg-[var(--mist)] text-[0.875rem] text-[var(--muted)]">Enter a size to see it</div>;
  const r = w / h, boxW = 100, boxH = 70;
  const fw = r >= boxW / boxH ? boxW : boxH * r, fh = r >= boxW / boxH ? boxW / r : boxH;
  return (
    <div className="mt-2 rounded-lg bg-[var(--mist)] p-4">
      <svg viewBox="0 0 130 92" className="w-full" role="img" aria-label={`Preview, ${w} by ${h} millimetres`}>
        <defs><clipPath id="sgclip"><rect x={(110 - fw) / 2} y={(80 - fh) / 2} width={fw} height={fh} rx="1.5" /></clipPath></defs>
        <rect x={(110 - fw) / 2} y={(80 - fh) / 2} width={fw} height={fh} rx="1.5" fill="#1C1D20" />
        {art ? <image href={art} x={(110 - fw) / 2} y={(80 - fh) / 2} width={fw} height={fh} preserveAspectRatio="xMidYMid slice" clipPath="url(#sgclip)" />
          : <><path d={`M${(110 - fw) / 2} ${(80 + fh) / 2} L${(110 + fw) / 2} ${(80 - fh) / 2} V${(80 + fh) / 2} Z`} fill="#F26B21" opacity=".9" clipPath="url(#sgclip)" />
            <text x="55" y="40" textAnchor="middle" fontSize="5.5" fontWeight="800" fill="#fff">{label.toUpperCase().slice(0, 26)}</text></>}
        <line x1={(110 - fw) / 2} x2={(110 + fw) / 2} y1="86" y2="86" stroke="#585B63" strokeWidth=".4" />
        <text x="55" y="91" textAnchor="middle" fontSize="4" fill="#585B63">{w} mm</text>
        <line x1="116" x2="116" y1={(80 - fh) / 2} y2={(80 + fh) / 2} stroke="#585B63" strokeWidth=".4" />
        <text x="118" y="42" fontSize="4" fill="#585B63">{h} mm</text>
      </svg>
    </div>
  );
}

export { SignageIcon };
