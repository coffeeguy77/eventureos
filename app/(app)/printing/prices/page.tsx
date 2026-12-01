import { requireOrg } from "@/lib/context";
import { fmtDate } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PricesAdmin, type PriceRow } from "@/components/signage/prices-admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Signage prices" };

/** Printing → Prices: the published price book customers are quoted from, and the draft you're working on. */
export default async function PricesPage({ searchParams }: { searchParams: Promise<{ v?: string; g?: string; q?: string; show?: string }> }) {
  const { supabase, org } = await requireOrg();
  const sp = await searchParams;
  const { data: versions, error } = await supabase.from("sg_price_versions").select("id, number, status, source, note, published_at, created_at").eq("organisation_id", org.id).order("number", { ascending: false });
  if (error) return <Card className="p-6 text-[0.875rem] text-ink-muted">Prices need their database update first (0135_signage_catalogue.sql).</Card>;
  const list = (versions ?? []) as { id: string; number: number; status: string; source: string; note: string | null; published_at: string | null; created_at: string }[];
  const live = list.find((v) => v.status === "published") ?? null, draft = list.find((v) => v.status === "draft" || v.status === "proposed") ?? null;
  const current = list.find((v) => v.id === sp.v) ?? draft ?? live;
  let rows: PriceRow[] = [];
  if (current) {
    for (let from = 0; ; from += 1000) {
      const { data } = await supabase.from("sg_prices").select("id, key, label, grp, variant, unit, supplier_cost_cents, labour_rate_cents, margin_pct, retail_cents, minimum_cents, reviewed, meta").eq("version_id", current.id).order("grp").order("key").range(from, from + 999);
      rows.push(...((data ?? []) as PriceRow[]));
      if (!data || data.length < 1000) break;
    }
  }
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Printing" title="Signage prices"
        subtitle={live ? <>Customers are quoted from price book {live.number}, published {live.published_at ? fmtDate(live.published_at.slice(0, 10), "short") : ""}. Only prices marked checked are ever quoted.</> : "No price book is published yet."}
        actions={<><ButtonLink href="/printing/catalogue">Catalogue</ButtonLink><ButtonLink href="/printing/review">Annual price review</ButtonLink></>} />
      <PricesAdmin versions={list} current={current} rows={rows} filter={{ g: sp.g ?? "", q: sp.q ?? "", show: sp.show ?? "" }} />
    </div>
  );
}
