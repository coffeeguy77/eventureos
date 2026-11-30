import Link from "next/link";
import { headers } from "next/headers";
import { ArrowLeft } from "lucide-react";
import { requireOrg } from "@/lib/context";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { ProspectsWorkspace, type CampaignRow } from "@/components/sales/prospects";
import { readCalc, type Prospect, type ProspectContact } from "@/lib/sales/prospects";

export const dynamic = "force-dynamic";
export const metadata = { title: "Buyer prospects · Business Sales" };

/** Buyer prospecting: roasters and café/hospitality groups who might buy the roastery, their contacts and the EOI drafts. */
export default async function ProspectsPage() {
  const { supabase, org } = await requireOrg();
  const all = async <T,>(q: (a: number, b: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>) => {
    const out: T[] = [];
    for (let a = 0; ; a += 1000) { const { data, error } = await q(a, a + 999); if (error) throw new Error(error.message); out.push(...(data ?? [])); if (!data || data.length < 1000) break; }
    return out;
  };
  let rows: Omit<Prospect, "contacts">[] = [], contacts: (ProspectContact & { prospect_id: string })[] = [];
  try {
    [rows, contacts] = await Promise.all([
      all<Omit<Prospect, "contacts">>((a, b) => supabase.from("sale_prospects").select("id, name, legal_name, abn, parent_company, website, email, phone, head_office, state, region, in_roaster_pass, in_cafe_pass, kind, classifications, rationale, roaster, cafe, estimate, suitability, high_priority, confidence, needs_research, status, sources, notes, researched_at").eq("organisation_id", org.id).order("name").range(a, b)),
      all<ProspectContact & { prospect_id: string }>((a, b) => supabase.from("sale_prospect_contacts").select("id, prospect_id, name, role, email, phone, source_url, verified, basis, unsubscribed_at, notes").eq("organisation_id", org.id).order("created_at").range(a, b)),
    ]);
  } catch (e) {
    return <Card className="p-6 text-[0.875rem] text-ink-muted">{/sale_prospect/.test((e as Error).message) ? <>Buyer prospects needs a database update first: run <span className="font-mono">supabase/migrations/0125_sale_prospects.sql</span> in Supabase, then refresh.</> : (e as Error).message}</Card>;
  }
  const [{ data: set }, { data: camps }, { data: listing }] = await Promise.all([
    supabase.from("sale_research_settings").select("states, calculator").eq("organisation_id", org.id).maybeSingle(),
    supabase.from("sale_campaigns").select("key, subject, body, sender_name, sender_details, status").eq("organisation_id", org.id),
    supabase.from("sale_listings").select("id").eq("organisation_id", org.id).ilike("title", "%roast%").order("created_at").limit(1).maybeSingle(),
  ]);
  const byP = new Map<string, ProspectContact[]>();
  for (const c of contacts) (byP.get(c.prospect_id) ?? byP.set(c.prospect_id, []).get(c.prospect_id)!).push(c);
  const prospects: Prospect[] = rows.map((r) => ({ ...r, sources: Array.isArray(r.sources) ? r.sources : [], contacts: byP.get(r.id) ?? [] }));
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host") ?? "www.eventureos.com.au"}`;
  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/business-sale" className="mb-3 inline-flex items-center gap-1.5 text-[0.8125rem] text-ink-muted hover:text-ink"><ArrowLeft className="h-4 w-4" />Business Sales</Link>
      <PageHeader title="Buyer prospects" subtitle="Coffee roasters and café or hospitality groups who might buy the roastery — one record per business, with published contacts and the two EOI campaigns." />
      <ProspectsWorkspace prospects={prospects} settings={{ states: (set?.states as string[] | undefined) ?? ["NSW", "ACT"], calculator: readCalc(set?.calculator ?? {}) }}
        campaigns={(camps ?? []) as CampaignRow[]} origin={origin} listingId={(listing?.id as string | undefined) ?? null} />
    </div>
  );
}
