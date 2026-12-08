/**
 * Shared types + helpers for the Screens module — self-hosted digital signage for a tenant.
 *
 * A "screen" is one TV running Chromium kiosk pointed at /k/<token>. The viewer polls the current
 * image URL and swaps smoothly when it changes. Images live in the `screens` Supabase storage bucket.
 */

import type { SupabaseClient } from "@supabase/supabase-js";

export type Orientation = "landscape" | "portrait";
export type Rotation = 0 | 90 | 180 | 270;
export type ScreenMode = "image" | "menu" | "directory";
export type QrPosition = "bottom-right" | "bottom-left" | "top-right" | "top-left";
export type CountdownPosition =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right"
  | "top-centre"
  | "bottom-centre";

export const ROTATIONS: Rotation[] = [0, 90, 180, 270];
export const QR_POSITIONS: QrPosition[] = ["bottom-right", "bottom-left", "top-right", "top-left"];
export const COUNTDOWN_POSITIONS: CountdownPosition[] = [
  "top-left",
  "top-right",
  "bottom-left",
  "bottom-right",
  "top-centre",
  "bottom-centre",
];

export interface Screen {
  id: string;
  organisation_id: string;
  name: string;
  orientation: Orientation;
  rotate: Rotation;
  mode: ScreenMode;
  token: string;
  current_image_url: string | null;
  current_uploaded_at: string | null;
  current_uploaded_by: string | null;
  position: number;
  notes: string | null;
  show_clock: boolean;
  clock_timezone: string;
  qr_url: string | null;
  qr_label: string | null;
  qr_position: QrPosition;
  // Phase 2 additions
  show_weather: boolean;
  weather_lat: number | null;
  weather_lon: number | null;
  weather_label: string | null;
  theme: string;
  countdown_label: string | null;
  countdown_target_at: string | null;
  countdown_position: CountdownPosition;
  directory_entries_per_page: number;
  directory_page_duration_ms: number;
  // Phase 3+: bottom info band (weather/temp/clock + local news ticker)
  band_enabled: boolean;
  band_height_pct: number;
  band_show_weather: boolean;
  band_show_clock: boolean;
  band_news_source: string | null;
  band_news_custom_url: string | null;
  band_news_logo_url: string | null;
  band_ticker_speed_s: number;
  band_ticker_pace: number;
  band_safe_bottom_pct: number;
  created_at: string;
  updated_at: string;
}

/** Sensible default rotation for a new screen of this orientation: landscape stays 0, portrait rotates
 *  90° (the common "landscape TV turned vertical" case). */
export function defaultRotate(o: Orientation): Rotation {
  return o === "portrait" ? 90 : 0;
}

/** One-liner label for rotation controls in the admin UI. */
export function rotationLabel(r: Rotation): string {
  switch (r) {
    case 0: return "Normal";
    case 90: return "Rotate 90° (portrait)";
    case 180: return "Flip 180°";
    case 270: return "Rotate 270° (portrait, other way)";
  }
}

export interface ScreenHistoryRow {
  id: string;
  screen_id: string;
  image_url: string;
  uploaded_at: string;
  uploaded_by: string | null;
  caption: string | null;
}

/** How often the viewer re-checks for a new image. Low enough to feel immediate behind the counter,
 *  high enough that every screen doesn't hammer our edge every second. */
export const VIEWER_POLL_MS = 7_000;

/** Max file size (10 MB) — matches the storage bucket's limit. */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/** Short public URL the Chromium kiosk loads. Kept short so it's easy to type into a BIOS dialog. */
export function viewerPath(token: string): string {
  return `/k/${token}`;
}

export function viewerUrl(token: string, origin?: string): string {
  const base = (origin ?? process.env.APP_URL ?? "https://www.eventureos.com.au").replace(/\/+$/, "");
  return `${base}${viewerPath(token)}`;
}

/** The authority that hosts our storage bucket. Used to validate that a URL being published to a
 *  screen actually came from our own storage (not a surprise external image). */
function storageHost(): string | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!url) return null;
  try {
    return new URL(url).host;
  } catch {
    return null;
  }
}

/** Returns true if the URL looks like a public-object URL in our own `screens` bucket. */
export function isOwnScreensUrl(url: string): boolean {
  const host = storageHost();
  if (!host) return false;
  try {
    const u = new URL(url);
    return u.host === host && u.pathname.startsWith("/storage/v1/object/public/screens/");
  } catch {
    return false;
  }
}

/** Fetch every screen for an org, ordered the same way they appear in the admin UI. */
export async function listScreens(supabase: SupabaseClient, orgId: string): Promise<Screen[]> {
  const { data, error } = await supabase
    .from("screens")
    .select("*")
    .eq("organisation_id", orgId)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw new Error(`Couldn't load screens: ${error.message}`);
  return (data ?? []) as Screen[];
}

export async function getScreen(supabase: SupabaseClient, orgId: string, id: string): Promise<Screen | null> {
  const { data, error } = await supabase
    .from("screens")
    .select("*")
    .eq("organisation_id", orgId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Couldn't load screen: ${error.message}`);
  return (data as Screen) ?? null;
}

export async function listHistory(
  supabase: SupabaseClient,
  orgId: string,
  screenId: string,
  limit = 20,
): Promise<ScreenHistoryRow[]> {
  const { data, error } = await supabase
    .from("screen_history")
    .select("id, screen_id, image_url, uploaded_at, uploaded_by, caption")
    .eq("organisation_id", orgId)
    .eq("screen_id", screenId)
    .order("uploaded_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Couldn't load history: ${error.message}`);
  return (data ?? []) as ScreenHistoryRow[];
}

/** Human-friendly "how long ago" for the admin. Kept small — anything older than a week shows the date. */
export function timeAgo(iso: string | null | undefined, now = new Date()): string {
  if (!iso) return "never";
  const d = new Date(iso);
  const s = Math.max(0, Math.floor((now.getTime() - d.getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min${m === 1 ? "" : "s"} ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const days = Math.floor(h / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return new Intl.DateTimeFormat("en-AU", { day: "2-digit", month: "short", year: "numeric" }).format(d);
}
