"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CalendarDays, Clock, Coffee, Heart, Loader2, MapPin, Minus, Plus, RotateCcw, Search, ShoppingBag, Truck, X } from "lucide-react";
import { placeWholesaleOrder, setFavourite } from "./actions";

export interface FormItem { id: string; name: string; description: string | null; category: string | null; price: number; tax_rate: number; min_qty: number; image_url?: string | null; weight_kg?: number | null; sold_out?: boolean }

const fmt = (n: number, cur: string) => n.toLocaleString("en-AU", { style: "currency", currency: cur });
const size = (kg?: number | null) => (kg == null || kg <= 0 ? null : kg >= 1 ? `${Number(kg.toFixed(2))} kg` : `${Math.round(kg * 1000)} g`);

/** Brand button / chip colours come from the business's brand colour (--pb, set by the portal layout). */
const PB = "bg-[var(--pb)] text-white hover:brightness-95";

function Stepper({ name, q, min, disabled, onSet }: { name: string; q: number; min: number; disabled?: boolean; onSet: (n: number) => void }) {
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <button type="button" disabled={disabled || q === 0} onClick={() => onSet(q - 1 < min ? 0 : q - 1)} aria-label={`One less ${name}`}
        className="grid h-9 w-9 place-items-center rounded-full text-ink ring-1 ring-line-strong hover:bg-zinc-50 disabled:opacity-40"><Minus className="h-4 w-4" /></button>
      <input value={q} inputMode="numeric" disabled={disabled} onChange={(e) => onSet(Number(e.target.value.replace(/\D/g, "")))} aria-label={`${name} quantity`}
        className="h-9 w-12 rounded-lg border border-line-strong bg-surface text-center text-[1rem] tabular-nums text-ink disabled:opacity-40" />
      <button type="button" disabled={disabled} onClick={() => onSet(q === 0 ? min : q + 1)} aria-label={`Add ${name}`}
        className={`grid h-9 w-9 place-items-center rounded-full disabled:opacity-40 ${PB}`}><Plus className="h-4 w-4" /></button>
    </div>
  );
}

/** Coffee shows a photo (or a coffee placeholder); other products only when a photo has been added. */
const isCoffee = (i: FormItem) => /coffee|espresso|blend|bean|decaf|single origin/i.test(`${i.category ?? ""} ${i.name}`) && !/tea|chai|cup|lid|syrup|clean/i.test(i.category ?? "");
export const hasThumb = (i: FormItem) => !!i.image_url || isCoffee(i);
function Thumb({ i, big }: { i: FormItem; big?: boolean }) {
  if (!hasThumb(i)) return null;
  // eslint-disable-next-line @next/next/no-img-element
  if (i.image_url) return <img src={i.image_url} alt="" className={big ? "aspect-[4/3] w-full object-cover" : "h-11 w-11 shrink-0 rounded-lg object-cover"} />;
  return <span aria-hidden className={big ? "grid aspect-[4/3] w-full place-items-center bg-[color-mix(in_srgb,var(--pb)_12%,transparent)] text-[var(--pb)]" : "grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-[color-mix(in_srgb,var(--pb)_12%,transparent)] text-[var(--pb)]"}><Coffee className={big ? "h-10 w-10" : "h-5 w-5"} /></span>;
}

/** Quantities, running total and Place order. Prices are before GST; GST is added on the products that have it. */
const FAV = "Favourites";

