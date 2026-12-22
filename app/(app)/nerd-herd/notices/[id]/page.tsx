import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { canManage, requireOrg } from "@/lib/context";
import { createServiceClient } from "@/lib/integrations/runtime";
import { callConnector } from "@/lib/nerdherd/connector";
import { seoConnection } from "@/lib/nerdherd/seo";
import { NOTICES_MIN, vNum, type NoticesData } from "@/lib/nerdherd/notices";
import { Card, CardHeader } from "@/components/ui/card";
import { NoticesEditor } from "@/components/nerdherd/notices-editor";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Manage the scheduled notice bar on one connected site. */
export default async function NoticesSitePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase, org, role } = await requireOrg();
  const { data: w } = await supabase.from("websites").select("id, domain, customers(name)").eq("id", id).eq("organisation_id", org.id).maybeSingle();
  if (!w) notFound();
  const site = w as unknown as { id: string; domain: string; customers: { name: string } | null };
  const { data: conn } = await supabase.from("website_connectors").select("site_url, connector_version").eq("website_id", id).maybeSingle();
  const version = (conn?.connector_version as string | null) ?? null;

  let data: NoticesData | null = null;
  let loadError: string | null = null;
  const outdated = !conn
    ? "Connect this site to the Web Culture Connector first (Websites → the site → WordPress command ops)."
    : vNum(version ?? "0") < vNum(NOTICES_MIN)
      ? `This site's connector is version ${version ?? "unknown"}; notices need ${NOTICES_MIN}. Sites update themselves within the hour — or run an update from the site's WordPress command ops.`
      : null;

  if (!outdated) {
    try {
      const db = createServiceClient();
      const c = await seoConnection(db, id);
      data = await callConnector<NoticesData>(c.url, c.key, "GET", "/notices", undefined, 25_000);
    } catch (e) {
      loadError = e instanceof Error ? e.message : "Couldn't reach the site.";
    }
  }

  return (
    <div className="space-y-5">
      <Link href="/nerd-herd/notices" className="inline-flex items-center gap-1 text-[0.7812rem] text-ink-muted hover:text-ink"><ArrowLeft className="h-3.5 w-3.5" />Notices</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="break-words text-[1.125rem] font-semibold text-ink">{site.domain}</h2>
          <p className="text-[0.8125rem] text-ink-muted">{site.customers?.name ?? "No client"} · scheduled notice bar</p>
        </div>
        <a href={conn?.site_url ?? `https://${site.domain}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[0.7812rem] text-ink-muted hover:text-ink">Visit <ExternalLink className="h-3.5 w-3.5" /></a>
      </div>

      {outdated ? (
        <Card><CardHeader title="Notices need a newer connector" subtitle={outdated} /></Card>
      ) : loadError ? (
        <Card><CardHeader title="Couldn't reach the site" subtitle={`${loadError} The site may be briefly unavailable — try again in a moment.`} /></Card>
      ) : data ? (
        <NoticesEditor websiteId={site.id} data={data} canManage={canManage(role)} />
      ) : null}
    </div>
  );
}
