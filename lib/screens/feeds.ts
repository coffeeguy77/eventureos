/**
 * Live-data feeds — a small per-org key/value table the viewer pulls on each poll. Keeps things
 * simple: whoever runs the café updates "Coffee of the day" or "Next event" from EventureOS, and
 * whichever screens have that feed bound see it light up within ~7 seconds.
 *
 * Future integrations (Square realtime, Giesen roast events, calendar) plug in by writing into
 * `screen_feeds` from their own code. Nothing in the viewer needs to change.
 */

import type { SupabaseClient } from "@supabase/supabase-js";

export type FeedKind = "coffee_of_the_day" | "next_event" | "roast_log" | "custom_text";

export const FEED_KINDS: FeedKind[] = ["coffee_of_the_day", "next_event", "roast_log", "custom_text"];

export interface FeedRow {
  id: string;
  organisation_id: string;
  kind: FeedKind;
  title: string;
  value_short: string | null;
  value_long: string | null;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DisplayFeed {
  kind: FeedKind;
  title: string;
  value_short: string | null;
  value_long: string | null;
}

export function feedKindLabel(k: FeedKind): string {
  switch (k) {
    case "coffee_of_the_day": return "Coffee of the day";
    case "next_event": return "Next event";
    case "roast_log": return "Roast log";
    case "custom_text": return "Custom text";
  }
}

/** Latest active row per kind for the org (ignores expired windows). */
export async function listActiveFeeds(
  supabase: SupabaseClient,
  orgId: string,
): Promise<Map<FeedKind, FeedRow>> {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("screen_feeds")
    .select("*")
    .eq("organisation_id", orgId)
    .order("updated_at", { ascending: false });
  const out = new Map<FeedKind, FeedRow>();
  if (error || !data) return out;
  for (const r of data as FeedRow[]) {
    if (r.starts_at && r.starts_at > now) continue;
    if (r.ends_at && r.ends_at < now) continue;
    if (!out.has(r.kind)) out.set(r.kind, r);
  }
  return out;
}

/** Fetch the list of feed bindings for a screen (ordered), then join with the active feeds. */
export async function loadScreenFeeds(
  supabase: SupabaseClient,
  orgId: string,
  screenId: string,
): Promise<DisplayFeed[]> {
  const { data: bindings } = await supabase
    .from("screen_feed_bindings")
    .select("feed_kind, position")
    .eq("screen_id", screenId)
    .order("position", { ascending: true });
  const kinds = (bindings ?? []).map((b) => (b as { feed_kind: FeedKind }).feed_kind);
  if (kinds.length === 0) return [];
  const active = await listActiveFeeds(supabase, orgId);
  const out: DisplayFeed[] = [];
  for (const k of kinds) {
    const f = active.get(k);
    if (!f) continue;
    out.push({
      kind: f.kind,
      title: f.title,
      value_short: f.value_short,
      value_long: f.value_long,
    });
  }
  return out;
}
