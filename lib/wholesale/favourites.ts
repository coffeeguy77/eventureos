/**
 * Wholesale favourites — the ordering page's home tab. Made of: the business's default favourites (Products & prices),
 * the products the customer starred, and what they buy regularly (in 3+ orders over the last 6 months) — minus any
 * they removed. Pure, so it can be tested.
 */
export interface CustomerFavourites { add: string[]; hide: string[] }
const ids = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && /^[0-9a-f-]{36}$/i.test(x)))].slice(0, 200) : []);

export function readDefaultFavourites(settings: unknown): string[] {
  const w = (((settings ?? {}) as Record<string, unknown>).wholesale ?? {}) as Record<string, unknown>;
  return ids(w.default_favourites);
}
export function cleanFavourites(v: unknown): CustomerFavourites {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return { add: ids(o.add), hide: ids(o.hide) };
}
/** Products in at least `min` separate orders. */
export function regularProducts(orders: { lines: { product_id: string | null }[] }[], min = 3): string[] {
  const n = new Map<string, number>();
  for (const o of orders) for (const id of new Set(o.lines.map((l) => l.product_id).filter((x): x is string => !!x))) n.set(id, (n.get(id) ?? 0) + 1);
  return [...n.entries()].filter(([, k]) => k >= min).sort((a, b) => b[1] - a[1]).map(([id]) => id);
}
export function favouriteList(defaults: string[], mine: CustomerFavourites, regular: string[]): string[] {
  const hide = new Set(mine.hide);
  return [...new Set([...defaults, ...mine.add, ...regular])].filter((id) => !hide.has(id) || mine.add.includes(id));
}
/** Star or un-star a product. */
export function toggleFavourite(mine: CustomerFavourites, id: string, on: boolean): CustomerFavourites {
  return on
    ? { add: [...new Set([...mine.add, id])], hide: mine.hide.filter((x) => x !== id) }
    : { add: mine.add.filter((x) => x !== id), hide: [...new Set([...mine.hide, id])] };
}
