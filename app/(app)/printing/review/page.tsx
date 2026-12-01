import { requireOrg } from "@/lib/context";
import { fmtDate } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ReviewAdmin, type ReviewRow } from "@/components/signage/review-admin";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // the research can take a few minutes
export const metadata = { title: "Annual price review" };

/** Printing → Annual price review: research what's changed, approve the changes you agree with, then publish. */
export default async function ReviewPage() {
  const { supabase, org } = await requireOrg();
  const { data, error } = await supabase.from("sg_reviews").select("id, status, summary, findings, proposals, version_id, created_at, decided_at").eq("organisation_id", org.id).order("created_at", { ascending: false }).limit(10);
  if (error) return <Card className="p-6 text-[0.875rem] text-ink-muted">The price review needs its database update first (0135_signage_catalogue.sql).</Card>;
  const rows = (data ?? []) as ReviewRow[];
  const last = rows[0];
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Printing" title="Annual price review"
        subtitle={<>Researches changes in material costs, wages, energy, freight and what others charge, with sources, and suggests new prices. Nothing changes until you approve it — and approved changes go into a draft price book you publish in Prices.{last ? <> Last run {fmtDate(last.created_at.slice(0, 10), "short")}.</> : null}</>}
        actions={<ButtonLink href="/printing/prices">Prices</ButtonLink>} />
      <ReviewAdmin reviews={rows} aiReady={!!process.env.ANTHROPIC_API_KEY} />
    </div>
  );
}
