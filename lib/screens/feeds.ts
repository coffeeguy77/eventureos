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
    const manual = active.get(k);
    if (manual) {
      out.push({
        kind: manual.kind,
        title: manual.title,
        value_short: manual.value_short,
        value_long: manual.value_long,
      });
      continue;
    }
    // Auto-fallback for a few kinds — so toggling the binding on is enough to see something useful.
    const auto = await autoFillFeed(supabase, orgId, k);
    if (auto) out.push(auto);
  }
  return out;
}

/** Pull a live value from EventureOS's own data when a feed has no manual row. Returns null if no
 *  sensible value exists (e.g. no upcoming events). */
async function autoFillFeed(
  supabase: SupabaseClient,
  orgId: string,
  kind: FeedKind,
): Promise<DisplayFeed | null> {
  if (kind === "next_event") return autoFillNextEvent(supabase, orgId);
  // coffee_of_the_day, roast_log, custom_text have no sensible auto source — they wait for a
  // manual row or an external API writer (see /api/screens/ingest).
  return null;
}

/** Find the next future event for this org (status not cancelled). Short line = event name,
 *  long line = date + venue. Returns null if nothing's upcoming. */
async function autoFillNextEvent(
  supabase: SupabaseClient,
  orgId: string,
): Promise<DisplayFeed | null> {
  const today = new Date().toISOString().slice(0, 10); // UTC day; close enough for an upcoming check
  const { data } = await supabase
    .from("events")
    .select("name, event_date, start_time, venue, status")
    .eq("organisation_id", orgId)
    .gte("event_date", today)
    .neq("status", "cancelled")
    .order("event_date", { ascending: true })
    .order("start_time", { ascending: true, nullsFirst: false })
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  const r = data as {
    name: string | null;
    event_date: string | null;
    start_time: string | null;
    venue: string | null;
  };
  if (!r.name) return null;
  const bits: string[] = [];
  if (r.event_date) {
    try {
      const d = new Date(r.event_date);
      bits.push(d.toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short" }));
    } catch {
      bits.push(r.event_date);
    }
  }
  if (r.start_time) bits.push(r.start_time.slice(0, 5));
  if (r.venue) bits.push(r.venue);
  return {
    kind: "next_event",
    title: "Next event",
    value_short: r.name,
    value_long: bits.length > 0 ? bits.join(" · ") : null,
  };
}
