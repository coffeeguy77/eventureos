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
  // Dayparting fields (0147)
  name: string;                       // short label: "Breakfast", "Lunch", "Default"
  is_default: boolean;                // the fallback menu when no schedule matches
  active_start_min: number | null;    // minutes from midnight (0..1439), or null = no schedule
  active_end_min: number | null;
  active_days: number | null;         // bitmap: bit 0 = Sunday, bit 6 = Saturday; null = every day
  // Holiday rules (0148)
  respect_holidays: boolean;          // true => this menu is skipped on public holidays
  holidays_only: boolean;             // true => this menu only shows on public holidays
  created_at: string;
  updated_at: string;
}

/** DOW bitmap helpers — bit 0 = Sunday … bit 6 = Saturday. */
export const DOW_LABELS: readonly string[] = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const DOW_ALL = 0b1111111;    // 127 — every day
export const DOW_WEEKDAYS = 0b0111110; // 62 — Mon–Fri
export const DOW_WEEKEND = 0b1000001;  // 65 — Sat+Sun

export function dayBit(dayOfWeek: number): number {
  return 1 << (dayOfWeek & 7);
}

export function dowBitmapLabel(bits: number | null): string {
  if (bits === null) return "Every day";
  if (bits === DOW_ALL) return "Every day";
  if (bits === DOW_WEEKDAYS) return "Mon–Fri";
  if (bits === DOW_WEEKEND) return "Sat + Sun";
  const parts: string[] = [];
  for (let i = 0; i < 7; i += 1) {
    if (bits & (1 << i)) parts.push(DOW_LABELS[i]);
  }
  return parts.join(" · ");
}

export function minuteToClock(m: number | null): string {
  if (m === null) return "";
  const h = Math.floor(m / 60);
  const mm = m % 60;
  const ampm = h >= 12 ? "pm" : "am";
  const hr12 = ((h + 11) % 12) + 1;
  return mm === 0 ? `${hr12}${ampm}` : `${hr12}:${mm.toString().padStart(2, "0")}${ampm}`;
}

export function clockToMinute(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const s = raw.trim().toLowerCase();
  // Accept "8:30", "8am", "08:30", "8:30am", "20:15"
  const m = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/.exec(s);
  if (!m) return null;
  let h = Number(m[1]);
  const mm = m[2] ? Number(m[2]) : 0;
  const mer = m[3];
  if (Number.isNaN(h) || Number.isNaN(mm)) return null;
  if (mer === "am") h = h === 12 ? 0 : h;
  else if (mer === "pm") h = h === 12 ? 12 : h + 12;
  if (h < 0 || h > 23 || mm < 0 || mm > 59) return null;
  return h * 60 + mm;
}

/**
 * Pick the menu that should be showing right now on the given screen.
 * Decision: check each non-default menu; if its schedule matches (day + minute range + holiday
 * rules), use it. Otherwise fall back to is_default=true (honouring its own holiday rules). Last
 * resort: the first menu, unfiltered.
 */
export function pickActiveMenu(
  menus: ScreenMenu[],
  nowDayOfWeek: number,            // 0 = Sunday .. 6 = Saturday
  nowMinutes: number,              // minutes since local midnight
  isPublicHoliday = false,
): ScreenMenu | null {
  if (menus.length === 0) return null;

  // Helper — does this menu's holiday rule allow it to show today?
  function holidayOk(m: ScreenMenu): boolean {
    if (m.holidays_only) return isPublicHoliday;
    if (m.respect_holidays && isPublicHoliday) return false;
    return true;
  }

  const scheduled = menus.filter((m) => !m.is_default);
  for (const m of scheduled) {
    if (!holidayOk(m)) continue;
    if (m.active_days !== null && (m.active_days & (1 << nowDayOfWeek)) === 0) continue;
    if (m.active_start_min === null || m.active_end_min === null) continue;
    const s = m.active_start_min;
    const e = m.active_end_min;
    const inside = s <= e ? nowMinutes >= s && nowMinutes < e : nowMinutes >= s || nowMinutes < e;
    if (inside) return m;
  }
  const def = menus.find((m) => m.is_default && holidayOk(m));
  if (def) return def;
  // Fall back to the first that at least passes the holiday rule; otherwise just the first.
  const lenient = menus.find(holidayOk);
  return lenient ?? menus[0];
}

/** Compute "day-of-week + minute-since-midnight" for a given IANA timezone. */
export function nowInTimezone(timezone: string, now = new Date()): { dayOfWeek: number; minutes: number } {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hour12: false,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).formatToParts(now);
    const wd = parts.find((p) => p.type === "weekday")?.value ?? "";
    const h = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
    const m = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
    const dowMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const dayOfWeek = dowMap[wd] ?? 0;
    return { dayOfWeek, minutes: h * 60 + m };
  } catch {
    const dayOfWeek = now.getDay();
    const minutes = now.getHours() * 60 + now.getMinutes();
    return { dayOfWeek, minutes };
  }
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
  media_type?: "image" | "video";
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

