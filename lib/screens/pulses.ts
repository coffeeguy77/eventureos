/**
 * Realtime pulses — short-lived "flash" events a screen can show for a few seconds.
 *
 * Use cases:
 *  • A Square order just landed — flash "New order: 2 × Flat White, 1 × Banana bread" on the menu TVs
 *  • A roast finished on the Giesen W45A — flash "First crack · Colombian Supremo"
 *  • A staff member fires it manually from a toast action — "Live cart at The Burley now!"
 *
 * Schema (screen_pulses):
 *  - kind: 'order' | 'roast' | 'announcement' | 'custom'  (drives default colour/icon)
 *  - source: provenance label ('square', 'giesen', 'eventureos')
 *  - message: big line
 *  - detail: optional sub-line
 *  - accent_color: optional hex override
 *  - screen_ids: empty array = every screen in the org; otherwise restricted
 *  - expires_at: when to stop showing
 */

import type { SupabaseClient } from "@supabase/supabase-js";

export type PulseKind = "order" | "roast" | "announcement" | "custom";

export interface PulseRow {
  id: string;
  organisation_id: string;
  kind: PulseKind;
  source: string | null;
  message: string;
  detail: string | null;
  accent_color: string | null;
  screen_ids: string[];
  created_at: string;
  expires_at: string;
}

export interface DisplayPulse {
  id: string;
  kind: PulseKind;
  message: string;
  detail: string | null;
  accent_color: string | null;
  expires_at: string;
}

/** Return live pulses targeted at a screen. "Targeted" = screen in screen_ids or empty (all). */
export async function loadLivePulses(
  supabase: SupabaseClient,
  orgId: string,
  screenId: string,
): Promise<DisplayPulse[]> {
  const nowIso = new Date().toISOString();
  const { data } = await supabase
    .from("screen_pulses")
    .select("id, kind, message, detail, accent_color, screen_ids, expires_at")
    .eq("organisation_id", orgId)
    .gt("expires_at", nowIso)
    .order("created_at", { ascending: false })
    .limit(5);
  if (!data) return [];
  return (data as Array<PulseRow & { screen_ids: string[] }>)
    .filter((r) => r.screen_ids.length === 0 || r.screen_ids.includes(screenId))
    .map((r) => ({
      id: r.id,
      kind: r.kind,
      message: r.message,
      detail: r.detail,
      accent_color: r.accent_color,
      expires_at: r.expires_at,
    }));
}

/** Insert a pulse (any source). Used by server actions, API webhooks, and inline integrations. */
export async function insertPulse(
  supabase: SupabaseClient,
  row: {
    organisation_id: string;
    kind: PulseKind;
    source?: string | null;
    message: string;
    detail?: string | null;
    accent_color?: string | null;
    screen_ids?: string[];
    ttl_ms?: number;
  },
): Promise<void> {
  const ttl = Math.max(2000, Math.min(60_000, row.ttl_ms ?? 8000));
  const expiresAt = new Date(Date.now() + ttl).toISOString();
  await supabase.from("screen_pulses").insert({
    organisation_id: row.organisation_id,
    kind: row.kind,
    source: row.source ?? null,
    message: row.message.slice(0, 160),
    detail: row.detail?.slice(0, 240) ?? null,
    accent_color: row.accent_color ?? null,
    screen_ids: row.screen_ids ?? [],
    expires_at: expiresAt,
  });
}
