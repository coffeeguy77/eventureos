import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { emailConfigured, sendEmail } from "@/lib/email/send";
import { giftcardSummaryEmail } from "@/lib/email/templates";
import { appBaseUrl } from "@/lib/integrations/registry";
import { previousMonth, report, type UseRow } from "./core";

const money = (n: number) => new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(n);

/** Load an account's uses (between two local dates) and its name tidy-ups. */
export async function usesFor(db: SupabaseClient, accountId: string, fromIso?: string | null, toIso?: string | null) {
  let q = db.from("giftcard_uses").select("id, at, type, amount_cents, balance_cents, name, name_source, items, signature, assigned_name").eq("account_id", accountId).order("at", { ascending: false }).limit(5000);
  if (fromIso) q = q.gte("at", fromIso);
  if (toIso) q = q.lt("at", toIso);
  const [{ data: uses }, { data: names }] = await Promise.all([q, db.from("giftcard_names").select("raw, person").eq("account_id", accountId)]);
  return { uses: (uses ?? []) as UseRow[], names: new Map(((names ?? []) as { raw: string; person: string }[]).map((n) => [n.raw, n.person])) };
}

/** On or after the 1st: last month's summary to each contact with an email, if the card was used that month. Once per month. */
export async function sendMonthlySummaries(db: SupabaseClient, org: { id: string; name: string; timezone: string | null; brand_colour: string | null; logo_url: string | null }, todayIso: string): Promise<string[]> {
  if (!emailConfigured()) return [];
  const pm = previousMonth(todayIso);
  const { data } = await db.from("giftcard_accounts").select("id, name, slug, balance_cents, last_summary_month").eq("organisation_id", org.id).eq("active", true).eq("monthly_email", true);
  const out: string[] = [];
  const tz = org.timezone || "Australia/Sydney";
  for (const a of (data ?? []) as { id: string; name: string; slug: string; balance_cents: number | null; last_summary_month: string | null }[]) {
    if (a.last_summary_month && a.last_summary_month >= pm.from) continue;
    // a little either side of the month in UTC; report() keeps only uses on local days within it
    const { uses, names } = await usesFor(db, a.id, new Date(Date.parse(`${pm.from}T00:00:00Z`) - 86400e3).toISOString(), new Date(Date.parse(`${pm.to}T00:00:00Z`) + 2 * 86400e3).toISOString());
    const local = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
    const inMonth = uses.filter((u) => { const d = local(u.at); return d >= pm.from && d <= pm.to; });
    const r = report(inMonth, names, tz);
    await db.from("giftcard_accounts").update({ last_summary_month: pm.from }).eq("id", a.id);
    if (!r.uses) continue;
    const { data: contacts } = await db.from("giftcard_contacts").select("name, email").eq("account_id", a.id).eq("active", true);
    for (const c of (contacts ?? []) as { name: string; email: string | null }[]) {
      if (!c.email) continue;
      const m = giftcardSummaryEmail({ businessName: org.name, accountName: a.name, contactName: c.name.split(/\s+/)[0] || c.name, month: pm.label, spent: money(r.spent), uses: r.uses, days: r.days.length,
        balance: a.balance_cents != null ? money(a.balance_cents / 100) : null, top: r.people.slice(0, 5).map((p) => ({ person: p.person, uses: p.uses, spent: money(p.spent) })),
        unnamed: r.unnamed.filter((u) => !u.suggestion?.sure).length, toppedUp: r.toppedUp ? money(r.toppedUp) : null, url: `${appBaseUrl()}/giftcard/${a.slug}`, brand: org.brand_colour, logoUrl: org.logo_url });
      await sendEmail({ to: c.email, ...m, fromName: org.name, orgId: org.id }).then(() => out.push(`${a.name} → ${c.email}`), () => out.push(`${a.name} → ${c.email} failed`));
    }
  }
  return out;
}
