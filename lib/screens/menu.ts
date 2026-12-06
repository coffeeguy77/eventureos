/**
 * Menu/playlist types and helpers for the Screens module.
 *
 * Menu data is normalised into three tables: `screen_menus` (one per screen) → `menu_sections` →
 * `menu_items`. The TV-side viewer fetches a flat "display menu" via the polling API; this module
 * holds the shapes used on both admin and viewer sides, plus a few formatting helpers so the two
 * sides render prices identically.
 *
 * Playlist is a flat list of image URLs with per-slide durations.
 */

import type { SupabaseClient } from "@supabase/supabase-js";

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Menu shapes
// ────────────────────────────────────────────────────────────────────────────────────────────────

export interface ScreenMenu {
  id: string;
  screen_id: string;
  organisation_id: string;
  heading: string | null;
  footer_note: string | null;
  show_sizes: boolean;
  size_labels: [string, string, string];
  created_at: string;
  updated_at: string;
}

export interface MenuSection {
  id: string;
  menu_id: string;
  organisation_id: string;
  title: string;
  subtitle: string | null;
  position: number;
  column_index: 0 | 1;
  created_at: string;
  updated_at: string;
}

export interface MenuItem {
  id: string;
  section_id: string;
  organisation_id: string;
  name: string;
  subtitle: string | null;
  price_small: number | null;
  price_regular: number | null;
  price_large: number | null;
  flat_price: number | null;
  position: number;
  is_featured: boolean;
  is_sold_out: boolean;
  created_at: string;
  updated_at: string;
}

/** The full menu payload sent to the viewer — menu + its sections + items, nested. */
export interface DisplayMenu {
  heading: string | null;
  footer_note: string | null;
  show_sizes: boolean;
  size_labels: [string, string, string];
  sections: DisplaySection[];
}

export interface DisplaySection {
  id: string;
  title: string;
  subtitle: string | null;
  column_index: 0 | 1;
  items: DisplayItem[];
}

