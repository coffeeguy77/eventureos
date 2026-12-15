import { notFound } from "next/navigation";
import { requireOrg } from "@/lib/context";
import { createServiceClient } from "@/lib/integrations/runtime";
import { appBaseUrl } from "@/lib/integrations/registry";
import { PageHeader } from "@/components/ui/page-header";
import { GiftAccountTools } from "@/components/giftcards/office";
import { openGiftPortal } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Gift card account" };
const money = (c: number | null) => (c == null ? "—" : new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(c / 100));

export default async function GiftCardAccountPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { org } = await requireOrg();
  const db = createServiceClient();
  const { data: a } = await db.from("giftcard_accounts").select("id, name, slug, gan_last4, balance_cents, synced_at, sync_error, active, monthly_email, notes, auto_topup, auto_threshold_cents, auto_amount_cents, card_last4").eq("id", id).eq("organisation_id", org.id).maybeSingle();
  if (!a) notFound();
  const [{ data: contacts }, { data: tops }] = await Promise.all([
    db.from("giftcard_contacts").select("id, name, phone, email, last_seen_at").eq("account_id", id).eq("active", true).order("created_at"),
    db.from("giftcard_topups").select("amount_cents, status, auto, error, created_at, by_name").eq("account_id", id).order("created_at", { ascending: false }).limit(10),
  ]);
  return (
    <>
      <PageHeader eyebrow="Gift card accounts" title={a.name as string} subtitle={`Card •••• ${a.gan_last4 ?? "—"} · balance ${money(a.balance_cents as number | null)}${a.synced_at ? ` · updated ${new Date(a.synced_at as string).toLocaleString("en-AU", { timeZone: org.timezone || "Australia/Sydney" })}` : ""}`}
        actions={<form action={openGiftPortal.bind(null, id)}><button className="h-10 rounded-lg bg-brand-600 px-4 text-[0.875rem] font-semibold text-white hover:bg-brand-700">See what they see</button></form>} />
      {a.sync_error && <p className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-[0.875rem] text-rose-900 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-100 dark:ring-rose-800">{a.sync_error as string}</p>}
      <GiftAccountTools id={id} orgName={org.name as string} link={`${appBaseUrl()}/giftcard/${a.slug}`} account={{ name: a.name as string, active: !!a.active, monthly_email: !!a.monthly_email, notes: a.notes as string | null }}
        contacts={(contacts ?? []) as { id: string; name: string; phone: string | null; email: string | null; last_seen_at: string | null }[]} />
      <div className="mt-5 rounded-2xl bg-surface p-5 ring-1 ring-line">
        <p className="text-[0.9375rem] font-semibold text-ink">Top-ups</p>
        <p className="mt-1 text-[0.8125rem] text-ink-muted">Automatic top-up: {a.auto_topup ? `on — add ${money(a.auto_amount_cents as number)} when below ${money(a.auto_threshold_cents as number)} (card •••• ${a.card_last4 ?? "—"})` : "off"}. Paid through your Stripe, then loaded onto the Square card (Square charges a 2.5% load fee).</p>
        <ul className="mt-2 grid gap-1 text-[0.875rem] text-ink">
          {(tops ?? []).length === 0 && <li className="text-ink-muted">None yet.</li>}
          {(tops ?? []).map((t, i) => <li key={i} className="flex flex-wrap justify-between gap-2"><span>{new Date(t.created_at as string).toLocaleString("en-AU")} · {t.auto ? "automatic" : (t.by_name as string) ?? "client"}</span><span>{money(t.amount_cents as number)} · {t.status as string}{t.error ? ` — ${t.error as string}` : ""}</span></li>)}
        </ul>
      </div>
    </>
  );
}
