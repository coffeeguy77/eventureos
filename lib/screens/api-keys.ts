/**
 * Org-scoped API keys for the Screens feed/pulse write endpoint. External systems — Roastery OS,
 * a Zapier automation, a hand-rolled script — present a key via `x-eventureos-key` and get
 * permission to insert feed rows and pulses for that org.
 *
 * Secret handling: the plaintext key is returned exactly once at creation. The DB only stores the
 * sha256 hex of it. The first ten chars are stored in cleartext as a "prefix" so the UI can show
 * which key is which (e.g. "eok_a1b2c3…").
 */

import { createHash, randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface ApiKeyRow {
  id: string;
  organisation_id: string;
  label: string;
  key_prefix: string;
  key_hash: string;
  scopes: string[];
  created_by: string | null;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
}

export interface ApiKeyRowDisplay {
  id: string;
  label: string;
  key_prefix: string;
  scopes: string[];
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
}

/** All non-secret parts of every key for the org, for the admin table. */
export async function listApiKeys(
  supabase: SupabaseClient,
  orgId: string,
): Promise<ApiKeyRowDisplay[]> {
  const { data } = await supabase
    .from("screen_feed_api_keys")
    .select("id, label, key_prefix, scopes, created_at, last_used_at, revoked_at")
    .eq("organisation_id", orgId)
    .order("created_at", { ascending: false });
  return (data ?? []) as ApiKeyRowDisplay[];
}

/** Generate a random key: 32 bytes url-safe base64 with the `eok_` prefix. */
export function generateApiKey(): { full: string; prefix: string; hash: string } {
  const body = randomBytes(32).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const full = `eok_${body}`;
  const prefix = full.slice(0, 10);
  const hash = createHash("sha256").update(full).digest("hex");
  return { full, prefix, hash };
}

export function hashKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

/** Look up a non-revoked key by its full secret; returns the org id + row id (for last_used_at bump). */
export async function resolveApiKey(
  supabase: SupabaseClient,
  secret: string,
): Promise<{ organisation_id: string; id: string; scopes: string[] } | null> {
  if (!secret || secret.length < 20) return null;
  const hash = hashKey(secret);
  const { data } = await supabase
    .from("screen_feed_api_keys")
    .select("id, organisation_id, scopes, revoked_at")
    .eq("key_hash", hash)
    .maybeSingle();
  if (!data) return null;
  const row = data as { id: string; organisation_id: string; scopes: string[]; revoked_at: string | null };
  if (row.revoked_at) return null;
  return { organisation_id: row.organisation_id, id: row.id, scopes: row.scopes ?? [] };
}

/** Update last_used_at on a key — best-effort, failure is swallowed. */
export async function touchApiKey(supabase: SupabaseClient, id: string): Promise<void> {
  try {
    await supabase.from("screen_feed_api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", id);
  } catch {
    /* ignore */
  }
}
