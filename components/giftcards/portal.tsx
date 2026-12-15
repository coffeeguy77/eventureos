"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CreditCard, LogOut, RefreshCw, Sparkles, UserRound, Users } from "lucide-react";
import type { PersonTally, DayTally, Suggestion, UseRow } from "@/lib/giftcards/core";
import { askForCode, assignUse, saveMyDetails, checkCode, forgetCard, leave, saveAutoTopup, setMonthlyEmail, setNameMap, topUp } from "@/app/giftcard/[slug]/actions";

const money = (n: number) => new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(n);
const card = "rounded-2xl bg-surface p-5 ring-1 ring-line sm:p-6";
const input = "h-11 w-full rounded-xl bg-canvas px-3 text-[0.9375rem] text-ink ring-1 ring-inset ring-line focus:outline-none focus:ring-2 focus:ring-[var(--gb)]";
const btn = "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-[0.9375rem] font-semibold disabled:opacity-50";
const primary = `${btn} bg-[var(--gb)] text-white hover:brightness-95`;
const ghost = `${btn} bg-canvas text-ink ring-1 ring-inset ring-line hover:ring-[var(--gb)]`;

function Shell({ brand, children }: { brand: string; children: React.ReactNode }) {
  return <div className="min-h-dvh bg-canvas text-ink" style={{ ["--gb" as string]: brand }}><div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">{children}</div></div>;
}

/* ───────────────────────────── sign in ───────────────────────────── */

export function GiftcardSignIn({ slug, accountName, orgName, logoUrl, brand, last4 }: { slug: string; accountName: string; orgName: string; logoUrl: string | null; brand: string; last4: string | null }) {
  const router = useRouter();
  const [who, setWho] = useState("");
  const [ticket, setTicket] = useState<{ ticket: string; to: string } | null>(null);
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <Shell brand={brand}>
      <div className="mx-auto max-w-md">
        {logoUrl ? <img src={logoUrl} alt={orgName} className="mb-6 h-10 w-auto" /> : <p className="mb-6 text-[1.125rem] font-bold">{orgName}</p>}
        <div className={card}>
          <h1 className="text-[1.5rem] font-bold leading-tight">{accountName}</h1>
          <p className="mt-1 text-[0.9375rem] text-ink-muted">Gift card{last4 ? ` ending ${last4}` : ""} — see every use, who&apos;s using it, and top it up.</p>
          {!ticket ? (
            <form className="mt-5 grid gap-3" onSubmit={(e) => { e.preventDefault(); setErr(null); start(async () => { const r = await askForCode(slug, who); if (r.ok) { if (r.data.direct) router.refresh(); else setTicket(r.data); } else setErr(r.error); }); }}>
              <label className="grid gap-1.5 text-[0.875rem] font-medium">Your mobile, email or the card number
                <input className={input} value={who} onChange={(e) => setWho(e.target.value)} autoComplete="username" inputMode="text" placeholder="0412 345 678" />
              </label>
              <button className={primary} disabled={pending || who.trim().length < 6}>{pending ? "Checking…" : "Continue"}</button>
              <p className="text-[0.8125rem] text-ink-muted">First time? Enter the 16-digit card number. Once your details are added, we&apos;ll send a 6-digit code to your mobile or email instead.</p>
            </form>
          ) : (
            <form className="mt-5 grid gap-3" onSubmit={(e) => { e.preventDefault(); setErr(null); start(async () => { const r = await checkCode(slug, ticket.ticket, code); if (r.ok) router.refresh(); else setErr(r.error); }); }}>
              <p className="text-[0.9375rem]">If you&apos;re set up for this card, a code is on its way to <span className="font-semibold">{ticket.to}</span>.</p>
              <label className="grid gap-1.5 text-[0.875rem] font-medium">Code
                <input className={`${input} text-center text-[1.25rem] tracking-[0.3em]`} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" autoFocus />
              </label>
              <button className={primary} disabled={pending || code.length !== 6}>{pending ? "Checking…" : "Sign in"}</button>
              <button type="button" className="text-[0.875rem] font-medium text-ink-muted underline" onClick={() => { setTicket(null); setCode(""); }}>Use a different number or email</button>
            </form>
          )}
          {err && <p role="alert" className="mt-3 text-[0.875rem] font-medium text-rose-700 dark:text-rose-300">{err}</p>}
        </div>
      </div>
    </Shell>
  );
}

