import { notFound } from "next/navigation";
import { createServiceClient } from "@/lib/integrations/runtime";
import { currentViewer, type GcAccount } from "@/lib/giftcards/auth";
import { rawNames, report } from "@/lib/giftcards/core";
import { usesFor } from "@/lib/giftcards/summary";
import { GiftcardDashboard, GiftcardSignIn } from "@/components/giftcards/portal";

export const dynamic = "force-dynamic";
export const metadata = { title: "Gift card", robots: { index: false, follow: false } };

const PERIODS = { month: "This month", last: "Last month", "30": "Last 30 days", "90": "Last 90 days", all: "Everything" } as const;
type Period = keyof typeof PERIODS;

/** Start (and end) of a period as instants, using the business's time zone for month boundaries. */
function periodRange(p: Period, tz: string): { from: string | null; to: string | null } {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const [y, m] = today.split("-").map(Number);
  // local midnight → instant: approximate with the offset at that moment
  const at = (iso: string) => { const d = new Date(`${iso}T00:00:00Z`); const off = new Date(d.toLocaleString("en-US", { timeZone: tz })).getTime() - new Date(d.toLocaleString("en-US", { timeZone: "UTC" })).getTime(); return new Date(d.getTime() - off).toISOString(); };
  if (p === "month") return { from: at(`${today.slice(0, 7)}-01`), to: null };
  if (p === "last") { const s = new Date(Date.UTC(m === 1 ? y - 1 : y, m === 1 ? 11 : m - 2, 1)).toISOString().slice(0, 10); return { from: at(s), to: at(`${today.slice(0, 7)}-01`) }; }
  if (p === "30" || p === "90") return { from: new Date(Date.now() - Number(p) * 86400e3).toISOString(), to: null };
  return { from: null, to: null };
}

export default async function GiftcardPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ p?: string; topup?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f]{32}$/.test(slug)) notFound();
  const db = createServiceClient();
  const { data: a } = await db.from("giftcard_accounts").select("id, organisation_id, name, slug, gan_last4, balance_cents, balance_at, synced_at, sync_error, active, monthly_email, auto_topup, auto_threshold_cents, auto_amount_cents, card_brand, card_last4").eq("slug", slug).maybeSingle();
  if (!a || !a.active) notFound();
  const { data: org } = await db.from("organisations").select("id, name, timezone, logo_url, brand_colour, contact_email, contact_phone").eq("id", a.organisation_id).single();
  if (!org) notFound();
  const account = a as unknown as GcAccount;
  const viewer = await currentViewer(db, account);
  const brand = (org.brand_colour as string | null) || "#6028EC";
  if (!viewer) return <GiftcardSignIn slug={slug} accountName={a.name as string} orgName={org.name as string} logoUrl={org.logo_url as string | null} brand={brand} last4={a.gan_last4 as string | null} />;

  let note: string | null = null;
  if (sp.topup) {
    const { confirmTopupReturn } = await import("@/lib/giftcards/topup");
    const r = await confirmTopupReturn(db, org.id as string, sp.topup).catch(() => null);
    note = r === "loaded" || r === "already loaded" ? "Thanks — your top-up has been added to the card." : r?.startsWith("paid but not loaded") ? "Thanks — we've got your payment. It'll show on the card shortly." : null;
  }
  // fresh figures when someone opens the page (quick; the nightly sync does the rest)
  if (!a.synced_at || Date.now() - Date.parse(a.synced_at as string) > 15 * 60e3) {
    const { syncAccount } = await import("@/lib/giftcards/square");
    await syncAccount(db, org.id as string, a.id as string, { deadlineMs: 8_000 }).catch(() => null);
  }
  const { data: fresh } = await db.from("giftcard_accounts").select("balance_cents, balance_at, synced_at").eq("id", a.id).single();

  const period: Period = (sp.p && sp.p in PERIODS ? sp.p : "month") as Period;
  const tz = (org.timezone as string) || "Australia/Sydney";
  const range = periodRange(period, tz);
  const all = await usesFor(db, a.id as string);
  const inRange = all.uses.filter((u) => (!range.from || u.at >= range.from) && (!range.to || u.at < range.to));
  const r = report(inRange, all.names, tz, all.uses);
  const { data: tops } = await db.from("giftcard_topups").select("amount_cents, status, auto, created_at").eq("account_id", a.id).order("created_at", { ascending: false }).limit(5);

  return (
    <GiftcardDashboard
      slug={slug} staffView={viewer.staff} viewerName={viewer.name} note={note} needsDetails={!!viewer.needsDetails}
      account={{ name: a.name as string, last4: a.gan_last4 as string | null, balance: fresh?.balance_cents != null ? Number(fresh.balance_cents) / 100 : null, balanceAt: (fresh?.balance_at as string | null) ?? null,
        monthlyEmail: !!a.monthly_email, auto: { enabled: !!a.auto_topup, below: a.auto_threshold_cents != null ? Number(a.auto_threshold_cents) / 100 : 50, add: a.auto_amount_cents != null ? Number(a.auto_amount_cents) / 100 : 200 },
        card: a.card_last4 ? { brand: a.card_brand as string | null, last4: a.card_last4 as string } : null }}
      org={{ name: org.name as string, logoUrl: org.logo_url as string | null, brand, tz, contact: (org.contact_email as string | null) ?? (org.contact_phone as string | null) }}
      period={period} periods={PERIODS} report={r}
      names={rawNames(all.uses).map((n) => ({ ...n, person: all.names.get(n.raw.toLowerCase()) ?? null }))}
      uses={inRange.slice(0, 300)} people={[...new Set(r.people.map((p) => p.person).concat([...all.names.values()].filter(Boolean)))].sort()}
      topups={(tops ?? []).map((t) => ({ amount: Number(t.amount_cents) / 100, status: t.status as string, auto: !!t.auto, at: t.created_at as string }))}
    />
  );
}
