/**
 * What a product's configurator shows (pure): built from the catalogue and the published price book, so the
 * browser never needs the price list itself — only the choices. Shared by the showroom pages and the public API
 * (the LeadPages signage site renders the same form from the API).
 */
import { packageComponents, tieredChoices, type PriceBook, type TieredConfig } from "./engines";
import type { Catalogue, SgProduct } from "./catalogue";

export interface FormMachine { slug: string; name: string; colours: number; bed: [number, number, number]; materials: { slug: string; name: string }[]; qualities: { slug: string; name: string }[]; validated: boolean }
export interface ProductForm {
  slug: string; name: string; engine: SgProduct["engine"]; mode: SgProduct["quote_mode"];
  size: boolean;                                      // asks for width × height (mm)
  qtyLabel: string;
  dims: { label: string; values: string[] }[];        // tiered / area choices
  components: string[];                               // package parts to tick
  options: { kind: string; slug: string; name: string; blurb: string | null; icon: string | null; photo_url: string | null; is_default: boolean; extra: boolean }[];
  siblings: { slug: string; name: string; blurb: string | null; icon: string; photo_url: string | null }[]; // other products in the same subcategory/category with the same engine (the "material" cards)
  machines: FormMachine[];
  turnaround: string | null;
}

export function productForm(p: SgProduct, cat: Catalogue, book: PriceBook, machines: FormMachine[] = []): ProductForm {
  const cfg = p.config as Partial<TieredConfig> & { machines?: string[] };
  const dims = p.engine === "tiered" && cfg.items ? tieredChoices(cfg as TieredConfig, book)
    : p.engine === "area" && cfg.items ? [{ label: cfg.dims?.[0] ?? "Material", values: [...new Set([...book.values()].filter((r) => cfg.items!.some((i) => i.category === r.meta.category && i.product === r.meta.product)).map((r) => (r.variant ?? "").split("|")[0].trim()).filter(Boolean))] }]
    : [];
  const siblings = cat.products.filter((x) => x.id !== p.id && x.category_id === p.category_id && x.engine === p.engine && p.engine === "roll")
    .map((x) => ({ slug: x.slug, name: x.name, blurb: x.blurb, icon: x.icon, photo_url: x.photo_url }));
  return {
    slug: p.slug, name: p.name, engine: p.engine, mode: p.quote_mode,
    size: p.engine === "roll" || p.engine === "area" || p.engine === "manual",
    qtyLabel: (cfg as { qtyLabel?: string }).qtyLabel ?? (p.engine === "print3d" ? "copies" : "quantity"),
    dims, components: p.engine === "package" ? packageComponents(p.config as never, book).map((c) => c.name) : [],
    options: cat.options.filter((o) => o.product_id === p.id).map((o) => ({ kind: o.kind, slug: o.slug, name: o.name, blurb: o.blurb, icon: o.icon, photo_url: o.photo_url, is_default: !!o.is_default, extra: !!o.price_key })),
    siblings,
    machines: p.engine === "print3d" ? machines.filter((m) => !cfg.machines || cfg.machines.includes(m.slug)) : [],
    turnaround: p.turnaround,
  };
}