function MyDetails({ slug }: { slug: string }) {
  const router = useRouter();
  const [v, setV] = useState({ name: "", phone: "", email: "" });
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <section className={`${card} mb-5 ring-2 ring-[var(--gb)]`} aria-labelledby="gc-me">
      <h2 id="gc-me" className="text-[1.125rem] font-bold">Add your details</h2>
      <p className="mt-1 text-[0.9375rem] text-ink-muted">Next time you sign in we&apos;ll text or email you a code, so only you can open this page. We&apos;ll also send the monthly summary here.</p>
      <form className="mt-4 grid gap-3 sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); setErr(null); start(async () => { const r = await saveMyDetails(slug, v); if (r.ok) router.refresh(); else setErr(r.error); }); }}>
        <label className="grid gap-1.5 text-[0.875rem] font-medium">Your name<input className={input} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} autoComplete="name" /></label>
        <label className="grid gap-1.5 text-[0.875rem] font-medium">Mobile<input className={input} value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} inputMode="tel" autoComplete="tel" placeholder="0412 345 678" /></label>
        <label className="grid gap-1.5 text-[0.875rem] font-medium">Email<input className={input} value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} inputMode="email" autoComplete="email" /></label>
        <div className="sm:col-span-3"><button className={primary} disabled={pending}>{pending ? "Saving…" : "Save my details"}</button></div>
      </form>
      {err && <p role="alert" className="mt-3 text-[0.875rem] font-medium text-rose-700 dark:text-rose-300">{err}</p>}
    </section>
  );
}

/* ───────────────────────────── dashboard ───────────────────────────── */

type Report = { spent: number; uses: number; days: DayTally[]; people: PersonTally[]; unnamed: (UseRow & { suggestion: Suggestion | null })[]; toppedUp: number };

