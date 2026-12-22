import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { requireOrg } from "@/lib/context";
import { Card, CardHeader, EmptyState } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { NOTICES_MIN, vNum } from "@/lib/nerdherd/notices";

export const dynamic = "force-dynamic";

/** Every connected site: open it to manage its scheduled notice bar. */
export default async function NoticesPage() {
  const { supabase, org } = await requireOrg();
  const { data: conns } = await supabase
    .from("website_connectors")
    .select("website_id, connector_version, websites(id, domain, status, customers(name))")
    .eq("organisation_id", org.id)
    .limit(2000);
  type C = { website_id: string; connector_version: string | null; websites: { id: string; domain: string; status: string; customers: { name: string } | null } | null };
  const list = ((conns ?? []) as unknown as C[]).filter((c) => c.websites).sort((a, b) => a.websites!.domain.localeCompare(b.websites!.domain));

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden">
        <CardHeader title="Site notices" subtitle="A scheduled announcement bar for any connected site — a holiday-closure message, Anzac Day, Remembrance Day and more. Each notice turns itself on and off between the dates you set." />
        {list.length ? (
          <div className="divide-y divide-line border-t border-line">
            {list.map((x) => {
              const w = x.websites!;
              const old = vNum(x.connector_version ?? "0") < vNum(NOTICES_MIN);
              return (
                <Link key={x.website_id} href={`/nerd-herd/notices/${x.website_id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-canvas">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.8438rem] font-medium text-ink">{w.domain}</span>
                    <span className="block truncate text-[0.7188rem] text-ink-muted">{w.customers?.name ?? "No client"}</span>
                  </span>
                  {old ? <Badge tone="amber">Connector {x.connector_version ?? "?"}</Badge> : <Badge tone="brand">Ready</Badge>}
                  <ChevronRight className="h-4 w-4 text-ink-faint" />
                </Link>
              );
            })}
          </div>
        ) : <div className="border-t border-line"><EmptyState title="No connected sites">Connect a WordPress site with the Web Culture Connector from Websites → the site → WordPress command ops.</EmptyState></div>}
      </Card>
    </div>
  );
}
