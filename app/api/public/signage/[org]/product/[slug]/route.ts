import { formMachines, loadMachines, showroom } from "@/lib/signage/server";
import { productForm } from "@/lib/signage/form";
import { json, preflight } from "@/lib/signage/api";

export const dynamic = "force-dynamic";
export const OPTIONS = async (req: Request, { params }: { params: Promise<{ org: string }> }) => preflight(req, (await params).org);

/** Public: one product's configurator (choices only — never the price list). */
export async function GET(req: Request, { params }: { params: Promise<{ org: string; slug: string }> }) {
  const { org, slug } = await params;
  const sr = await showroom(org).catch(() => null);
  const p = sr?.cat.products.find((x) => x.slug === slug);
  if (!sr || !p) return json(req, org, { ok: false, error: "Not available" }, 404);
  const machines = p.engine === "print3d" ? formMachines(await loadMachines(sr.org.id)) : [];
  return json(req, org, { ok: true, form: productForm(p, sr.cat, sr.book, machines) });
}
