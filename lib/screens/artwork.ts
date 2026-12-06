/**
 * Artwork library — a per-org pool of reusable images. The intent: upload a logo or a special once,
 * then drop it on any screen (playlist slide, directory logo) without re-uploading.
 */

import type { SupabaseClient } from "@supabase/supabase-js";

export interface ArtworkItem {
  id: string;
  organisation_id: string;
  name: string;
  image_url: string;
  tags: string[] | null;
  created_at: string;
}

export async function listArtwork(
  supabase: SupabaseClient,
  orgId: string,
  limit = 200,
): Promise<ArtworkItem[]> {
  const { data, error } = await supabase
    .from("screen_artwork")
    .select("*")
    .eq("organisation_id", orgId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) return [];
  return (data ?? []) as ArtworkItem[];
}
