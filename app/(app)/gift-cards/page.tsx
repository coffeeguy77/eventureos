import Link from "next/link";
import { requireOrg } from "@/lib/context";
import { createServiceClient } from "@/lib/integrations/runtime";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { AddGiftAccount } from "@/components/giftcards/office";
import { openGiftPortal } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Gift card accounts" };
const money = (c: number | null) => (c == null ? "—" : new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(c / 100));

/** Clients who keep a Square gift card topped up for their staff — each gets their own page with every use. */
export default async function GiftCardsPage() {
  const { org } = await requireOrg();
  const db = createServiceClient();
  const { data: accts, error } = await db.from("giftcard_accounts").select("id, name, gan_last4, balance_cents, synced_at, sync_error, active, auto_topup").eq("organisation_id", org.id).order("name");
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const ids = (accts ?? []).map((a) => a.id as string);
  const { data: uses } = ids.length ? await db.from("giftcard_uses").select("account_id, amount_cents").in("account_id", ids).lt("amount_cents", 0).gte("at", monthStart.toISOString()).limit(5000) : { data: [] };
  const spent = new Map<string, { n: number; c: number }>();
  for (const u of (uses ?? []) as { account_id: string; amount_cents: number }[]) { const s = spent.get(u.account_id) ?? { n: 0, c: 0 }; s.n++; s.c += -u.amount_cents; spent.set(u.account_id, s); }
  return (
    <>
      <PageHeader eyebrow="Shop & wholesale" title="Gift card accounts" subtitle="Clients who top up a Square gift card for their team — each gets a page showing every use, who's using it, and top-ups." />
      {error ? <Card className="p-5 text-[0.875rem] text-ink">Gift card accounts need a database update (migration 0158).</Card> : (
        <div className="grid gap-4">
          <AddGiftAccount />
          {(accts ?? []).length === 0 && <Card className="p-5 text-[0.9375rem] text-ink-muted">No client cards yet.</Card>}
          {(accts ?? []).map((a) => {
            const s = spent.get(a.id as string);
            return (
              <Card key={a.id as string} className="flex flex-wrap items-center justify-between gap-3 p-5">
                <Link href={`/gift-cards/${a.id}`} className="min-w-0 hover:underline">
                  <p className="text-[1.0625rem] font-semibold text-ink">{a.name as string}{!a.active && <span className="ml-2 text-[0.8125rem] font-normal text-ink-muted">(off)</span>}</p>
                  <p className="text-[0.875rem] text-ink-muted">Card •••• {(a.gan_last4 as string) ?? "—"} · balance {money(a.balance_cents as number | null)} · this month {s ? `${s.n} uses, ${money(s.c)}` : "no uses"}{a.auto_topup ? " · auto top-up on" : ""}</p>
                  {a.sync_error && <p className="text-[0.8125rem] text-rose-700 dark:text-rose-300">{a.sync_error as string}</p>}
                </Link>
                <form action={openGiftPortal.bind(null, a.id as string)}><button className="h-10 rounded-lg px-4 text-[0.875rem] font-semibold text-ink ring-1 ring-line hover:ring-brand-400">See what they see</button></form>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
