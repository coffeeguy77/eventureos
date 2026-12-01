import { requireOrg } from "@/lib/context";
import { loadCatalogue } from "@/lib/signage/server";
import { readSignage } from "@/lib/signage/catalogue";
import { PageHeader } from "@/components/ui/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CatalogueAdmin, SetupCatalogue, ShowroomSettings } from "@/components/signage/catalogue-admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Signage catalogue" };

/** Printing → Catalogue: what the signage showroom sells, switched on/off at every level. */
export default async function CataloguePage() {
  const { supabase, org } = await requireOrg();
  let cat: Awaited<ReturnType<typeof loadCatalogue>> | null = null, problem: string | null = null;
  try { cat = await loadCatalogue(org.id, supabase); } catch (e) { problem = e instanceof Error ? e.message : String(e); }
  const s = readSignage(org.settings);
  const showroom = `/signage/${org.slug}`;
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Printing" title="Signage catalogue"
        subtitle="Everything the signage showroom sells. Switch off a category, subcategory, product or option and it disappears from the website, menus, search and quotes straight away."
        actions={<><ButtonLink href="/printing/prices">Prices</ButtonLink><ButtonLink href="/printing/machines">3D printers</ButtonLink><ButtonLink href={showroom} target="_blank">{s.enabled ? "View showroom" : "Preview showroom"}</ButtonLink></>} />
      {problem ? <Card className="p-5 text-[0.875rem] text-ink-muted">{problem}</Card> : (
        <>
          <ShowroomSettings s={s} />
          {!cat!.categories.length ? <SetupCatalogue /> : <CatalogueAdmin cat={cat!} orgId={org.id} />}
        </>
      )}
    </div>
  );
}
