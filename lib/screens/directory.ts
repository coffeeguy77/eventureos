/**
 * Directory mode (TV 3) — a paginated rotator of business/tenant entries. Each entry has a name,
 * tagline, hours, logo and optional per-entry QR code. The viewer paginates them in batches and
 * cycles the pages with a crossfade.
 */

import type { SupabaseClient } from "@supabase/supabase-js";

export interface DirectoryEntry {
  id: string;
  screen_id: string;
  organisation_id: string;
  name: string;
  subtitle: string | null;
  description: string | null;
  logo_url: string | null;
  qr_url: string | null;
  qr_label: string | null;
  hours_line: string | null;
  badge: string | null;
  accent_color: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

/** Entry as sent to the viewer — same shape minus a few admin-only columns, plus a server-rendered QR. */
export interface DisplayDirectoryEntry {
  id: string;
  name: string;
  subtitle: string | null;
  description: string | null;
  logo_url: string | null;
  qr_url: string | null;
  qr_label: string | null;
  qr_svg: string | null;
  hours_line: string | null;
  badge: string | null;
  accent_color: string | null;
}

export async function loadDirectory(
  supabase: SupabaseClient,
  screenId: string,
): Promise<DirectoryEntry[]> {
  const { data, error } = await supabase
    .from("directory_entries")
    .select("*")
    .eq("screen_id", screenId)
    .order("position", { ascending: true });
  if (error) return [];
  return (data ?? []) as DirectoryEntry[];
}