export function GiftcardDashboard(p: {
  slug: string; staffView: boolean; viewerName: string; note: string | null; needsDetails?: boolean;
  account: { name: string; last4: string | null; balance: number | null; balanceAt: string | null; monthlyEmail: boolean; auto: { enabled: boolean; below: number; add: number }; card: { brand: string | null; last4: string } | null };
  org: { name: string; logoUrl: string | null; brand: string; tz: string; contact: string | null };
  period: string; periods: Record<string, string>; report: Report;
  names: { raw: string; count: number; person: string | null }[]; uses: UseRow[]; people: string[];
  topups: { amount: number; status: string; auto: boolean; at: string }[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(p.note ? { ok: true, text: p.note } : null);
  const run = (f: () => Promise<{ ok: boolean; error?: string }>, okText?: string) => start(async () => { const r = await f(); if (r.ok) { if (okText) setMsg({ ok: true, text: okText }); router.refresh(); } else setMsg({ ok: false, text: r.error ?? "Something went wrong." }); });
  const r = p.report;
  const t = (iso: string) => new Date(iso).toLocaleString("en-AU", { timeZone: p.org.tz, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const dayLabel = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  const maxDay = Math.max(1, ...r.days.map((d) => d.spent));
  const busiest = [...r.days].sort((a, b) => b.uses - a.uses)[0];
  const heavy = r.people.filter((x) => x.maxInADay >= 3);
  const unsure = r.unnamed.filter((u) => !u.suggestion?.sure);
  const datalist = "gc-people";

  return (
    <Shell brand={p.org.brand}>
      <datalist id={datalist}>{p.people.map((x) => <option key={x} value={x} />)}</datalist>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          {p.org.logoUrl ? <img src={p.org.logoUrl} alt={p.org.name} className="mb-3 h-9 w-auto" /> : <p className="mb-2 text-[1rem] font-bold">{p.org.name}</p>}
          <h1 className="text-[1.75rem] font-bold leading-tight sm:text-[2.25rem]">{p.account.name}</h1>
          <p className="text-[0.9375rem] text-ink-muted">Gift card{p.account.last4 ? ` ending ${p.account.last4}` : ""}</p>
        </div>
        <div className="flex items-center gap-2 text-[0.875rem] text-ink-muted">
          <UserRound className="h-4 w-4" />{p.staffView ? `${p.viewerName} — seeing it as the client does` : p.viewerName}
          <form action={leave.bind(null, p.slug)}><button className="ml-2 inline-flex h-10 items-center gap-1.5 rounded-lg px-3 font-medium ring-1 ring-line hover:text-ink"><LogOut className="h-4 w-4" />Sign out</button></form>
        </div>
      </header>
      {msg && <p role="status" className={`mb-4 rounded-xl px-4 py-3 text-[0.9375rem] ring-1 ring-inset ${msg.ok ? "bg-emerald-50 text-emerald-900 ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-100 dark:ring-emerald-800" : "bg-rose-50 text-rose-900 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-100 dark:ring-rose-800"}`}>{msg.text}</p>}

      {p.needsDetails && !p.staffView && <MyDetails slug={p.slug} />}

      <nav aria-label="Period" className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {Object.entries(p.periods).map(([k, label]) => <a key={k} href={`?p=${k}`} aria-current={p.period === k ? "page" : undefined} className={`shrink-0 rounded-full px-4 py-2 text-[0.875rem] font-semibold ring-1 ring-inset ${p.period === k ? "bg-[var(--gb)] text-white ring-[var(--gb)]" : "bg-surface text-ink ring-line"}`}>{label}</a>)}
      </nav>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Balance now" value={p.account.balance != null ? money(p.account.balance) : "—"} hint={p.account.balanceAt ? `as at ${t(p.account.balanceAt)}` : undefined} strong />
        <Stat label="Spent" value={money(r.spent)} hint={`${r.uses} use${r.uses === 1 ? "" : "s"}`} />
        <Stat label="Per day" value={r.days.length ? money(r.spent / r.days.length) : "—"} hint={r.days.length ? `${(r.uses / r.days.length).toFixed(1)} uses on days it was used` : undefined} />
        <Stat label="Busiest day" value={busiest ? dayLabel(busiest.day) : "—"} hint={busiest ? `${busiest.uses} uses · ${money(busiest.spent)}` : undefined} />
      </section>

      {heavy.length > 0 && (
        <div className="mt-4 flex gap-3 rounded-2xl bg-amber-50 p-4 text-[0.9375rem] text-amber-950 ring-1 ring-inset ring-amber-200 dark:bg-amber-950/40 dark:text-amber-100 dark:ring-amber-800">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <p><span className="font-semibold">Used 3 or more times in one day:</span> {heavy.map((x) => `${x.person} (${x.maxInADay}× on ${x.busiestDay ? dayLabel(x.busiestDay) : "one day"})`).join(", ")}.</p>
        </div>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start">
        <div className="grid min-w-0 gap-5">
          <section className={card}>
            <h2 className="text-[1.125rem] font-bold">Day by day</h2>
            {r.days.length === 0 ? <p className="mt-2 text-[0.9375rem] text-ink-muted">No uses in this period.</p> : (
              <div className="mt-4 overflow-x-auto">
                <div className="flex h-44 min-w-fit items-end gap-1.5" role="img" aria-label="Spending per day">
                  {r.days.map((d) => (
                    <div key={d.day} className="group relative flex w-7 shrink-0 flex-col items-center justify-end sm:w-8" title={`${dayLabel(d.day)}: ${d.uses} uses, ${money(d.spent)}, ${d.people} people`}>
                      <span className="mb-1 text-[0.6875rem] font-semibold tabular-nums text-ink-muted">{d.uses}</span>
                      <div className="w-full rounded-t-md bg-[var(--gb)]" style={{ height: `${Math.max(4, (d.spent / maxDay) * 120)}px` }} />
                      <span className="mt-1 text-[0.625rem] tabular-nums text-ink-faint">{Number(d.day.slice(8))}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-[0.75rem] text-ink-faint">Bar height = dollars spent that day; the number on top = how many times it was used. Hover or tap a bar for details.</p>
              </div>
            )}
          </section>

          <section className={card}>
            <h2 className="flex items-center gap-2 text-[1.125rem] font-bold"><Users className="h-5 w-5" />Who&apos;s using it</h2>
            <p className="mt-1 text-[0.875rem] text-ink-muted">From the name on each order. Orders without a name are counted for a person only when they always order exactly that ({"“"}likely{"”"}).</p>
            {r.people.length === 0 ? <p className="mt-3 text-[0.9375rem] text-ink-muted">No names on orders yet.</p> : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[38rem] text-left text-[0.875rem]">
                  <thead className="text-[0.75rem] text-ink-muted"><tr className="border-b border-line">
                    <th className="py-2 pr-3 font-semibold">Person</th><th className="py-2 pr-3 text-right font-semibold">Uses</th><th className="py-2 pr-3 text-right font-semibold">Spent</th>
                    <th className="py-2 pr-3 text-right font-semibold">Days</th><th className="py-2 pr-3 text-right font-semibold">Most in a day</th><th className="py-2 font-semibold">Usually gets</th>
                  </tr></thead>
                  <tbody>
                    {r.people.map((x) => (
                      <tr key={x.person} className="border-b border-line last:border-0 align-top">
                        <td className="py-2.5 pr-3 font-semibold">{x.person}{x.likely > 0 && <span className="block text-[0.75rem] font-normal text-ink-muted">incl. {x.likely} likely</span>}</td>
                        <td className="py-2.5 pr-3 text-right tabular-nums">{x.uses}</td>
                        <td className="py-2.5 pr-3 text-right font-semibold tabular-nums">{money(x.spent)}</td>
                        <td className="py-2.5 pr-3 text-right tabular-nums">{x.days}</td>
                        <td className={`py-2.5 pr-3 text-right tabular-nums ${x.maxInADay >= 3 ? "font-bold text-amber-700 dark:text-amber-300" : ""}`}>{x.maxInADay}</td>
                        <td className="py-2.5 text-ink-muted">{x.topItems.map((i) => `${i.qty}× ${i.name}`).join(", ")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {r.unnamed.length > 0 && (
            <section className={card}>
              <h2 className="flex items-center gap-2 text-[1.125rem] font-bold"><Sparkles className="h-5 w-5" />Orders with no name</h2>
              <p className="mt-1 text-[0.875rem] text-ink-muted">{unsure.length ? `${unsure.length} we can't match yet. ` : ""}Where someone always orders exactly the same thing, we suggest them — confirm it, or type who it was.</p>
              <ul className="mt-3 divide-y divide-line">
                {r.unnamed.slice(0, 60).map((u) => <UnnamedRow key={u.id} u={u} when={t(u.at)} list={datalist} onSave={(name) => run(() => assignUse(p.slug, u.id, name))} pending={pending} />)}
              </ul>
            </section>
          )}

          <section className={card}>
            <h2 className="text-[1.125rem] font-bold">Every use</h2>
            <ul className="mt-3 divide-y divide-line">
              {p.uses.length === 0 && <li className="py-2 text-[0.9375rem] text-ink-muted">Nothing in this period.</li>}
              {p.uses.map((u) => (
                <li key={u.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5">
                  <div className="min-w-0">
                    <p className="text-[0.9375rem] font-semibold">{u.amount_cents > 0 ? "Top-up" : (u.assigned_name || u.name || "No name")}<span className="ml-2 text-[0.8125rem] font-normal text-ink-muted">{t(u.at)}</span></p>
                    {u.items.length > 0 && <p className="text-[0.8125rem] text-ink-muted">{u.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</p>}
                  </div>
                  <p className={`text-[0.9375rem] font-semibold tabular-nums ${u.amount_cents > 0 ? "text-emerald-700 dark:text-emerald-300" : ""}`}>{u.amount_cents > 0 ? "+" : "−"}{money(Math.abs(u.amount_cents) / 100)}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="grid gap-5">
          <TopUp slug={p.slug} account={p.account} topups={p.topups} pending={pending} run={run} onUrl={(u) => { window.location.href = u; }} setMsg={setMsg} startT={start} />
          <section className={card}>
            <h2 className="text-[1.125rem] font-bold">Tidy up names</h2>
            <p className="mt-1 text-[0.875rem] text-ink-muted">Staff type names differently. Say who each one is (e.g. &ldquo;Jo&rdquo; → Joanne) and they&apos;ll be counted together. Leave blank to ignore a name.</p>
            <ul className="mt-3 grid gap-2">
              {p.names.slice(0, 80).map((n) => <NameRow key={n.raw} n={n} list={datalist} onSave={(person) => run(() => setNameMap(p.slug, n.raw, person))} />)}
              {p.names.length === 0 && <li className="text-[0.875rem] text-ink-muted">No names yet.</li>}
            </ul>
          </section>
          <section className={card}>
            <label className="flex items-start gap-3 text-[0.9375rem]">
              <input type="checkbox" className="mt-1 h-5 w-5 accent-[var(--gb)]" defaultChecked={p.account.monthlyEmail} onChange={(e) => run(() => setMonthlyEmail(p.slug, e.target.checked), e.target.checked ? "Monthly summary on." : "Monthly summary off.")} />
              <span><span className="font-semibold">Email me a monthly summary</span><span className="block text-[0.8125rem] text-ink-muted">On the 1st, when the card was used the month before.</span></span>
            </label>
          </section>
          {p.org.contact && <p className="px-1 text-[0.8125rem] text-ink-muted">Questions? {p.org.name}: {p.org.contact}</p>}
        </aside>
      </div>
    </Shell>
  );
}

function Stat({ label, value, hint, strong }: { label: string; value: string; hint?: string; strong?: boolean }) {
  return (
    <div className={`rounded-2xl p-4 ring-1 ${strong ? "bg-[color-mix(in_srgb,var(--gb)_12%,transparent)] ring-[color-mix(in_srgb,var(--gb)_35%,transparent)]" : "bg-surface ring-line"}`}>
      <p className="text-[0.8125rem] font-medium text-ink-muted">{label}</p>
      <p className="mt-1 text-[1.5rem] font-bold leading-tight tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-[0.75rem] text-ink-muted">{hint}</p>}
    </div>
  );
}

function UnnamedRow({ u, when, list, onSave, pending }: { u: UseRow & { suggestion: Suggestion | null }; when: string; list: string; onSave: (n: string) => void; pending: boolean }) {
  const [v, setV] = useState(u.assigned_name ?? "");
  const s = u.suggestion;
  return (
    <li className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <div className="min-w-0">
        <p className="text-[0.9375rem] font-semibold">{money(-u.amount_cents / 100)}<span className="ml-2 text-[0.8125rem] font-normal text-ink-muted">{when}</span></p>
        <p className="text-[0.8125rem] text-ink-muted">{u.items.length ? u.items.map((i) => `${i.qty}× ${i.name}`).join(", ") : "Items not available"}</p>
        {s && !u.assigned_name && <p className="mt-0.5 text-[0.8125rem]"><span className="font-semibold">{s.sure ? "Likely" : "Possibly"} {s.person}</span> <span className="text-ink-muted">— {s.matches} of {s.of} orders like this were theirs</span></p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {s && !u.assigned_name && <button className={ghost} disabled={pending} onClick={() => onSave(s.person)}>Yes, {s.person}</button>}
        <input list={list} value={v} onChange={(e) => setV(e.target.value)} placeholder="Who was it?" className={`${input} w-40`} aria-label="Who was it?" />
        <button className={ghost} disabled={pending || v.trim() === (u.assigned_name ?? "")} onClick={() => onSave(v)}>Save</button>
      </div>
    </li>
  );
}

function NameRow({ n, list, onSave }: { n: { raw: string; count: number; person: string | null }; list: string; onSave: (p: string) => void }) {
  const [v, setV] = useState(n.person ?? n.raw);
  const changed = v.trim() !== (n.person ?? n.raw);
  return (
    <li className="flex items-center gap-2">
      <span className="w-28 shrink-0 truncate text-[0.875rem]" title={n.raw}>{n.raw} <span className="text-ink-faint">({n.count})</span></span>
      <span className="text-ink-faint" aria-hidden>→</span>
      <input list={list} value={v} onChange={(e) => setV(e.target.value)} className={`${input} h-10 min-w-0 flex-1`} aria-label={`${n.raw} counts as`} />
      {changed && <button className={`${ghost} h-10`} onClick={() => onSave(v)}>Save</button>}
    </li>
  );
}

function TopUp({ slug, account, topups, pending, run, onUrl, setMsg, startT }: {
  slug: string; account: { balance: number | null; auto: { enabled: boolean; below: number; add: number }; card: { brand: string | null; last4: string } | null };
  topups: { amount: number; status: string; auto: boolean; at: string }[]; pending: boolean;
  run: (f: () => Promise<{ ok: boolean; error?: string }>, okText?: string) => void; onUrl: (u: string) => void;
  setMsg: (m: { ok: boolean; text: string } | null) => void; startT: (f: () => Promise<void>) => void;
}) {
  const [amt, setAmt] = useState(100);
  const [custom, setCustom] = useState("");
  const [save, setSave] = useState(!account.card);
  const [auto, setAuto] = useState(account.auto);
  const dollars = custom ? Number(custom) : amt;
  const changedAuto = useMemo(() => JSON.stringify(auto) !== JSON.stringify(account.auto), [auto, account.auto]);
  return (
    <section className={card}>
      <h2 className="flex items-center gap-2 text-[1.125rem] font-bold"><CreditCard className="h-5 w-5" />Top up</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {[50, 100, 200, 500].map((a) => <button key={a} type="button" aria-pressed={!custom && amt === a} onClick={() => { setAmt(a); setCustom(""); }} className={`${btn} ring-1 ring-inset ${!custom && amt === a ? "bg-[var(--gb)] text-white ring-[var(--gb)]" : "bg-canvas text-ink ring-line"}`}>${a}</button>)}
        <input inputMode="decimal" value={custom} onChange={(e) => setCustom(e.target.value.replace(/[^0-9.]/g, "").slice(0, 7))} placeholder="Other $" className={`${input} w-28`} aria-label="Other amount" />
      </div>
      <label className="mt-3 flex items-start gap-2 text-[0.875rem]"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--gb)]" checked={save} onChange={(e) => setSave(e.target.checked)} />Keep this card for automatic top-ups</label>
      <button className={`${primary} mt-3 w-full`} disabled={pending || !(dollars >= 20 && dollars <= 2000)} onClick={() => startT(async () => { const r = await topUp(slug, dollars, save); if (r.ok) onUrl(r.data); else setMsg({ ok: false, text: r.error }); })}>Pay {dollars >= 20 ? money(dollars) : ""} by card</button>
      <p className="mt-2 text-[0.75rem] text-ink-muted">Between $20 and $2,000. It&apos;s added to the card as soon as the payment goes through.</p>

      <div className="mt-5 border-t border-line pt-4">
        <p className="flex items-center gap-2 text-[0.9375rem] font-semibold"><RefreshCw className="h-4 w-4" />Automatic top-up</p>
        {account.card ? <p className="mt-1 text-[0.8125rem] text-ink-muted">Card on file: {account.card.brand ? `${account.card.brand[0].toUpperCase()}${account.card.brand.slice(1)} ` : ""}•••• {account.card.last4} · <button className="underline" onClick={() => run(() => forgetCard(slug), "Card removed.")}>Remove</button></p>
          : <p className="mt-1 text-[0.8125rem] text-ink-muted">Top up once with &ldquo;Keep this card&rdquo; ticked to turn this on.</p>}
        <label className="mt-3 flex items-center gap-2 text-[0.875rem]"><input type="checkbox" className="h-4 w-4 accent-[var(--gb)]" checked={auto.enabled} disabled={!account.card} onChange={(e) => setAuto({ ...auto, enabled: e.target.checked })} />Top up automatically</label>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <label className="grid gap-1 text-[0.8125rem] text-ink-muted">When it drops below<input inputMode="decimal" value={auto.below} onChange={(e) => setAuto({ ...auto, below: Number(e.target.value.replace(/[^0-9.]/g, "")) || 0 })} className={input} /></label>
          <label className="grid gap-1 text-[0.8125rem] text-ink-muted">Add<input inputMode="decimal" value={auto.add} onChange={(e) => setAuto({ ...auto, add: Number(e.target.value.replace(/[^0-9.]/g, "")) || 0 })} className={input} /></label>
        </div>
        {changedAuto && <button className={`${ghost} mt-3 w-full`} disabled={pending} onClick={() => run(() => saveAutoTopup(slug, auto), auto.enabled ? `Automatic top-up on: we'll add ${money(auto.add)} when the balance drops below ${money(auto.below)}.` : "Automatic top-up off.")}>Save automatic top-up</button>}
        <p className="mt-2 text-[0.75rem] text-ink-muted">Checked once a day. You&apos;ll get a card receipt each time.</p>
      </div>
      {topups.length > 0 && (
        <ul className="mt-4 grid gap-1 border-t border-line pt-3 text-[0.8125rem] text-ink-muted">
          {topups.map((x, i) => <li key={i} className="flex justify-between gap-2"><span>{new Date(x.at).toLocaleDateString("en-AU", { day: "numeric", month: "short" })}{x.auto ? " · automatic" : ""}</span><span className="tabular-nums">{money(x.amount)} · {x.status === "loaded" ? "added" : x.status === "failed" ? "not added — we'll fix it" : x.status === "paid" ? "processing" : "not paid"}</span></li>)}
        </ul>
      )}
    </section>
  );
}
