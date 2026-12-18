import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Measure Kit saved jobs for the signed-in person. Runs as that person, so the database only ever hands back
 * their own jobs (row level security on measure_jobs).
 * GET ?kind= lists them · POST {job, kind} saves one · DELETE ?ref=<job id> removes one.
 * kind: "balustrade" (Balustrade Plan), "deck" (Deck Planner) or "pergola" (Pergola Planner).
 */
export const dynamic = "force-dynamic";

const REF = /^[a-z0-9]{4,40}$/;
const KINDS = ["balustrade", "deck", "pergola"] as const;
type Kind = (typeof KINDS)[number];
const kindOf = (v: unknown): Kind => (KINDS.includes(v as Kind) ? (v as Kind) : "balustrade");
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
/** The saved-jobs table not set up yet (database update not run) */
const notReady = (m: string) => /measure_jobs|does not exist|schema cache/i.test(m);
const NOT_READY = "Saving jobs isn't switched on yet. Your work stays on screen; try again later.";

async function who() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function GET(req: Request) {
  const kind = kindOf(new URL(req.url).searchParams.get("kind"));
  const { supabase, user } = await who();
  if (!user) return bad("Sign in to see your saved jobs.", 401);
  const { data, error } = await supabase.from("measure_jobs").select("ref, data, updated_at").eq("user_id", user.id).eq("kind", kind).order("updated_at", { ascending: false }).limit(200);
  if (error) return bad(notReady(error.message) ? NOT_READY : `Your jobs couldn't be loaded: ${error.message}`, 503);
  return NextResponse.json({ jobs: (data ?? []).map((r) => ({ ...(r.data as Record<string, unknown>), id: r.ref })) });
}

export async function POST(req: Request) {
  const { supabase, user } = await who();
  if (!user) return bad("Sign in to save jobs.", 401);
  const body = (await req.json().catch(() => null)) as { job?: Record<string, unknown>; kind?: unknown } | null;
  const kind = kindOf(body?.kind);
  const job = body?.job;
  if (!job || typeof job !== "object" || Array.isArray(job)) return bad("Nothing to save.");
  const ref = String(job.id ?? "");
  if (!REF.test(ref)) return bad("This job has a bad id. Start a new job.");
  if (kind === "balustrade" && (!Array.isArray(job.sides) || job.sides.length > 40)) return bad("A job can have up to 40 sides.");
  if (kind === "deck" && (!job.cfg || typeof job.cfg !== "object" || Array.isArray(job.cfg))) return bad("This deck has no sizes to save.");
  if (kind === "pergola" && (!job.cfg || typeof job.cfg !== "object" || Array.isArray(job.cfg))) return bad("This pergola has no sizes to save.");
  const text = JSON.stringify(job);
  if (text.length > 200000) return bad("This job is too big to save.");
  const name = String(job.name ?? "").slice(0, 200);
  const { error } = await supabase.from("measure_jobs").upsert(
    { user_id: user.id, ref, kind, name, data: job, updated_at: new Date().toISOString() },
    { onConflict: "user_id,ref" },
  );
  if (error) return bad(/200 saved jobs/.test(error.message) ? error.message : notReady(error.message) ? NOT_READY : `Not saved: ${error.message}`, 500);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const { supabase, user } = await who();
  if (!user) return bad("Sign in first.", 401);
  const ref = new URL(req.url).searchParams.get("ref") ?? "";
  if (!REF.test(ref)) return bad("Which job?");
  const { error } = await supabase.from("measure_jobs").delete().eq("user_id", user.id).eq("ref", ref);
  if (error) return bad(`Not deleted: ${error.message}`, 500);
  return NextResponse.json({ ok: true });
}
