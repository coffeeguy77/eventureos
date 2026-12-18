import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { publicOrg } from "@/lib/bookings/server";

/**
 * Measure Kit price book: the business's shared material prices for the Deck Planner.
 * GET ?org=<slug> → { prices, updatedAt, canEdit } (anyone) · PUT { org, prices } saves them (the business's
 * owners/admins/managers only, at most once every 24 hours — both enforced by the database).
 */
export const dynamic = "force-dynamic";

const KEY = /^[a-z0-9:x.\-]{1,40}$/;
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get("org") ?? "";
  const org = await publicOrg(slug);
  if (!org) return bad("Unknown business.", 404);
  const supabase = await createClient();
  const [{ data: book }, { data: { user } }] = await Promise.all([
    supabase.from("measure_price_book").select("prices, updated_at").eq("organisation_id", org.id).maybeSingle(),
    supabase.auth.getUser(),
  ]);
  let canEdit = false;
  if (user) {
    const { data } = await supabase.rpc("is_org_manager", { org: org.id });
    canEdit = data === true;
  }
  return NextResponse.json({ prices: book?.prices ?? {}, updatedAt: book?.updated_at ?? null, canEdit });
}

export async function PUT(req: Request) {
  const body = (await req.json().catch(() => null)) as { org?: unknown; prices?: unknown } | null;
  const org = await publicOrg(String(body?.org ?? ""));
  if (!org) return bad("Unknown business.", 404);
  const raw = body?.prices;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return bad("No prices to save.");
  const prices: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (v === "" || v == null) continue;
    const n = Number(v);
    if (!KEY.test(k) || !Number.isFinite(n) || n < 0 || n > 100000) return bad(`"${k}" isn't a valid price.`);
    prices[k] = Math.round(n * 100) / 100;
  }
  if (Object.keys(prices).length > 300) return bad("Too many prices.");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return bad("Sign in first.", 401);
  const { data: mgr } = await supabase.rpc("is_org_manager", { org: org.id });
  if (mgr !== true) return bad("Only the business's managers can update the price book.", 403);
  const { data: existing } = await supabase.from("measure_price_book").select("organisation_id").eq("organisation_id", org.id).maybeSingle();
  const { error } = existing
    ? await supabase.from("measure_price_book").update({ prices }).eq("organisation_id", org.id)
    : await supabase.from("measure_price_book").insert({ organisation_id: org.id, prices });
  if (error) return bad(error.message, /24 hours|again after/i.test(error.message) ? 429 : 500);
  const { data: book } = await supabase.from("measure_price_book").select("prices, updated_at").eq("organisation_id", org.id).maybeSingle();
  return NextResponse.json({ prices: book?.prices ?? prices, updatedAt: book?.updated_at ?? null, canEdit: true });
}