export interface DisplayItem {
  id: string;
  name: string;
  subtitle: string | null;
  price_small: number | null;
  price_regular: number | null;
  price_large: number | null;
  flat_price: number | null;
  is_featured: boolean;
  is_sold_out: boolean;
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Playlist shapes
// ────────────────────────────────────────────────────────────────────────────────────────────────

export interface PlaylistSlide {
  id: string;
  screen_id: string;
  organisation_id: string;
  image_url: string;
  duration_ms: number;
  position: number;
  created_at: string;
}

export interface DisplaySlide {
  image_url: string;
  duration_ms: number;
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────────────────────────────────────────

/** Format a price as "$4.50" — drops the cents when they're .00 for a cleaner menu board look. */
export function formatPrice(n: number | null | undefined): string {
  if (n === null || n === undefined) return "";
  const num = Number(n);
  if (Number.isNaN(num)) return "";
  if (Number.isInteger(num)) return `$${num}`;
  return `$${num.toFixed(2)}`;
}

/** Parse a user-entered price string (may be "4", "4.50", "$4.50" or empty). Returns null for empty. */
export function parsePrice(raw: FormDataEntryValue | string | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  const s = String(raw).trim().replace(/^\$/, "");
  if (!s) return null;
  const n = Number(s);
  if (Number.isNaN(n) || n < 0 || n > 9999.99) return null;
  return Math.round(n * 100) / 100;
}

/** Does this item have any size-specific price? */
export function hasSizePrices(item: Pick<DisplayItem, "price_small" | "price_regular" | "price_large">): boolean {
  return (
    item.price_small !== null || item.price_regular !== null || item.price_large !== null
  );
}

/** Fetch the menu + sections + items for a screen as a nested display payload. Null if no menu exists. */
export async function loadDisplayMenu(
  supabase: SupabaseClient,
  screenId: string,
): Promise<DisplayMenu | null> {
  const { data: menuRow, error: menuErr } = await supabase
    .from("screen_menus")
    .select("id, heading, footer_note, show_sizes, size_labels")
    .eq("screen_id", screenId)
    .maybeSingle();
  if (menuErr || !menuRow) return null;

  const m = menuRow as {
    id: string;
    heading: string | null;
    footer_note: string | null;
    show_sizes: boolean;
    size_labels: string[] | null;
  };

  const { data: sectionsRows } = await supabase
    .from("menu_sections")
    .select("id, title, subtitle, column_index, position")
    .eq("menu_id", m.id)
    .order("column_index", { ascending: true })
    .order("position", { ascending: true });

  const sections = (sectionsRows ?? []) as Array<{
    id: string;
    title: string;
    subtitle: string | null;
    column_index: 0 | 1;
    position: number;
  }>;

  if (sections.length === 0) {
    return {
      heading: m.heading,
      footer_note: m.footer_note,
      show_sizes: m.show_sizes,
      size_labels: normaliseSizeLabels(m.size_labels),
      sections: [],
    };
  }

  const { data: itemsRows } = await supabase
    .from("menu_items")
    .select(
      "id, section_id, name, subtitle, price_small, price_regular, price_large, flat_price, position, is_featured, is_sold_out",
    )
    .in("section_id", sections.map((s) => s.id))
    .order("position", { ascending: true });

  const items = (itemsRows ?? []) as Array<DisplayItem & { section_id: string }>;

  return {
    heading: m.heading,
    footer_note: m.footer_note,
    show_sizes: m.show_sizes,
    size_labels: normaliseSizeLabels(m.size_labels),
    sections: sections.map((s) => ({
      id: s.id,
      title: s.title,
      subtitle: s.subtitle,
      column_index: s.column_index,
      items: items
        .filter((i) => i.section_id === s.id)
        .map((i) => ({
          id: i.id,
          name: i.name,
          subtitle: i.subtitle,
          price_small: i.price_small,
          price_regular: i.price_regular,
          price_large: i.price_large,
          flat_price: i.flat_price,
          is_featured: i.is_featured,
          is_sold_out: i.is_sold_out,
        })),
    })),
  };
}

export async function loadPlaylist(
  supabase: SupabaseClient,
  screenId: string,
): Promise<DisplaySlide[]> {
  const { data, error } = await supabase
    .from("screen_playlist")
    .select("image_url, duration_ms, position")
    .eq("screen_id", screenId)
    .order("position", { ascending: true });
  if (error) return [];
  return (data ?? []).map((r) => ({
    image_url: (r as { image_url: string }).image_url,
    duration_ms: (r as { duration_ms: number }).duration_ms,
  }));
}

/** Safely coerce stored size_labels into a 3-tuple, falling back to S/R/L. */
export function normaliseSizeLabels(raw: string[] | null | undefined): [string, string, string] {
  const a = raw?.[0]?.trim() || "S";
  const b = raw?.[1]?.trim() || "R";
  const c = raw?.[2]?.trim() || "L";
  return [a, b, c];
}

/** Fetch the ScreenMenu row with no sections/items (for the editor header). Returns null if not created yet. */
export async function getScreenMenuRow(
  supabase: SupabaseClient,
  orgId: string,
  screenId: string,
): Promise<ScreenMenu | null> {
  const { data, error } = await supabase
    .from("screen_menus")
    .select("*")
    .eq("organisation_id", orgId)
    .eq("screen_id", screenId)
    .maybeSingle();
  if (error || !data) return null;
  const row = data as unknown as {
    id: string;
    screen_id: string;
    organisation_id: string;
    heading: string | null;
    footer_note: string | null;
    show_sizes: boolean;
    size_labels: string[] | null;
    created_at: string;
    updated_at: string;
  };
  return {
    id: row.id,
    screen_id: row.screen_id,
    organisation_id: row.organisation_id,
    heading: row.heading,
    footer_note: row.footer_note,
    show_sizes: row.show_sizes,
    size_labels: normaliseSizeLabels(row.size_labels),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

/** Load sections + items for the admin editor (flat, with section_id on each item). */
export async function loadMenuForEditor(
  supabase: SupabaseClient,
  menuId: string,
): Promise<{ sections: MenuSection[]; items: MenuItem[] }> {
  const { data: sectionsRows } = await supabase
    .from("menu_sections")
    .select("*")
    .eq("menu_id", menuId)
    .order("column_index", { ascending: true })
    .order("position", { ascending: true });
  const sections = (sectionsRows ?? []) as MenuSection[];
  if (sections.length === 0) return { sections, items: [] };

  const { data: itemsRows } = await supabase
    .from("menu_items")
    .select("*")
    .in("section_id", sections.map((s) => s.id))
    .order("position", { ascending: true });

  return { sections, items: (itemsRows ?? []) as MenuItem[] };
}
