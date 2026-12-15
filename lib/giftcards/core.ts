/**
 * Gift card accounts — pure helpers: card numbers, the name on a Square order, matching orders with no name to the
 * person who usually orders exactly that, and the tallies a client sees (per day, per person). No I/O, so it's tested.
 */

/** Card number as digits only (Square GANs are 16 digits; spaces and dashes are ignored). */
export const cleanGan = (s: string) => String(s ?? "").replace(/\D/g, "");
export const ganLooksValid = (s: string) => /^\d{12,20}$/.test(cleanGan(s));

export interface UseItem { name: string; qty: number }
export interface UseRow {
  id: string; at: string; type: string; amount_cents: number; balance_cents: number | null;
  name: string | null; name_source: string | null; items: UseItem[]; signature: string | null; assigned_name: string | null;
}

/** Tidy a name from an order: trim, collapse spaces, Title Case single words people type in lower case. */
export function tidyName(s: string | null | undefined): string | null {
  const t = String(s ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
  if (!t || /^(walk[- ]?in|guest|customer|n\/?a|none|-|\.)$/i.test(t)) return null;
  // typed all in lower or all in capitals → Title Case, so "kate", "KATE" and "Kate" are one person
  return t === t.toLowerCase() || (t === t.toUpperCase() && /\p{L}{2}/u.test(t)) ? t.toLowerCase().replace(/(^|[\s'-])\p{L}/gu, (c) => c.toUpperCase()) : t;
}

/** The name on an order: pickup/delivery recipient, then the ticket name, then the Square customer, then the payment note. */
export function orderName(o: {
  recipient?: string | null; ticket?: string | null; customer?: string | null; note?: string | null;
}): { name: string | null; source: string | null } {
  for (const [v, src] of [[o.recipient, "order"], [o.ticket, "ticket"], [o.customer, "customer"], [o.note, "note"]] as const) {
    const n = tidyName(v);
    if (n) return { name: n, source: src };
  }
  return { name: null, source: null };
}

/** What was ordered, as a stable key (same items and quantities → same signature). */
export function signatureOf(items: UseItem[]): string | null {
  const parts = items.filter((i) => i.name && i.qty > 0).map((i) => `${i.qty}x ${i.name.toLowerCase().replace(/\s+/g, " ").trim()}`).sort();
  return parts.length ? parts.join(" | ") : null;
}

/** Who a use counts as: the client's correction, else the name map applied to the order name. '' = ignored. */
export function personOf(u: Pick<UseRow, "name" | "assigned_name">, names: Map<string, string>): string | null {
  if (u.assigned_name) return u.assigned_name;
  if (!u.name) return null;
  const mapped = names.get(u.name.toLowerCase());
  return mapped === undefined ? tidyName(u.name) : mapped || null;
}

export interface Suggestion { person: string; matches: number; of: number; sure: boolean }

/**
 * For an order with no name: who orders exactly the same thing? Only named orders count. "sure" when every matching
 * named order is the same person (and there are at least 2 of them); otherwise the clear favourite (≥70%).
 */
export function suggestFor(sig: string | null, named: { signature: string | null; person: string }[]): Suggestion | null {
  if (!sig) return null;
  const counts = new Map<string, number>();
  for (const n of named) if (n.signature === sig) counts.set(n.person, (counts.get(n.person) ?? 0) + 1);
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  if (!total) return null;
  const [person, matches] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  if (counts.size === 1) return { person, matches, of: total, sure: matches >= 2 };
  return matches / total >= 0.7 ? { person, matches, of: total, sure: false } : null;
}

export interface PersonTally {
  person: string; uses: number; likely: number; spent: number; items: number; days: number; maxInADay: number;
  busiestDay: string | null; perActiveDay: number; lastAt: string | null; topItems: { name: string; qty: number }[];
}
export interface DayTally { day: string; uses: number; spent: number; people: number }

const dayIn = (iso: string, tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));

/**
 * The client's report for a set of uses: spending per day, and per person (named, or a likely match for orders with
 * no name — counted separately so it's clear which are guesses). Only spending (negative amounts) is counted.
 */
export function report(uses: UseRow[], names: Map<string, string>, tz: string, matchFrom?: UseRow[]) {
  const spends = uses.filter((u) => u.amount_cents < 0);
  // likely matches learn from every named order we have (matchFrom), not just this period's
  const named: { signature: string | null; person: string }[] = [];
  for (const u of (matchFrom ?? uses)) if (u.amount_cents < 0) { const p = personOf(u, names); if (p) named.push({ signature: u.signature, person: p }); }

  const days = new Map<string, DayTally & { set: Set<string> }>();
  const people = new Map<string, PersonTally & { dayCounts: Map<string, number>; itemCounts: Map<string, number> }>();
  const unnamed: (UseRow & { suggestion: Suggestion | null })[] = [];
  let spent = 0;
  for (const u of spends) {
    const amt = -u.amount_cents / 100;
    spent += amt;
    const day = dayIn(u.at, tz);
    const d = days.get(day) ?? { day, uses: 0, spent: 0, people: 0, set: new Set<string>() };
    d.uses++; d.spent += amt;
    let person = personOf(u, names);
    let likely = false;
    if (!person) {
      const s = suggestFor(u.signature, named);
      unnamed.push({ ...u, suggestion: s });
      if (s?.sure) { person = s.person; likely = true; }
    }
    if (person) d.set.add(person);
    days.set(day, d);
    if (!person) continue;
    const p = people.get(person) ?? { person, uses: 0, likely: 0, spent: 0, items: 0, days: 0, maxInADay: 0, busiestDay: null, perActiveDay: 0, lastAt: null, topItems: [], dayCounts: new Map(), itemCounts: new Map() };
    p.uses++; if (likely) p.likely++;
    p.spent += amt;
    for (const it of u.items) { p.items += it.qty; p.itemCounts.set(it.name, (p.itemCounts.get(it.name) ?? 0) + it.qty); }
    p.dayCounts.set(day, (p.dayCounts.get(day) ?? 0) + 1);
    if (!p.lastAt || u.at > p.lastAt) p.lastAt = u.at;
    people.set(person, p);
  }
  const personList: PersonTally[] = [...people.values()].map(({ dayCounts, itemCounts, ...p }) => {
    let max = 0, busiest: string | null = null;
    for (const [d, n] of dayCounts) if (n > max) { max = n; busiest = d; }
    return { ...p, spent: Math.round(p.spent * 100) / 100, days: dayCounts.size, maxInADay: max, busiestDay: busiest, perActiveDay: dayCounts.size ? p.uses / dayCounts.size : 0,
      topItems: [...itemCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name, qty]) => ({ name, qty })) };
  }).sort((a, b) => b.spent - a.spent || b.uses - a.uses);
  const dayList: DayTally[] = [...days.values()].map(({ set, ...d }) => ({ ...d, spent: Math.round(d.spent * 100) / 100, people: set.size })).sort((a, b) => a.day.localeCompare(b.day));
  return { spent: Math.round(spent * 100) / 100, uses: spends.length, days: dayList, people: personList, unnamed, toppedUp: uses.filter((u) => u.amount_cents > 0).reduce((t, u) => t + u.amount_cents / 100, 0) };
}

/** Names seen on orders (for the tidy-up list), most used first. */
export function rawNames(uses: UseRow[]): { raw: string; count: number }[] {
  const m = new Map<string, { raw: string; count: number }>();
  for (const u of uses) if (u.name && u.amount_cents < 0) { const k = u.name.toLowerCase(); const e = m.get(k) ?? { raw: u.name, count: 0 }; e.count++; m.set(k, e); }
  return [...m.values()].sort((a, b) => b.count - a.count);
}

/** Months a monthly summary covers: the previous calendar month for a given local date. */
export function previousMonth(todayIso: string): { from: string; to: string; label: string } {
  const [y, m] = todayIso.split("-").map(Number);
  const start = new Date(Date.UTC(m === 1 ? y - 1 : y, m === 1 ? 11 : m - 2, 1));
  const end = new Date(Date.UTC(y, m - 1, 0));
  return { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10), label: start.toLocaleDateString("en-AU", { month: "long", year: "numeric", timeZone: "UTC" }) };
}

/** Should an automatic top-up happen? Balance known, below the threshold, and amounts set. */
export function needsAutoTopup(a: { auto_topup: boolean; auto_threshold_cents: number | null; auto_amount_cents: number | null; balance_cents: number | null; card_payment_method: string | null }): boolean {
  return !!(a.auto_topup && a.card_payment_method && a.auto_amount_cents && a.auto_amount_cents > 0 && a.auto_threshold_cents != null && a.balance_cents != null && a.balance_cents < a.auto_threshold_cents);
}
