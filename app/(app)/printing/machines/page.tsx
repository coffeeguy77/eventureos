import { requireOrg } from "@/lib/context";
import { PageHeader } from "@/components/ui/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MachinesAdmin, type MachineRow, type SliceRow } from "@/components/signage/machines-admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "3D printers" };

/** Printing → 3D printers: the Prusa MK4 and the four-colour Bambu Lab X1 Carbon, their slicer profiles and real-print checks. */
export default async function MachinesPage() {
  const { supabase, org } = await requireOrg();
  const [{ data: machines, error }, { data: slices }] = await Promise.all([
    supabase.from("sg_machines").select("id, slug, name, slicer, printer_profile, colours, bed_x_mm, bed_y_mm, bed_z_mm, materials, qualities, validated, visible").eq("organisation_id", org.id).order("position"),
    supabase.from("sg_slices").select("id, machine_slug, material, quality, infill_pct, colours, status, print_seconds, grams, actual_seconds, actual_grams, error, created_at").eq("organisation_id", org.id).order("created_at", { ascending: false }).limit(60),
  ]);
  if (error) return <Card className="p-6 text-[0.875rem] text-ink-muted">3D printers need their database update first (0135_signage_catalogue.sql).</Card>;
  const configured = !!(process.env.SIGNAGE_SLICER_URL && process.env.SIGNAGE_SLICER_KEY);
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Printing" title="3D printers"
        subtitle="Customers' models are sliced with these settings for an accurate price. Machine time and filament prices are in Prices. Quotes stay estimates until a printer's results are checked against real prints."
        actions={<><ButtonLink href="/printing/prices?g=3D+printing">3D prices</ButtonLink><ButtonLink href="/printing/catalogue">Catalogue</ButtonLink></>} />
      {!configured && <Card className="border-amber-200 bg-amber-50 p-4 text-[0.875rem] text-amber-900">The slicing service isn&rsquo;t connected yet (SIGNAGE_SLICER_URL and SIGNAGE_SLICER_KEY). Until it is, 3D jobs come through as &ldquo;we&rsquo;ll quote you&rdquo; with the customer&rsquo;s model attached.</Card>}
      <MachinesAdmin machines={(machines ?? []) as MachineRow[]} slices={(slices ?? []) as SliceRow[]} />
    </div>
  );
}
