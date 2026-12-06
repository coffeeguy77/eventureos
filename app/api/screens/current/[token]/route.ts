import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/integrations/runtime";

/**
 * Current image for a screen, keyed by its unguessable token. Used by both the viewer page's initial
 * render (when the Chromium kiosk first loads /k/<token>) and by its JS poll loop that checks every
 * few seconds for a new image. No authentication: the token itself is the credential.
 *
 * GET /api/screens/current/<token>
 * → 200 { image_url: string | null, orientation: "landscape" | "portrait", updated_at: string, name: string }
 * → 404 when the token is unknown
 */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!token || !/^[A-Za-z0-9_-]{6,64}$/.test(token)) {
    return NextResponse.json({ error: "Bad token" }, { status: 400 });
  }

  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("screens")
    .select("id, name, orientation, rotate, current_image_url, current_uploaded_at, updated_at")
    .eq("token", token)
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const row = data as {
    id: string;
    name: string;
    orientation: "landscape" | "portrait";
    rotate: 0 | 90 | 180 | 270 | null;
    current_image_url: string | null;
    current_uploaded_at: string | null;
    updated_at: string;
  };

  // The current deploy's commit SHA — if a kiosk's baked-in value differs on the next poll, it
  // reloads itself so new viewer code (e.g. rotation, future features) takes effect without SSH.
  const build = (process.env.VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_DEPLOYMENT_ID || "dev").slice(0, 12);

  // No caching: the whole point of the poll is to notice new uploads promptly.
  return NextResponse.json(
    {
      name: row.name,
      orientation: row.orientation,
      rotate: row.rotate ?? 0,
      image_url: row.current_image_url,
      build,
      // Include rotate in the freshness key so a rotation change triggers a repaint on the next poll.
      updated_at: `${row.current_uploaded_at ?? row.updated_at}:${row.rotate ?? 0}`,
    },
    { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } },
  );
}