export function OrderForm({ token, items, currency, last, favourites: favIds, payNote, freight, freeOver, minOrder, fulfilment = "delivery", address, deliveryDates, venues = [], prefill = {}, blocked: noPay = false, pickupHours = "", pickupPlace = "", poNumber = "", requiresPo = false, onBehalf = null, askOrderer = false, ordererName = "", holidayPlan = null, holidayNote = null, startDate = null }: {
  token: string; items: FormItem[]; currency: string; last: Record<string, number>; /** the Favourites tab, in order */ favourites: string[]; payNote: string; freight: number; freeOver: number; minOrder: number;
  fulfilment?: "delivery" | "pickup" | "either" | "post"; address: string[];
  /** The next delivery days they can choose (first = the next run) */ deliveryDates: { iso: string; label: string }[];
  /** Their venues; each with the address it's delivered to */ venues?: { id: string; name: string; deliverTo: string; address: string[] }[];
  /** Quantities to start with ("Order these again") */ prefill?: Record<string, number>;
  /** Can't order yet (card customer with no card on file) */ blocked?: boolean;
  /** When pickups can be collected, and where */ pickupHours?: string; pickupPlace?: string;
  /** The account's current purchase order number, and whether one is needed */ poNumber?: string; requiresPo?: boolean;
  /** Someone at the business ordering for the customer */ onBehalf?: string | null;
  /** Ask who's ordering (their name and email — the tax invoice goes to them) */ askOrderer?: boolean; ordererName?: string;
  /** From the Christmas planner: the ready-to-use / fresh-roast split (encoded), a line explaining it, and the delivery day to start on */ holidayPlan?: string | null; holidayNote?: string | null; startDate?: string | null;
}) {
  const router = useRouter();
  const [qty, setQty] = useState<Record<string, number>>(prefill);
  const [when, setWhen] = useState((startDate && deliveryDates.some((d) => d.iso === startDate) ? startDate : deliveryDates[0]?.iso) ?? "");
  const [venueId, setVenueId] = useState(venues.length === 1 ? venues[0].id : "");
  const venue = venues.find((v) => v.id === venueId) ?? null;
  const shipTo = venue ? venue.address : address;
  const whenLabel = deliveryDates.find((d) => d.iso === when)?.label ?? "";
  const [note, setNote] = useState("");
  const [po, setPo] = useState(poNumber);
  const [byName, setByName] = useState(ordererName);
  const [byEmail, setByEmail] = useState("");
  const [find, setFind] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [mode, setMode] = useState<"delivery" | "pickup">(fulfilment === "pickup" ? "pickup" : "delivery");
  const pickup = mode === "pickup";
  const feeRate = pickup ? 0 : freight;
  const minimum = pickup ? 0 : minOrder;
  // Favourites is the home tab; then the product categories
  const [favs, setFavs] = useState<string[]>(favIds.filter((id) => items.some((i) => i.id === id)));
  const cats = useMemo(() => [FAV, ...new Set(items.map((i) => i.category || "Other"))], [items]);
  const [cat, setCat] = useState<string>(favs.length ? FAV : items.some((i) => i.category === "Coffee") ? "Coffee" : cats[1] ?? FAV);
  const toggleFav = (id: string) => {
    const on = !favs.includes(id);
    setFavs((f) => (on ? [...f, id] : f.filter((x) => x !== id)));
    void setFavourite(token, id, on).then((r) => { if (!r.ok) setFavs((f) => (on ? f.filter((x) => x !== id) : [...f, id])); });
  };
  const chosen = items.filter((i) => (qty[i.id] ?? 0) > 0);
  const goods = chosen.reduce((t, i) => t + i.price * qty[i.id], 0);
  const fr = feeRate > 0 && !(freeOver > 0 && goods >= freeOver) && goods > 0 ? feeRate : 0;
  const gst = chosen.reduce((t, i) => t + (i.price * qty[i.id] * i.tax_rate) / 100, 0) + fr * 0.1;
  const total = goods + fr + gst;
  const count = chosen.reduce((t, i) => t + qty[i.id], 0);
  const setQ = (id: string, n: number) => setQty((x) => ({ ...x, [id]: Math.max(0, Math.min(1000, Math.round(n) || 0)) }));
  const hasLast = Object.keys(last).length > 0;
  const q = find.trim().toLowerCase();
  const listed = q ? items.filter((i) => `${i.name} ${i.description ?? ""} ${i.category ?? ""}`.toLowerCase().includes(q))
    : cat === FAV ? favs.map((id) => items.find((i) => i.id === id)).filter((i): i is FormItem => !!i)
    : items.filter((i) => (i.category || "Other") === cat);
  // Photos only on the Coffee tab and in Favourites (when a photo has been added) — keeps other tabs short
  const showThumb = (i: FormItem) => !q && ((cat === FAV && !!i.image_url) || (cat !== FAV && /coffee/i.test(cat) && hasThumb(i)));
  const blocked = noPay || !chosen.length || pending || (minimum > 0 && goods < minimum);
  const submit = () => start(async () => {
    setErr(null);
    if (requiresPo && !po.trim()) { setErr("Enter your purchase order number."); return; }
    const fullNote = note.trim();
    if (venues.length > 1 && !venueId) { setErr("Choose which venue this order is for."); return; }
    const r = await placeWholesaleOrder(token, chosen.map((i) => ({ product_id: i.id, quantity: qty[i.id] })), fullNote, mode, { deliveryDate: when, venueId: venueId || null, poNumber: po.trim() || null, orderedBy: askOrderer ? { name: byName.trim() || null, email: byEmail.trim() || null } : null, holidayPlan: holidayPlan && when === startDate ? holidayPlan : null }).catch(() => ({ ok: false as const, error: "Couldn't reach us — check your connection and try again." }));
    if (!r.ok) { setErr(r.error); return; }
    if (r.redirect) { window.location.href = r.redirect; return; }
    router.push(`/order/${token}?ok=${encodeURIComponent(r.number)}`);
  });

  const summary = (
    <div className="rounded-3xl bg-surface p-6 shadow-[0_24px_60px_-40px_rgba(58,15,43,.45)] ring-1 ring-line">
      {holidayNote && when === startDate && <p className="mb-4 rounded-2xl bg-[color-mix(in_srgb,var(--pb)_12%,transparent)] px-4 py-3 text-[0.875rem] leading-relaxed text-ink ring-1 ring-inset ring-[color-mix(in_srgb,var(--pb)_30%,transparent)]">{holidayNote}</p>}
      <div className="flex items-baseline justify-between gap-3"><h2 className="text-[1.5rem] font-bold tracking-tight text-ink">Your order</h2><span className="flex items-baseline gap-3 text-[0.875rem] text-ink-muted">{count} item{count === 1 ? "" : "s"}{chosen.length > 1 && <button type="button" onClick={() => setQty({})} className="font-medium text-ink-muted underline-offset-2 hover:text-rose-700 hover:underline">Clear all</button>}</span></div>
      {chosen.length === 0 ? <p className="mt-4 border-t border-line pt-4 text-[0.875rem] text-ink-muted">Nothing added yet.</p> : (
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {chosen.map((i) => (
            <li key={i.id} className="flex items-center gap-3 py-3">
              <Thumb i={i} />
              <div className="min-w-0 flex-1"><p className="line-clamp-2 text-[0.9375rem] font-semibold leading-snug text-ink">{qty[i.id]} × {i.name}</p>{size(i.weight_kg) && <p className="text-[0.8125rem] text-ink-muted">{size(i.weight_kg)}</p>}</div>
              <span className="tabular-nums text-[0.9375rem] text-ink">{fmt(i.price * qty[i.id], currency)}</span>
              <button type="button" onClick={() => setQ(i.id, 0)} aria-label={`Remove ${i.name}`} title="Remove" className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-zinc-100 hover:text-rose-700"><X className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-5">
        <p className="flex items-center gap-2 text-[1rem] font-semibold text-ink"><Truck className="h-5 w-5" />{pickup ? "Pickup" : "Delivery"}</p>
        {fulfilment !== "pickup" && (
          <div className="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-zinc-100 p-1" role="radiogroup" aria-label="Delivery or pickup">
            {(["delivery", "pickup"] as const).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)}
                className={`min-h-10 rounded-lg px-2 text-[0.8125rem] font-semibold ${mode === m ? "bg-surface text-ink shadow-sm" : "text-ink-muted"}`}>{m === "delivery" ? "Deliver it" : "I'll pick it up"}</button>
            ))}
          </div>
        )}
        <p className="mt-2 text-[0.875rem] font-medium text-ink">{pickup ? `Ready ${whenLabel} · no delivery fee` : fulfilment === "post" ? "Posted by courier when we receive it" : `Delivery: ${whenLabel}`}</p>
        {pickup && pickupHours && <p className="text-[0.875rem] text-ink-muted">Collect from {pickupPlace}: {pickupHours}</p>}
        {!pickup && venue && venue.deliverTo !== venue.name && <p className="text-[0.875rem] text-ink-muted">For {venue.name}, delivered to {venue.deliverTo}</p>}
        {!pickup && shipTo.length > 0 && <p className="text-[0.875rem] leading-snug text-ink-muted">{shipTo.join(", ")}</p>}
      </div>
      <label className="mt-5 block text-[0.875rem] font-medium text-ink">Purchase order <span className="font-normal text-ink-muted">{requiresPo ? "(needed)" : "(optional)"}</span>
        <input value={po} onChange={(e) => setPo(e.target.value.slice(0, 60))} placeholder="Enter PO number" className="mt-1.5 h-11 w-full rounded-xl border border-line-strong bg-surface px-3 text-[1rem] text-ink placeholder:text-ink-faint" />
      </label>
      {askOrderer && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block text-[0.875rem] font-medium text-ink">Your name
            <input value={byName} onChange={(e) => setByName(e.target.value.slice(0, 120))} autoComplete="name" className="mt-1.5 h-11 w-full rounded-xl border border-line-strong bg-surface px-3 text-[1rem] text-ink" />
          </label>
          <label className="block text-[0.875rem] font-medium text-ink">Your email <span className="font-normal text-ink-muted">(we&apos;ll send you the invoice)</span>
            <input type="email" value={byEmail} onChange={(e) => setByEmail(e.target.value.slice(0, 200))} autoComplete="email" inputMode="email" className="mt-1.5 h-11 w-full rounded-xl border border-line-strong bg-surface px-3 text-[1rem] text-ink" />
          </label>
        </div>
      )}
      <label className="mt-4 block text-[0.875rem] font-medium text-ink">{pickup ? "Pickup notes" : "Delivery notes"} <span className="font-normal text-ink-muted">(optional)</span>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={900} rows={3} placeholder={pickup ? "e.g. Sam will collect" : "e.g. Leave at the back door"} className="mt-1.5 w-full rounded-xl border border-line-strong bg-surface px-3 py-2 text-[1rem] text-ink placeholder:text-ink-faint" />
      </label>
      <dl className="mt-5 space-y-2 border-t border-line pt-4 text-[0.9375rem]">
        <div className="flex justify-between text-ink"><dt>Subtotal</dt><dd className="tabular-nums">{fmt(goods, currency)}</dd></div>
        {fr > 0 && <div className="flex justify-between text-ink"><dt>Delivery</dt><dd className="tabular-nums">{fmt(fr, currency)}</dd></div>}
        <div className="flex justify-between text-ink"><dt>GST</dt><dd className="tabular-nums">{fmt(gst, currency)}</dd></div>
        <div className="flex items-baseline justify-between border-t border-line pt-3"><dt className="text-[1.125rem] font-semibold text-ink">Total <span className="text-[0.875rem] font-normal text-ink-muted">({currency})</span></dt><dd className="text-[1.5rem] font-bold tabular-nums text-ink">{fmt(total, currency)}</dd></div>
      </dl>
      {minimum > 0 && goods > 0 && goods < minimum && <p className="mt-2 text-[0.8125rem] text-amber-700">The minimum order is {fmt(minimum, currency)} before GST.</p>}
      {freeOver > 0 && fr > 0 && <p className="mt-2 text-[0.8125rem] text-ink-muted">Free delivery over {fmt(freeOver, currency)} before GST.</p>}
      {err && <p role="alert" className="mt-3 text-[0.875rem] text-rose-700">{err}</p>}
      <button type="button" disabled={blocked} onClick={submit} className={`mt-5 inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-[1.0625rem] font-semibold disabled:opacity-40 ${PB}`}>
        {pending && <Loader2 className="h-5 w-5 animate-spin" />}{onBehalf ? "Place order for them" : "Place order"}<ArrowRight className="h-5 w-5" />
      </button>
      <p className="mt-2 text-center text-[0.8125rem] text-ink-muted">{payNote}</p>
    </div>
  );

  return (
    <div className="grid gap-8 pb-28 xl:grid-cols-[minmax(0,1fr)_25rem] xl:pb-0">
      <div className="min-w-0">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
          {fulfilment === "post" && !pickup ? (
            <p className="flex h-14 min-w-0 items-center gap-3 rounded-2xl bg-surface px-5 text-[1rem] text-ink ring-1 ring-line"><Truck className="h-5 w-5 shrink-0 text-ink-muted" /><span><span className="font-semibold">Posted</span> by courier as soon as we receive your order</span></p>
          ) : (
          <label className="flex h-14 min-w-0 items-center gap-3 rounded-2xl bg-surface px-5 text-[1rem] text-ink ring-1 ring-line focus-within:ring-2 focus-within:ring-[var(--pb)]">
            <CalendarDays className="h-5 w-5 shrink-0 text-ink-muted" /><span className="shrink-0 font-semibold">{pickup ? "Ready" : "Delivery"}</span>
            <select value={when} onChange={(e) => setWhen(e.target.value)} aria-label={pickup ? "Pickup day" : "Delivery day"} className="h-full min-w-0 flex-1 cursor-pointer bg-transparent text-[1rem] text-ink outline-none">
              {deliveryDates.map((d, i) => <option key={d.iso} value={d.iso}>{d.label}{i === 0 ? " (next)" : ""}</option>)}
            </select>
          </label>
          )}
          {hasLast && (
            <button type="button" onClick={() => setQty(Object.fromEntries(Object.entries(last).filter(([id]) => items.some((i) => i.id === id && !i.sold_out))))}
              className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl px-6 text-[1rem] font-semibold text-[var(--pb)] ring-[1.5px] ring-[var(--pb)] hover:bg-[color-mix(in_srgb,var(--pb)_8%,transparent)]">
              <RotateCcw className="h-5 w-5" />Repeat last order
            </button>
          )}
          {fulfilment !== "pickup" && (
            <button type="button" aria-pressed={pickup} onClick={() => setMode(pickup ? "delivery" : "pickup")}
              className={`inline-flex h-14 items-center justify-center gap-2 rounded-2xl px-6 text-[1rem] font-semibold ${pickup ? PB : "text-[var(--pb)] ring-[1.5px] ring-[var(--pb)] hover:bg-[color-mix(in_srgb,var(--pb)_8%,transparent)]"}`}>
              <ShoppingBag className="h-5 w-5" />{pickup ? "Pickup ✓" : "Pickup"}
            </button>
          )}
        </div>
        {pickup && (
          <p className="mt-3 flex items-start gap-3 rounded-2xl bg-[color-mix(in_srgb,var(--pb)_8%,transparent)] px-5 py-3.5 text-[0.9375rem] text-ink ring-1 ring-inset ring-[color-mix(in_srgb,var(--pb)_25%,transparent)]">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[var(--pb)]" />
            <span><span className="font-semibold">You&apos;ll collect it{pickupPlace ? ` from ${pickupPlace}` : ""}</span> — ready from {whenLabel}. No delivery fee.{pickupHours ? <><br />Opening hours: {pickupHours}</> : null}{fulfilment !== "pickup" && <> <button type="button" onClick={() => setMode("delivery")} className="font-medium text-[var(--pb)] underline underline-offset-2">Deliver it instead</button></>}</span>
          </p>
        )}
        {venues.length > 1 && (
          <label className="mt-3 flex h-14 items-center gap-3 rounded-2xl bg-surface px-5 text-[1rem] text-ink ring-1 ring-line focus-within:ring-2 focus-within:ring-[var(--pb)]">
            <MapPin className="h-5 w-5 shrink-0 text-ink-muted" /><span className="shrink-0 font-semibold">Venue</span>
            <select value={venueId} onChange={(e) => setVenueId(e.target.value)} aria-label="Which venue is this order for" className="h-full min-w-0 flex-1 cursor-pointer bg-transparent text-[1rem] text-ink outline-none">
              <option value="">Choose a venue…</option>{venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </label>
        )}
        <label className="mt-4 flex h-12 items-center gap-3 rounded-2xl bg-surface px-4 ring-1 ring-line focus-within:ring-2 focus-within:ring-[var(--pb)]">
          <Search className="h-5 w-5 shrink-0 text-ink-muted" /><span className="sr-only">Search products</span>
          <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Search products (e.g. blend, decaf, chai)" className="h-full min-w-0 flex-1 bg-transparent text-[1rem] text-ink outline-none placeholder:text-ink-faint" />
        </label>
        {!q && (
          <nav aria-label="Categories" className="no-scrollbar mt-4 flex gap-1 overflow-x-auto border-b border-line">
            {cats.map((c) => (
              <button key={c} type="button" onClick={() => setCat(c)} aria-current={cat === c ? "true" : undefined}
                className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-4 pb-3 pt-1 text-[1rem] ${cat === c ? "border-[var(--pb)] font-semibold text-[var(--pb)]" : "border-transparent text-ink-muted hover:text-ink"}`}>{c === FAV && <Heart className="h-4 w-4" />}{c}</button>
            ))}
          </nav>
        )}

        <section className="mt-6">
          <h2 className="text-[1.375rem] font-bold tracking-tight text-ink">{q ? `Results for “${find.trim()}”` : cat === FAV ? "Your favourites" : cat}</h2>
          {!q && cat === FAV && <p className="mt-1 text-[0.875rem] text-ink-muted">What you order most, ready to go. Tap the heart on any product to add or remove it.</p>}
          {listed.length === 0 ? <p className="mt-3 text-[0.9375rem] text-ink-muted">{q ? "Nothing matches that search." : cat === FAV ? "No favourites yet — tap the heart on any product to add it here." : "Nothing here right now."}</p> : (
            <ul className="mt-3 divide-y divide-line border-y border-line">
              <li aria-hidden className="hidden grid-cols-[minmax(0,1fr)_5rem_7rem_9.5rem] gap-3 py-2 text-[0.6875rem] font-semibold tracking-[0.12em] text-ink-muted sm:grid"><span>PRODUCT</span><span>SIZE</span><span>ACCOUNT PRICE</span><span /></li>
              {listed.map((i) => (
                <li key={i.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_5rem_7rem_9.5rem]">
                  <div className="flex min-w-0 items-center gap-3">
                    <button type="button" onClick={() => toggleFav(i.id)} aria-pressed={favs.includes(i.id)} aria-label={favs.includes(i.id) ? `Remove ${i.name} from favourites` : `Add ${i.name} to favourites`} className="-ml-1 grid h-9 w-9 shrink-0 place-items-center rounded-full hover:bg-zinc-100">
                      <Heart className={`h-5 w-5 ${favs.includes(i.id) ? "fill-[var(--pb)] text-[var(--pb)]" : "text-ink-faint"}`} /></button>
                    {showThumb(i) && <Thumb i={i} />}<div className="min-w-0"><p className="line-clamp-2 text-[0.9375rem] font-semibold leading-snug text-ink">{i.name}</p>
                    <p className="text-[0.8125rem] text-ink-muted sm:hidden">{[size(i.weight_kg), `${fmt(i.price, currency)}${i.tax_rate > 0 ? " + GST" : ""}`].filter(Boolean).join(" · ")}</p>
                    {i.min_qty > 1 && <p className="text-[0.75rem] text-ink-muted">Minimum {i.min_qty}</p>}</div></div>
                  <span className="hidden text-[0.9375rem] text-ink sm:block">{size(i.weight_kg) ?? "—"}</span>
                  <span className="hidden text-[0.9375rem] font-semibold tabular-nums text-ink sm:block">{fmt(i.price, currency)}</span>
                  <div className="justify-self-end">{i.sold_out ? <span className="text-[0.875rem] font-medium text-amber-700">Sold out</span> : <Stepper name={i.name} q={qty[i.id] ?? 0} min={i.min_qty} onSet={(n) => setQ(i.id, n)} />}</div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <aside className="xl:sticky xl:top-6 xl:self-start">{summary}</aside>

      {/* Phones: total and Place order always in reach */}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface/95 backdrop-blur xl:hidden">
        <div className="flex items-center gap-3 px-4 py-3 lg:pl-[17rem]">
          <div className="min-w-0 flex-1"><p className="text-[1.0625rem] font-bold tabular-nums text-ink">{fmt(total, currency)} <span className="text-[0.75rem] font-normal text-ink-muted">inc GST</span></p><p className="truncate text-[0.8125rem] text-ink-muted">{count ? `${count} item${count === 1 ? "" : "s"}` : "Nothing added yet"}</p></div>
          <button type="button" disabled={blocked} onClick={submit} className={`inline-flex h-12 shrink-0 items-center gap-2 rounded-xl px-5 text-[0.9375rem] font-semibold disabled:opacity-40 ${PB}`}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}Place order</button>
        </div>
      </div>
    </div>
  );
}
