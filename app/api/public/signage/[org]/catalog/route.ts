import { showroom } from "@/lib/signage/server";
import { fromPrice, priceUnit } from "@/lib/signage/catalogue";
import { json, preflight } from "@/lib/signage/api";

export const dynamic = "force-dynamic";
export const OPTIONS = async (req: Request, { params }: { params: Promise<{ org: string }> }) => preflight(req, (await params).org);

/** Public: the visible catalogue (categories → subcategories → products) with "from" prices from checked prices only. */
export async function GET(req: Request, { params }: { params: Promise<{ org: string }> }) {
  const { org } = await params;
  const sr = await showroom(org).catch(() => null);
  if (!sr) return json(req, org, { ok: false, error: "Not available" }, 404);
  const { cat, book } = sr;
  return json(req, org, {
    ok: true, business: sr.org.name, priceBook: sr.number,
    categories: cat.categories.map((c) => ({
      slug: c.slug, name: c.name, blurb: c.blurb, icon: c.icon, photo_url: c.photo_url,
      subcategories: cat.subs.filter((s) => s.category_id === c.id).map((s) => ({ slug: s.slug, name: s.name })),
      products: cat.products.filter((p) => p.category_id === c.id).map((p) => ({ slug: p.slug, name: p.name, blurb: p.blurb, icon: p.icon, photo_url: p.photo_url, subcategory: cat.subs.find((s) => s.id === p.subcategory_id)?.slug ?? null, mode: p.quote_mode, from_cents: fromPrice(p, book), unit: priceUnit(p, book) })),
    })),
  });
}
