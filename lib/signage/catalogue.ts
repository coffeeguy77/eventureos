/**
 * Signage catalogue (pure): the shapes the showroom, configurators and admin share, the showroom settings, what's
 * visible, and search. Everything customers see is built from these rows — nothing about products or prices is
 * written into the pages.
 */
import type { Engine, OptionDef, PriceBook, ProductDef, QuoteMode } from "./engines";

export interface SgCategory { id: string; slug: string; name: string; blurb: string | null; description: string | null; icon: string; photo_url: string | null; seo_title: string | null; seo_description: string | null; visible: boolean; position: number }
export interface SgSub { id: string; category_id: string; slug: string; name: string; blurb: string | null; icon: string; photo_url: string | null; visible: boolean; position: number }
export interface SgOption extends OptionDef { id: string; product_id: string; blurb: string | null; icon: string | null; photo_url: string | null; visible: boolean; position: number }
export interface SgProduct {
  id: string; category_id: string; subcategory_id: string | null; slug: string; name: string; blurb: string | null; description: string | null; icon: string; photo_url: string | null;
  engine: Engine; quote_mode: QuoteMode; config: Record<string, unknown>; keywords: string | null; seo_title: string | null; seo_description: string | null;
  legacy: { category: string; product: string }[]; turnaround: string | null; visible: boolean; position: number;
}
export interface Catalogue { categories: SgCategory[]; subs: SgSub[]; products: SgProduct[]; options: SgOption[] }

export interface SignageSettings {
  /** the showroom is on (customers can see /signage) */ enabled: boolean;
  heroTitle: string | null; heroAccent: string | null; intro: string | null;
  /** ± range shown for estimates when the data has no range of its own */ estimatePct: number;
  /** a short local section under the grid */ localTitle: string | null; localText: string | null;
  /** other sites allowed to use the quote API (e.g. a LeadPages signage site) */ origins: string[];
}
export const DEFAULT_SIGNAGE: SignageSettings = { enabled: false, heroTitle: null, heroAccent: null, intro: null, estimatePct: 15, localTitle: null, localText: null, origins: [] };

const str = (v: unknown, n: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, n) : null);
export function readSignage(settings: unknown): SignageSettings {
  const s = ((settings && typeof settings === "object" ? (settings as Record<string, unknown>).signage : null) ?? {}) as Record<string, unknown>;
  const pct = Number(s.estimatePct);
  return {
    enabled: s.enabled === true,
    heroTitle: str(s.heroTitle, 80), heroAccent: str(s.heroAccent, 80), intro: str(s.intro, 600),
    estimatePct: Number.isFinite(pct) && pct >= 0 && pct <= 50 ? pct : 15,
    localTitle: str(s.localTitle, 120), localText: str(s.localText, 1200),
    origins: Array.isArray(s.origins) ? s.origins.filter((x): x is string => typeof x === "string" && /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(x)).slice(0, 10) : [],
  };
}

/** Only what customers may see: a hidden category hides its subcategories and products; a hidden subcategory hides its products. */
export function visibleCatalogue(c: Catalogue): Catalogue {
  const cats = c.categories.filter((x) => x.visible).sort(byPos);
  const catIds = new Set(cats.map((x) => x.id));
  const subs = c.subs.filter((x) => x.visible && catIds.has(x.category_id)).sort(byPos);
  const hiddenSubs = new Set(c.subs.filter((x) => !x.visible).map((x) => x.id));
  const products = c.products.filter((p) => p.visible && catIds.has(p.category_id) && !(p.subcategory_id && hiddenSubs.has(p.subcategory_id))).sort(byPos);
  const prodIds = new Set(products.map((p) => p.id));
  // categories with nothing left to show are hidden too (no empty pages)
  const withProducts = new Set(products.map((p) => p.category_id));
  return { categories: cats.filter((x) => withProducts.has(x.id)), subs, products, options: c.options.filter((o) => o.visible && prodIds.has(o.product_id)).sort(byPos) };
}
const byPos = (a: { position: number; name?: string }, b: { position: number; name?: string }) => a.position - b.position || String(a.name ?? "").localeCompare(String(b.name ?? ""));

/** The engine's view of a product (its visible options). */
export function productDef(p: SgProduct, options: SgOption[]): ProductDef {
  return { name: p.name, engine: p.engine, quote_mode: p.quote_mode, config: p.config as ProductDef["config"], options: options.filter((o) => o.product_id === p.id) };
}

/** Search: every word must match a product's name, blurb, keywords, subcategory or category. */
export function searchCatalogue(c: Catalogue, q: string) {
  const words = q.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w.length > 1).slice(0, 6);
  if (!words.length) return [];
  const cat = new Map(c.categories.map((x) => [x.id, x]));
  const sub = new Map(c.subs.map((x) => [x.id, x]));
  return c.products.map((p) => {
    const hay = [p.name, p.blurb, p.keywords, sub.get(p.subcategory_id ?? "")?.name, cat.get(p.category_id)?.name, cat.get(p.category_id)?.blurb].join(" ").toLowerCase();
    const score = words.every((w) => hay.includes(w.replace(/s$/, ""))) ? words.reduce((a, w) => a + (p.name.toLowerCase().includes(w.replace(/s$/, "")) ? 2 : 1), 0) : 0;
    return { p, score, category: cat.get(p.category_id)! };
  }).filter((x) => x.score > 0 && x.category).sort((a, b) => b.score - a.score).slice(0, 24);
}

/** Price rows as the engines read them. */
export function toBook(rows: { key: string; label: string; unit: string; variant: string | null; retail_cents: number | null; minimum_cents: number | null; reviewed: boolean; meta: Record<string, unknown> | null }[]): PriceBook {
  return new Map(rows.map((r) => [r.key, { key: r.key, label: r.label, unit: r.unit, variant: r.variant, retail_cents: r.retail_cents, minimum_cents: r.minimum_cents, reviewed: r.reviewed, meta: r.meta ?? {} }]));
}

/** "From $X" for a product card, from checked prices only (null when it can't be priced from the data alone). */
export function fromPrice(p: SgProduct, book: PriceBook): number | null {
  if (p.quote_mode === "manual" || p.engine === "manual") return null;
  const cfg = p.config as { items?: { category: string; product: string }[] };
  if (p.engine === "roll") { const r = book.get("roll:print_lm"); return r?.reviewed && r.retail_cents != null ? r.retail_cents : null; }
  if (!cfg.items?.length) return null;
  let min: number | null = null;
  for (const r of book.values()) {
    if (!r.reviewed || r.retail_cents == null || /job example/i.test(r.unit)) continue;
    if (!cfg.items.some((i) => i.category === r.meta.category && i.product === r.meta.product)) continue;
    if (min == null || r.retail_cents < min) min = r.retail_cents;
  }
  return min;
}
export const priceUnit = (p: SgProduct, book: PriceBook) => {
  if (p.engine === "roll") return "per lineal m";
  const cfg = p.config as { items?: { category: string; product: string }[] };
  const r = [...book.values()].find((x) => cfg.items?.some((i) => i.category === x.meta.category && i.product === x.meta.product));
  if (!r) return "";
  const u = r.unit.replace(/^package component$/, "part").replace(/^m2$/, "m²");
  return /^per\b/i.test(u) || /\bonly$/i.test(u) ? u : `per ${u}`;   // "per print", "transfer only" already read right
};
