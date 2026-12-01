"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Paperclip, Save, Send, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { basketTotals, type Quote } from "@/lib/signage/engines";
import { clearBasket, filesFor, readBasket, removeFromBasket, setFiles, subscribe, type BasketLine } from "./basket-store";
import { QuoteBody } from "./configurator";
import { ArtworkDrop } from "./artwork";

const money = (c: number) => `$${(c / 100).toLocaleString("en-AU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const input = "mt-1 h-12 w-full rounded-lg bg-[var(--paper)] px-3 text-[1rem] font-normal text-[var(--ink)] ring-1 ring-[var(--line)] focus:ring-2 focus:ring-[var(--or)]";

/** The quote basket: every line priced again on the server, artwork per line, then save or send to the team. */
export function Basket({ slug, base, preview, saveFirst }: { slug: string; base: string; preview: boolean; saveFirst: boolean }) {
  const raw = useSyncExternalStore(subscribe, () => JSON.stringify(readBasket(slug)), () => "[]");
  const lines = JSON.parse(raw) as BasketLine[];
  const [, force] = useState(0);
  useEffect(() => subscribe(() => force((x) => x + 1)), []);
  const [quotes, setQuotes] = useState<Record<string, Quote | { error: string }>>({});
  const [c, setC] = useState({ name: "", email: "", phone: "", company: "", neededBy: "", delivery: "Pick up", notes: "", website: "" });
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<{ number: string; saved: boolean } | null>(null);
  const t0 = useRef(Date.now());

  useEffect(() => {
    let live = true;
    (async () => {
      const out: typeof quotes = {};
      for (const l of lines) {
        try {
          const r = await fetch(`/api/public/signage/${slug}/quote`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ product: l.product, selection: l.selection, preview }) }).then((x) => x.json());
          out[l.id] = r.ok ? (r.quote as Quote) : { error: r.error as string };
        } catch { out[l.id] = { error: "Couldn't price this line." }; }
      }
      if (live) setQuotes(out);
    })();
    return () => { live = false; };
  }, [raw, slug, preview]); // eslint-disable-line react-hooks/exhaustive-deps

  const priced = lines.map((l) => quotes[l.id]).filter((q): q is Quote => !!q && !("error" in q));
  const tot = priced.length === lines.length && lines.length ? basketTotals(priced, priced[0] && priced[0].ex_cents ? Math.round((priced[0].gst_cents / priced[0].ex_cents) * 100) : 10) : null;

  const send = async (save: boolean) => {
    setErr(null);
    if (!lines.length) { setErr("Your quote is empty."); return; }
    if (c.name.trim().length < 2) { setErr("Please add your name."); return; }
    if (!/^\S+@\S+\.\S{2,}$/.test(c.email.trim())) { setErr("Please check your email address."); return; }
    setBusy(save ? "Saving your quote…" : "Sending your quote…");
    try {
      const payload = { ...c, save, t: t0.current, lines: lines.map((l) => ({ product: l.product, selection: l.selection, files: filesFor(l.id).map((f) => ({ name: f.name, size: f.size, type: f.type })) })),
        notes: [c.notes, ...lines.filter((l) => typeof l.selection.notes === "string" && l.selection.notes).map((l) => `${l.name}: ${l.selection.notes}`)].filter(Boolean).join("\n") };
      const r = await fetch(`/api/public/signage/${slug}/submit`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) }).then((x) => x.json());
      if (!r.ok) throw new Error(r.error);
      if (!save && r.jobId) {
        const sb = createClient(); const up: { name: string; path: string; size: number; type: string }[] = [];
        for (const [k, u] of (r.uploads as { line: number; name: string; path: string; token: string }[]).entries()) {
          const f = filesFor(lines[u.line]?.id ?? "").find((x) => x.name === u.name);
          if (!f) continue;
          setBusy(`Uploading artwork ${k + 1} of ${r.uploads.length}…`);
          const { error } = await sb.storage.from("print-artwork").uploadToSignedUrl(u.path, u.token, f, { contentType: f.type || "application/octet-stream" });
          if (!error) up.push({ name: f.name, path: u.path, size: f.size, type: f.type });
        }
        await fetch(`/api/public/signage/${slug}/done`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jobId: r.jobId, token: r.jobToken, files: up }) });
      }
      clearBasket(slug);
      setDone({ number: r.number as string, saved: save });
    } catch (e) { setErr(e instanceof Error ? e.message : "Couldn't send — please try again."); }
    finally { setBusy(null); }
  };

  if (done) return (
    <div className="mx-auto max-w-[640px] rounded-xl bg-[var(--paper)] p-8 text-center ring-1 ring-[var(--line)]">
      <CheckCircle2 className="mx-auto h-12 w-12 text-[var(--or)]" aria-hidden />
      <h2 className="mt-3 text-[1.75rem] font-extrabold tracking-tight text-[var(--ink)]">{done.saved ? "Quote saved" : "Thanks — your project is with our team"}</h2>
      <p className="mt-2 text-[1rem] text-[var(--muted)]">Your quote number is <span className="font-bold text-[var(--ink)]">{done.number}</span>. {done.saved ? "We've kept it with your details — mention the number when you're ready to go ahead." : "We'll check your files and confirm everything with you before we start."}</p>
      <Link href={base} className="mt-6 inline-flex h-12 items-center rounded-lg bg-[var(--or)] px-6 font-semibold text-white hover:bg-[var(--or-deep)]">Back to the showroom</Link>
    </div>
  );
  if (!lines.length) return (
    <div className="mx-auto max-w-[640px] rounded-xl bg-[var(--paper)] p-8 text-center ring-1 ring-[var(--line)]">
      <h2 className="text-[1.5rem] font-extrabold tracking-tight text-[var(--ink)]">Your quote is empty</h2>
      <p className="mt-2 text-[1rem] text-[var(--muted)]">Choose a product, customise it, and add it here. You can add as many products as you like.</p>
      <Link href={`${base}#products`} className="mt-6 inline-flex h-12 items-center rounded-lg bg-[var(--or)] px-6 font-semibold text-white hover:bg-[var(--or-deep)]">Browse products</Link>
    </div>
  );
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        {lines.map((l) => {
          const q = quotes[l.id];
          const f = filesFor(l.id);
          return (
            <article key={l.id} className="rounded-xl bg-[var(--paper)] p-5 ring-1 ring-[var(--line)]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0"><h3 className="text-[1.125rem] font-bold text-[var(--ink)]">{l.name}</h3><p className="mt-0.5 text-[0.875rem] text-[var(--muted)]">{l.summary}</p></div>
                <button type="button" onClick={() => removeFromBasket(slug, l.id)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[0.8125rem] text-[var(--muted)] hover:text-red-700"><Trash2 className="h-4 w-4" aria-hidden />Remove</button>
              </div>
              <div className="mt-3 rounded-lg bg-[var(--mist)] p-4 text-[0.9375rem] text-[var(--ink)]">
                {!q ? <p className="flex items-center gap-2 text-[var(--muted)]"><Loader2 className="h-4 w-4 animate-spin" />Pricing…</p> : "error" in q ? <p className="text-red-700">{q.error}</p> : <QuoteBody q={q} />}
              </div>
              <details className="mt-3">
                <summary className="inline-flex cursor-pointer items-center gap-1.5 text-[0.875rem] font-semibold text-[var(--or-deep)]"><Paperclip className="h-4 w-4" aria-hidden />{f.length ? `${f.length} file${f.length === 1 ? "" : "s"} attached` : "Attach artwork"}</summary>
                <div className="mt-2"><ArtworkDrop files={f} onChange={(x) => setFiles(l.id, x)} printMm={typeof l.selection.width_mm === "number" ? { w: l.selection.width_mm as number, h: l.selection.height_mm as number } : undefined} /></div>
              </details>
            </article>
          );
        })}
        <Link href={`${base}#products`} className="inline-flex text-[0.9375rem] font-semibold text-[var(--or-deep)] underline">Add another product</Link>
      </div>
      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <div className="overflow-hidden rounded-xl ring-1 ring-[var(--line)]">
          <div className="bg-[var(--char)] px-5 py-4 text-white"><p className="text-[1.25rem] font-extrabold tracking-tight">Quote total</p></div>
          <div className="space-y-1.5 bg-[var(--paper)] p-5 text-[0.9375rem] text-[var(--ink)]">
            {!tot ? <p className="text-[var(--muted)]">Working it out…</p> : (
              <>
                <div className="flex justify-between"><span className="text-[var(--muted)]">Subtotal</span><span className="tabular-nums">{money(tot.ex_cents)}</span></div>
                <div className="flex justify-between"><span className="text-[var(--muted)]">GST</span><span className="tabular-nums">{money(tot.gst_cents)}</span></div>
                <div className="flex items-baseline justify-between border-t border-[var(--line)] pt-2"><span className="font-bold">{tot.mode === "instant" ? "Total (inc GST)" : "So far (inc GST)"}</span><span className="text-[1.625rem] font-extrabold tabular-nums text-[var(--or-deep)]">{money(tot.total_cents)}</span></div>
                {tot.mode !== "instant" && <p className="text-[0.8125rem] text-[var(--muted)]">Some items are estimates or quoted by our team — we&rsquo;ll confirm the final price before anything starts.</p>}
              </>
            )}
          </div>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(false); }} className="space-y-3 rounded-xl bg-[var(--paper)] p-5 ring-1 ring-[var(--line)]">
          <h2 className="text-[1.125rem] font-extrabold tracking-tight text-[var(--ink)]">Your details</h2>
          <label className="block text-[0.875rem] font-semibold text-[var(--ink)]">Name<input className={input} autoComplete="name" value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} /></label>
          <label className="block text-[0.875rem] font-semibold text-[var(--ink)]">Email<input className={input} type="email" autoComplete="email" value={c.email} onChange={(e) => setC({ ...c, email: e.target.value })} /></label>
          <label className="block text-[0.875rem] font-semibold text-[var(--ink)]">Phone<input className={input} type="tel" autoComplete="tel" value={c.phone} onChange={(e) => setC({ ...c, phone: e.target.value })} /></label>
          <label className="block text-[0.875rem] font-semibold text-[var(--ink)]">Business (optional)<input className={input} autoComplete="organization" value={c.company} onChange={(e) => setC({ ...c, company: e.target.value })} /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-[0.875rem] font-semibold text-[var(--ink)]">Needed by<input className={input} type="date" value={c.neededBy} onChange={(e) => setC({ ...c, neededBy: e.target.value })} /></label>
            <label className="block text-[0.875rem] font-semibold text-[var(--ink)]">Delivery<select className={input} value={c.delivery} onChange={(e) => setC({ ...c, delivery: e.target.value })}><option>Pick up</option><option>Deliver</option><option>Install on site</option></select></label>
          </div>
          <label className="block text-[0.875rem] font-semibold text-[var(--ink)]">Anything else<textarea rows={3} className="mt-1 w-full rounded-lg bg-[var(--paper)] p-3 text-[1rem] font-normal text-[var(--ink)] ring-1 ring-[var(--line)]" value={c.notes} onChange={(e) => setC({ ...c, notes: e.target.value })} /></label>
          <input tabIndex={-1} aria-hidden autoComplete="off" className="hidden" value={c.website} onChange={(e) => setC({ ...c, website: e.target.value })} />
          {err && <p role="alert" className="text-[0.875rem] text-red-700">{err}</p>}
          {busy && <p className="flex items-center gap-2 text-[0.875rem] text-[var(--muted)]"><Loader2 className="h-4 w-4 animate-spin" />{busy}</p>}
          <button type="submit" disabled={!!busy || preview} className={`flex h-14 w-full items-center justify-center gap-2 rounded-lg text-[1.0625rem] font-semibold disabled:opacity-60 ${saveFirst ? "bg-[var(--paper)] text-[var(--ink)] ring-1 ring-[var(--ink)]" : "bg-[var(--or)] text-white hover:bg-[var(--or-deep)]"}`}><Send className="h-5 w-5" aria-hidden />Send my project</button>
          <button type="button" disabled={!!busy || preview} onClick={() => send(true)} className={`flex h-12 w-full items-center justify-center gap-2 rounded-lg font-semibold disabled:opacity-60 ${saveFirst ? "bg-[var(--or)] text-white hover:bg-[var(--or-deep)]" : "bg-[var(--paper)] text-[var(--ink)] ring-1 ring-[var(--ink)]"}`}><Save className="h-4 w-4" aria-hidden />Save quote for later</button>
          {preview && <p className="text-[0.8125rem] text-[var(--muted)]">Sending is off in preview — switch the showroom on first.</p>}
        </form>
      </aside>
    </div>
  );
}
