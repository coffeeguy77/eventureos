import Link from "next/link";
import { Download } from "lucide-react";
import { requireOrg } from "@/lib/context";
import { PageHeader } from "@/components/ui/page-header";
import { Card, EmptyState } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import { GuideTable, GuideImport } from "@/components/printing/price-list";
import type { GuideRow } from "../price-actions";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign price guide" };

const VIEWS = [
  { key: "all", label: "All" }, { key: "review", label: "To check" }, { key: "flagged", label: "Flagged" }, { key: "live", label: "Shown to customers" },
] as const;

/** The sign price guide: every priced item, what it's per, and whether it's been checked. Used when quoting print jobs. */
export default async function PriceListPage({ searchParams }: { searchParams: Promise<{ c?: string; v?: string; q?: string }> }) {
  const { supabase, org } = await requireOrg();
  const sp = await searchParams;
  const { data: all, error } = await supabase.from("print_price_items").select("category, reviewed, enabled, flag").eq("organisation_id", org.id).limit(5000);
  const counts = new Map<string, number>();
  for (const r of (all ?? []) as { category: string }[]) counts.set(r.category, (counts.get(r.category) ?? 0) + 1);
  const cats = [...counts.keys()].sort();
  const cat = sp.c && counts.has(sp.c) ? sp.c : null;
  const view = VIEWS.find((x) => x.key === sp.v) ?? VIEWS[0];
  let q = supabase.from("print_price_items").select("id, ref, category, product, variant, unit, price_cents, minimum_cents, reviewed, enabled, flag, price_2023_cents, cost_cents, source_page").eq("organisation_id", org.id).order("category").order("position").limit(600);
  if (cat) q = q.eq("category", cat);
  if (view.key === "review") q = q.eq("reviewed", false);
  if (view.key === "flagged") q = q.not("flag", "is", null);
  if (view.key === "live") q = q.eq("enabled", true);
  const s = (sp.q ?? "").trim().replace(/[%_,()*]/g, " ");
  for (const w of s.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 5)) q = q.or(`product.ilike.%${w}%,variant.ilike.%${w}%,ref.ilike.%${w}%`);
  const { data } = error ? { data: [] } : await q;
  const rows = (data ?? []) as (GuideRow & { price_2023_cents: number | null; cost_cents: number | null; source_page: number | null })[];
  const total = (all ?? []).length, checked = ((all ?? []) as { reviewed: boolean }[]).filter((r) => r.reviewed).length;
  const href = (p: Record<string, string | null>) => { const u = new URLSearchParams(); const m = { c: cat, v: view.key === "all" ? null : view.key, q: s || null, ...p }; for (const [k, v] of Object.entries(m)) if (v) u.set(k, v); return `/printing/price-list${u.size ? `?${u}` : ""}`; };
  return (
    <div>
      <PageHeader eyebrow={<Link href="/printing" className="hover:underline">Printing</Link>} title="Sign price guide"
        subtitle={error ? "Needs its database update first." : total ? `${total} prices · ${checked} checked. Prices are ex GST. Nothing is shown to customers until it's checked and switched on.` : "Import the price guide to start."}
        actions={total ? <ButtonLink href="/printing/price-list/export"><Download className="h-4 w-4" />Export CSV</ButtonLink> : undefined} />
      {error ? <Card className="p-6 text-[0.875rem] text-ink-muted">Run <span className="font-mono">supabase/migrations/0134_print_price_guide.sql</span> in Supabase, then refresh.</Card>
        : !total ? <Card className="p-6"><GuideImport /></Card>
        : <>
          <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto">
            <Link href={href({ c: null })} className={cn("shrink-0 rounded-full px-3 py-1.5 text-[0.7812rem] font-medium", !cat ? "bg-ink text-surface" : "bg-surface text-ink-muted ring-1 ring-line hover:text-ink")}>All categories</Link>
            {cats.map((c) => <Link key={c} href={href({ c })} className={cn("shrink-0 rounded-full px-3 py-1.5 text-[0.7812rem] font-medium", cat === c ? "bg-ink text-surface" : "bg-surface text-ink-muted ring-1 ring-line hover:text-ink")}>{c} <span className="opacity-60">{counts.get(c)}</span></Link>)}
          </div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {VIEWS.map((v) => <Link key={v.key} href={href({ v: v.key === "all" ? null : v.key })} className={cn("rounded-lg px-3 py-1.5 text-[0.8125rem] font-medium", v.key === view.key ? "bg-brand-50 text-brand-700 ring-1 ring-brand-200" : "text-ink-muted hover:text-ink")}>{v.label}</Link>)}
            <form className="ml-auto w-full sm:w-72">{cat && <input type="hidden" name="c" value={cat} />}{view.key !== "all" && <input type="hidden" name="v" value={view.key} />}<input name="q" defaultValue={s} placeholder="Search products, sizes, refs" className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-[0.875rem] text-ink" /></form>
          </div>
          {rows.length ? <GuideTable rows={rows} /> : <Card><EmptyState title="Nothing here">Try another category or search.</EmptyState></Card>}
          <div className="mt-6"><GuideImport compact /></div>
        </>}
    </div>
  );
}
