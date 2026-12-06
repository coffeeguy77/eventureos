import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/integrations/runtime";
import { resolveApiKey, touchApiKey } from "@/lib/screens/api-keys";
import { insertPulse, type PulseKind } from "@/lib/screens/pulses";
import { FEED_KINDS, type FeedKind } from "@/lib/screens/feeds";

/**
 * External write endpoint for the Screens module. Any system with a valid org API key can push a
 * feed update or fire a pulse, and the subscribed screens show it within ~7 seconds.
 *
 * Auth: `x-eventureos-key: eok_…` header. Key is sha256-hashed on insert; we look it up by hash.
 *
 * POST /api/screens/ingest
 * Body (JSON) is one of:
 *   { "type": "feed",
 *     "kind": "coffee_of_the_day" | "next_event" | "roast_log" | "custom_text",
 *     "title": "Coffee of the day",
 *     "value_short": "Ethiopian Gedeb",
 *     "value_long": "Blueberry, jasmine, cold peach",
 *     "starts_at": "2026-12-06T07:00:00+11:00",   // optional
 *     "ends_at":   "2026-12-07T15:00:00+11:00"    // optional
 *   }
 * or
 *   { "type": "pulse",
 *     "kind": "order" | "roast" | "announcement" | "custom",
 *     "message": "New order: 2 × Flat White",
 *     "detail": "Table 3",                 // optional
 *     "accent_color": "#d4a574",           // optional
 *     "ttl_ms": 8000,                      // optional (2000..60000)
 *     "screen_ids": [<uuid>, ...]          // optional; omit = every screen in the org
 *   }
 *
 * Response: { ok: true } on success; { error: "..." } on failure.
 */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function trimStr(x: unknown, max: number): string | null {
  if (typeof x !== "string") return null;
  const s = x.trim();
  if (!s) return null;
  return s.slice(0, max);
}

export async function POST(req: Request) {
  const key = req.headers.get("x-eventureos-key") ?? "";
  if (!key) return NextResponse.json({ error: "Missing key" }, { status: 401 });

  const supabase = createServiceClient();
  const resolved = await resolveApiKey(supabase, key);
  if (!resolved) return NextResponse.json({ error: "Invalid or revoked key" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body must be JSON" }, { status: 400 });
  }

  const b = body as { type?: string } | null;
  if (!b || typeof b !== "object") return NextResponse.json({ error: "Bad body" }, { status: 400 });

  if (b.type === "feed") {
    if (!resolved.scopes.includes("feeds:write")) {
      return NextResponse.json({ error: "Key not allowed to write feeds" }, { status: 403 });
    }
    const p = body as {
      kind?: string;
      title?: string;
      value_short?: string;
      value_long?: string;
      starts_at?: string;
      ends_at?: string;
    };
    const kind = p.kind as FeedKind;
    if (!FEED_KINDS.includes(kind)) return NextResponse.json({ error: "Bad kind" }, { status: 400 });
    const title = trimStr(p.title, 80) ?? "Live";
    const vs = trimStr(p.value_short, 160);
    const vl = trimStr(p.value_long, 400);
    const startsAt = trimStr(p.starts_at, 40);
    const endsAt = trimStr(p.ends_at, 40);

    // Upsert into the single row-per-(org, kind) slot. Delete older same-kind rows so the active
    // feed lookup finds the one we just wrote without needing to inspect expiries.
    await supabase
      .from("screen_feeds")
      .delete()
      .eq("organisation_id", resolved.organisation_id)
      .eq("kind", kind);
    const { error } = await supabase.from("screen_feeds").insert({
      organisation_id: resolved.organisation_id,
      kind,
      title,
      value_short: vs,
      value_long: vl,
      starts_at: startsAt ? safeIso(startsAt) : null,
      ends_at: endsAt ? safeIso(endsAt) : null,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await touchApiKey(supabase, resolved.id);
    return NextResponse.json({ ok: true, kind });
  }

  if (b.type === "pulse") {
    if (!resolved.scopes.includes("pulses:write")) {
      return NextResponse.json({ error: "Key not allowed to fire pulses" }, { status: 403 });
    }
    const p = body as {
      kind?: string;
      message?: string;
      detail?: string;
      accent_color?: string;
      ttl_ms?: number;
      screen_ids?: unknown;
    };
    const kind = (["order", "roast", "announcement", "custom"] as PulseKind[]).includes(p.kind as PulseKind)
      ? (p.kind as PulseKind)
      : "custom";
    const message = trimStr(p.message, 160);
    if (!message) return NextResponse.json({ error: "Missing message" }, { status: 400 });
    const detail = trimStr(p.detail, 240);
    const accent = trimStr(p.accent_color, 16);
    const ttl = typeof p.ttl_ms === "number" && Number.isFinite(p.ttl_ms) ? p.ttl_ms : 8000;
    const screenIds = Array.isArray(p.screen_ids)
      ? p.screen_ids.filter((x): x is string => typeof x === "string").slice(0, 20)
      : [];

    await insertPulse(supabase, {
      organisation_id: resolved.organisation_id,
      kind,
      source: "api",
      message,
      detail,
      accent_color: accent,
      screen_ids: screenIds,
      ttl_ms: ttl,
    });
    await touchApiKey(supabase, resolved.id);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "type must be 'feed' or 'pulse'" }, { status: 400 });
}

function safeIso(s: string): string | null {
  try {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) return null;
    return d.toISOString();
  } catch {
    return null;
  }
}