/**
 * Fetch the active menu for a screen (dayparting-aware) + its sections + items, nested for display.
 * If `timezone` is provided, picks the menu whose schedule matches the current local time.
 * Null when the screen has no menus at all.
 *
 * `organisationId` is used for the public-holiday lookup (so holiday-only / respect-holiday menus
 * resolve correctly). Falls back to "not a holiday" if we can't read the table.
 */
export async function loadDisplayMenu(
  supabase: SupabaseClient,
  screenId: string,
  timezone?: string,
  organisationId?: string,
): Promise<DisplayMenu | null> {
  // Load every menu for the screen so we can pick the right one (or the default).
  // Uses select("*") so a migration landing columns later (like 0148's holiday fields) never
  // breaks the production query when a tenant hasn't applied it yet — missing columns surface as
  // undefined on each row and get normalised below.
  const { data: allMenus } = await supabase
    .from("screen_menus")
    .select("*")
    .eq("screen_id", screenId);
  const rows = (allMenus ?? []) as Array<
    ScreenMenu & { size_labels: string[] | null }
  >;
  if (rows.length === 0) return null;

  // Normalise + pick.
  const menus: ScreenMenu[] = rows.map((r) => ({
    ...r,
    respect_holidays: r.respect_holidays ?? false,
    holidays_only: r.holidays_only ?? false,
    size_labels: normaliseSizeLabels(r.size_labels),
  }));
  const tz = timezone ?? "Australia/Sydney";
  const now = nowInTimezone(tz);

  // Public-holiday lookup — only matters when at least one menu cares. Falls back to false on any
  // error (missing table, no permission, no org id passed).
  let isHoliday = false;
  if (organisationId && menus.some((m) => m.respect_holidays || m.holidays_only)) {
    try {
      const todayLocal = new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
      const { data: hd } = await supabase
        .from("public_holidays")
        .select("holiday_date")
        .eq("organisation_id", organisationId)
        .eq("holiday_date", todayLocal)
        .maybeSingle();
      isHoliday = !!hd;
    } catch {
      isHoliday = false;
    }
  }

  const picked = pickActiveMenu(menus, now.dayOfWeek, now.minutes, isHoliday);
  if (!picked) return null;
  const m = picked;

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
      size_labels: m.size_labels,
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
    size_labels: m.size_labels,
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
    .select("image_url, duration_ms, media_type, position")
    .eq("screen_id", screenId)
    .order("position", { ascending: true });
  if (error) return [];
  return (data ?? []).map((r) => ({
    image_url: (r as { image_url: string }).image_url,
    duration_ms: (r as { duration_ms: number }).duration_ms,
    media_type: (r as { media_type?: string | null }).media_type === "video" ? "video" : "image",
  }));
}

/** Safely coerce stored size_labels into a 3-tuple, falling back to S/R/L. */
export function normaliseSizeLabels(raw: string[] | null | undefined): [string, string, string] {
  const a = raw?.[0]?.trim() || "S";
  const b = raw?.[1]?.trim() || "R";
  const c = raw?.[2]?.trim() || "L";
  return [a, b, c];
}

/** List every menu attached to a screen — used by the admin editor for its tabs. */
export async function listScreenMenus(
  supabase: SupabaseClient,
  orgId: string,
  screenId: string,
): Promise<ScreenMenu[]> {
  const { data, error } = await supabase
    .from("screen_menus")
    .select("*")
    .eq("organisation_id", orgId)
    .eq("screen_id", screenId)
    .order("is_default", { ascending: false })
    .order("active_start_min", { ascending: true, nullsFirst: false })
    .order("name", { ascending: true });
  if (error || !data) return [];
  return (data as Array<ScreenMenu & { size_labels: string[] | null }>).map((r) => ({
    ...r,
    respect_holidays: r.respect_holidays ?? false,
    holidays_only: r.holidays_only ?? false,
    size_labels: normaliseSizeLabels(r.size_labels),
  }));
}

/** Return a specific menu by id (admin editor). */
export async function getScreenMenuById(
  supabase: SupabaseClient,
  orgId: string,
  menuId: string,
): Promise<ScreenMenu | null> {
  const { data, error } = await supabase
    .from("screen_menus")
    .select("*")
    .eq("organisation_id", orgId)
    .eq("id", menuId)
    .maybeSingle();
  if (error || !data) return null;
  const r = data as ScreenMenu & { size_labels: string[] | null };
  return {
    ...r,
    respect_holidays: r.respect_holidays ?? false,
    holidays_only: r.holidays_only ?? false,
    size_labels: normaliseSizeLabels(r.size_labels),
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
