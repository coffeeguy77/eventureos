"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Gift, Minus, Plus } from "lucide-react";
import { encodePlan, planHoliday, weekdayOf, type HistoryLine, type PublicHoliday } from "@/lib/wholesale/holiday";

type Product = { id: string; name: string; min_qty: number; weight_kg: number | null; sold_out: boolean; price: number };
const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DOW_NUM = [1, 2, 3, 4, 5, 6, 0];
const BUFFERS = [0, 10, 20, 30];
const money = (n: number, cur: string) => new Intl.NumberFormat("en-AU", { style: "currency", currency: cur || "AUD" }).format(n);
const short = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

/**
 * The customer's Christmas planner: which days they trade over the break (normal open days, public holidays and any
 * dates they tap on the calendar), a buffer, and the order it adds up to from their last 3 months — split into
 * coffee that's ready to use straight away and coffee roasted fresh to rest in storage.
 */
export function HolidayPlanner(p: {
  token: string; currency: string; brandName: string;
  closure: { from: string; to: string; readyDays: number; roastWindow: string; message: string };
  cover: { delivery: string; until: string; resume: string }; coverLabels: { delivery: string; resume: string };
  holidays: PublicHoliday[]; history: HistoryLine[]; historyFrom: string; historyTo: string; historyDays: number; products: Product[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const [buffer, setBuffer] = useState<number>(10);
  const [custom, setCustom] = useState<string>("");
  const [edits, setEdits] = useState<Record<string, number>>({});
  const [going, setGoing] = useState(false);
  const holidaySet = useMemo(() => new Set(p.holidays.map((h) => h.date)), [p.holidays]);
  const bufferPct = custom !== "" ? Math.max(0, Math.min(200, Number(custom) || 0)) : buffer;

  const plan = useMemo(() => planHoliday({
    history: p.history, products: p.products, historyFrom: p.historyFrom, historyTo: p.historyTo,
    gapFrom: p.cover.delivery, gapTo: p.cover.until, openWeekdays: open, closed, bufferPct, readyDays: p.closure.readyDays,
  }), [p.history, p.products, p.historyFrom, p.historyTo, p.cover, open, closed, bufferPct, p.closure.readyDays]);

  const toggleDay = (d: string) => setClosed((s) => { const n = new Set(s); if (n.has(d)) n.delete(d); else n.add(d); return n; });
  const toggleOpen = (w: number) => setOpen((o) => (o.includes(w) ? o.filter((x) => x !== w) : [...o, w]));
  const allHolidays = p.holidays.length > 0 && p.holidays.every((h) => closed.has(h.date));
  const setAllHolidays = (on: boolean) => setClosed((s) => { const n = new Set(s); for (const h of p.holidays) { if (on) n.add(h.date); else n.delete(h.date); } return n; });

  const lines = plan.lines.map((l) => {
    const q = edits[l.product_id] ?? l.quantity;
    const ready = l.quantity ? Math.min(q, Math.round((q * l.readyNow) / l.quantity)) : q;
    const prod = p.products.find((x) => x.id === l.product_id)!;
    return { ...l, q, ready, fresh: q - ready, price: prod.price, perWeek: l.perDay * open.length };
  });
  const total = lines.reduce((t, l) => t + l.q * l.price, 0);
  const anything = lines.some((l) => l.q > 0);

  const addToOrder = () => {
    const enc: Record<string, [number, number]> = {};
    for (const l of lines) if (l.q > 0) enc[l.product_id] = [l.ready, l.fresh];
    setGoing(true);
    router.push(`/order/${p.token}?holiday=${encodePlan(enc)}`);
  };

  // Calendar months covering the period
  const months = useMemo(() => {
    const out: { y: number; m: number }[] = [];
    let d = new Date(`${p.cover.delivery.slice(0, 7)}-01T00:00:00Z`);
    const end = p.cover.until.slice(0, 7);
    while (d.toISOString().slice(0, 7) <= end && out.length < 4) { out.push({ y: d.getUTCFullYear(), m: d.getUTCMonth() }); d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)); }
    return out;
  }, [p.cover]);

  const card = "rounded-3xl bg-surface p-5 ring-1 ring-line sm:p-6";
  const chip = (on: boolean) => `min-h-11 rounded-xl px-4 text-[0.9375rem] font-semibold ring-1 ring-inset transition ${on ? "bg-[var(--pb)] text-white ring-[var(--pb)]" : "bg-canvas text-ink ring-line hover:ring-[var(--pb)]"}`;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start">
      <div className="grid gap-5">
        <section className={card}>
          <div className="flex items-start gap-3">
            <Gift className="mt-0.5 h-6 w-6 shrink-0 text-[var(--pb)]" />
            <div className="min-w-0">
              <h2 className="text-[1.25rem] font-bold text-ink">We&apos;re closed {short(p.closure.from)} – {short(p.closure.to)}</h2>
              <p className="mt-1 text-[0.9375rem] leading-relaxed text-ink-muted">Our last delivery is <span className="font-semibold text-ink">{p.coverLabels.delivery}</span> and we&apos;re back <span className="font-semibold text-ink">{p.coverLabels.resume}</span>. This works out one bigger order to see you through, from what you&apos;ve ordered over the last 3 months.</p>
              {p.closure.message && <p className="mt-2 whitespace-pre-line text-[0.9375rem] leading-relaxed text-ink">{p.closure.message}</p>}
              <p className="mt-2 text-[0.875rem] leading-relaxed text-ink-muted">We roast it to your order and label every box. <span className="font-medium text-ink">Ready to use</span> coffee is for the first {p.closure.readyDays} days. <span className="font-medium text-ink">Fresh roast</span> coffee is roasted{p.closure.roastWindow ? ` ${p.closure.roastWindow}` : " just before delivery"} — keep it sealed and it&apos;ll be at its best when you get to it.</p>
            </div>
          </div>
        </section>

        <section className={card}>
          <h2 className="text-[1.125rem] font-bold text-ink">1. Which days are you normally open?</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {DOW.map((d, i) => <button key={d} type="button" aria-pressed={open.includes(DOW_NUM[i])} onClick={() => toggleOpen(DOW_NUM[i])} className={chip(open.includes(DOW_NUM[i]))}>{d}</button>)}
          </div>
          {open.length === 0 && <p className="mt-2 text-[0.875rem] text-rose-700 dark:text-rose-300">Choose at least one day.</p>}
        </section>

        <section className={card}>
          <h2 className="flex items-center gap-2 text-[1.125rem] font-bold text-ink"><CalendarDays className="h-5 w-5" />2. Tap the days you&apos;ll be closed</h2>
          {p.holidays.length > 0 && (
            <div className="mt-3 rounded-2xl bg-canvas p-3 ring-1 ring-line">
              <label className="flex min-h-11 items-center gap-3 text-[0.9375rem] font-semibold text-ink"><input type="checkbox" className="h-5 w-5 accent-[var(--pb)]" checked={allHolidays} onChange={(e) => setAllHolidays(e.target.checked)} />Closed on all Canberra public holidays</label>
              <div className="mt-1 grid gap-1 sm:grid-cols-2">
                {p.holidays.map((h) => (
                  <label key={h.date} className="flex min-h-10 items-center gap-3 text-[0.875rem] text-ink"><input type="checkbox" className="h-4 w-4 accent-[var(--pb)]" checked={closed.has(h.date)} onChange={() => toggleDay(h.date)} />{short(h.date)} — {h.name}</label>
                ))}
              </div>
            </div>
          )}
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            {months.map(({ y, m }) => {
              const first = new Date(Date.UTC(y, m, 1));
              const lead = (first.getUTCDay() + 6) % 7;
              const daysIn = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
              const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysIn }, (_, i) => new Date(Date.UTC(y, m, i + 1)).toISOString().slice(0, 10))];
              return (
                <div key={`${y}-${m}`}>
                  <p className="mb-2 text-[0.9375rem] font-semibold text-ink">{first.toLocaleDateString("en-AU", { month: "long", year: "numeric", timeZone: "UTC" })}</p>
                  <div className="grid grid-cols-7 gap-1 text-center">
                    {DOW.map((d) => <span key={d} className="pb-1 text-[0.6875rem] font-semibold text-ink-faint">{d.slice(0, 2)}</span>)}
                    {cells.map((d, i) => {
                      if (!d) return <span key={`e${i}`} />;
                      const inPeriod = d >= p.cover.delivery && d <= p.cover.until;
                      const normallyShut = !open.includes(weekdayOf(d));
                      const shut = closed.has(d);
                      const hol = holidaySet.has(d);
                      const isDelivery = d === p.cover.delivery || d === p.cover.resume;
                      const label = `${short(d)}${hol ? ` (${p.holidays.find((h) => h.date === d)?.name})` : ""}${!inPeriod ? "" : shut ? " — closed" : normallyShut ? " — not a normal open day" : " — open"}`;
                      return (
                        <button key={d} type="button" disabled={!inPeriod} onClick={() => toggleDay(d)} aria-pressed={shut} aria-label={label} title={label}
                          className={[
                            "relative grid aspect-square min-h-10 place-items-center rounded-lg text-[0.875rem] tabular-nums",
                            !inPeriod ? "text-ink-faint opacity-40" : shut ? "bg-rose-600 font-semibold text-white" : normallyShut ? "bg-canvas text-ink-faint line-through ring-1 ring-inset ring-line" : "bg-[color-mix(in_srgb,var(--pb)_14%,transparent)] font-medium text-ink hover:ring-2 hover:ring-[var(--pb)]",
                            hol && inPeriod && !shut ? "ring-2 ring-inset ring-amber-500" : "",
                            isDelivery ? "outline outline-2 outline-offset-1 outline-[var(--pb)]" : "",
                          ].join(" ")}>
                          {Number(d.slice(8))}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
          <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[0.8125rem] text-ink-muted">
            <li className="flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded bg-[color-mix(in_srgb,var(--pb)_14%,transparent)] ring-1 ring-line" />Open</li>
            <li className="flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded bg-rose-600" />Closed (tap to change)</li>
            <li className="flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded ring-2 ring-inset ring-amber-500" />Public holiday</li>
            <li className="flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded outline outline-2 outline-[var(--pb)]" />Our delivery days</li>
          </ul>
        </section>

        <section className={card}>
          <h2 className="text-[1.125rem] font-bold text-ink">3. Add a buffer</h2>
          <p className="mt-1 text-[0.875rem] text-ink-muted">A little extra in case it&apos;s busier than usual.</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {BUFFERS.map((b) => <button key={b} type="button" aria-pressed={custom === "" && buffer === b} onClick={() => { setBuffer(b); setCustom(""); }} className={chip(custom === "" && buffer === b)}>{b === 0 ? "None" : `${b}%`}</button>)}
            <label className="flex items-center gap-2 text-[0.9375rem] text-ink">Custom
              <input inputMode="numeric" value={custom} onChange={(e) => setCustom(e.target.value.replace(/[^0-9]/g, "").slice(0, 3))} placeholder="%" className="h-11 w-20 rounded-xl bg-canvas px-3 text-ink ring-1 ring-inset ring-line focus:outline-none focus:ring-2 focus:ring-[var(--pb)]" />
            </label>
          </div>
        </section>
      </div>

      <aside className={`${card} lg:sticky lg:top-6`}>
        <h2 className="text-[1.25rem] font-bold text-ink">Your Christmas order</h2>
        <p className="mt-1 text-[0.875rem] text-ink-muted">{plan.gapDays} open day{plan.gapDays === 1 ? "" : "s"} between {short(p.cover.delivery)} and {short(p.cover.until)}{bufferPct ? `, plus ${bufferPct}%` : ""}. Based on {p.historyDays} days of your orders.</p>
        {lines.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-canvas p-4 text-[0.9375rem] text-ink ring-1 ring-line">We don&apos;t have enough of your recent orders to work it out. <a href={`/order/${p.token}`} className="font-semibold text-[var(--pb)] underline">Choose your order yourself</a>, or reply to our email and we&apos;ll help.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {lines.map((l) => (
              <li key={l.product_id} className="py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[0.9375rem] font-semibold leading-snug text-ink">{l.name}</p>
                    <p className="text-[0.8125rem] text-ink-muted">You use about {l.perWeek < 10 ? l.perWeek.toFixed(1) : Math.round(l.perWeek)} a week</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button type="button" aria-label={`One less ${l.name}`} onClick={() => setEdits((e) => ({ ...e, [l.product_id]: Math.max(0, l.q - 1) }))} className="grid h-10 w-10 place-items-center rounded-xl bg-canvas text-ink ring-1 ring-line"><Minus className="h-4 w-4" /></button>
                    <span className="w-10 text-center text-[1.125rem] font-bold tabular-nums text-ink">{l.q}</span>
                    <button type="button" aria-label={`One more ${l.name}`} onClick={() => setEdits((e) => ({ ...e, [l.product_id]: Math.min(1000, l.q + 1) }))} className="grid h-10 w-10 place-items-center rounded-xl bg-canvas text-ink ring-1 ring-line"><Plus className="h-4 w-4" /></button>
                  </div>
                </div>
                {l.q > 0 && <p className="mt-1 text-[0.8125rem] text-ink-muted"><span className="font-medium text-ink">{l.ready}</span> ready to use · <span className="font-medium text-ink">{l.fresh}</span> fresh roast</p>}
              </li>
            ))}
          </ul>
        )}
        {lines.length > 0 && <p className="mt-3 flex items-baseline justify-between text-[0.9375rem] text-ink"><span>About</span><span className="text-[1.25rem] font-bold tabular-nums">{money(total, p.currency)}</span></p>}
        {lines.length > 0 && <p className="text-right text-[0.75rem] text-ink-faint">before GST and delivery</p>}
        {Object.keys(edits).length > 0 && <button type="button" onClick={() => setEdits({})} className="mt-2 text-[0.8125rem] font-medium text-ink-muted underline">Go back to the suggested amounts</button>}
        <button type="button" disabled={!anything || going || open.length === 0} onClick={addToOrder} className="mt-4 h-12 w-full rounded-xl bg-[var(--pb)] text-[1rem] font-semibold text-white hover:brightness-95 disabled:opacity-50">{going ? "Opening your order…" : "Add to my order"}</button>
        <p className="mt-2 text-[0.8125rem] text-ink-muted">You can check and change everything before you place it. Delivery {short(p.cover.delivery)}.</p>
      </aside>
    </div>
  );
}
