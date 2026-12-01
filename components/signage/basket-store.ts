"use client";

/**
 * The quote basket (browser only): what the customer chose for each product, kept in localStorage per business.
 * Prices are never stored here — they're worked out again on the server every time. Chosen artwork files live in
 * memory for this visit (a browser can't keep files across reloads), so the basket asks again if they're gone.
 */
export interface BasketLine { id: string; product: string; name: string; selection: Record<string, unknown>; summary: string; added: number }

const key = (slug: string) => `sg-basket:${slug}`;
const files = new Map<string, File[]>();
const listeners = new Set<() => void>();
const emit = () => { for (const l of listeners) l(); };

export function readBasket(slug: string): BasketLine[] {
  try { const v = JSON.parse(localStorage.getItem(key(slug)) ?? "[]"); return Array.isArray(v) ? (v as BasketLine[]).slice(0, 25) : []; } catch { return []; }
}
function write(slug: string, lines: BasketLine[]) {
  try { localStorage.setItem(key(slug), JSON.stringify(lines.slice(0, 25))); } catch { /* private mode: the basket lasts for this page only */ }
  emit();
}
export function addToBasket(slug: string, line: Omit<BasketLine, "id" | "added">, attach: File[] = []) {
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  write(slug, [...readBasket(slug), { ...line, id, added: Date.now() }]);
  if (attach.length) files.set(id, attach);
  return id;
}
export function removeFromBasket(slug: string, id: string) { files.delete(id); write(slug, readBasket(slug).filter((l) => l.id !== id)); }
export function clearBasket(slug: string) { files.clear(); write(slug, []); }
export const filesFor = (id: string) => files.get(id) ?? [];
export function setFiles(id: string, list: File[]) { files.set(id, list); emit(); }
export function subscribe(fn: () => void) { listeners.add(fn); const s = (e: StorageEvent) => { if (e.key?.startsWith("sg-basket:")) fn(); }; window.addEventListener("storage", s); return () => { listeners.delete(fn); window.removeEventListener("storage", s); }; }
