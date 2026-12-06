import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/integrations/runtime";
import { loadDisplayMenu, loadPlaylist } from "@/lib/screens/menu";
import { qrSvg } from "@/lib/screens/qr-svg";

/**
 * Current state for a screen, keyed by its unguessable token. Used by both the viewer page's initial
 * render (when the Chromium kiosk first loads /k/<token>) and by its JS poll loop that checks every
 * few seconds for a change. No authentication: the token itself is the credential.
 *
 * GET /api/screens/current/<token>
 * → 200 { mode, image_url, playlist, menu, show_clock, clock_timezone, qr, rotate, build, updated_at, name, orientation }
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
    .select(
      "id, name, orientation, rotate, mode, current_image_url, current_uploaded_at, updated_at, show_clock, clock_timezone, qr_url, qr_label, qr_position",
    )
    .eq("token", token)
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const row = data as {
    id: string;
    name: string;
    orientation: "landscape" | "portrait";
    rotate: 0 | 90 | 180 | 270 | null;
    mode: "image" | "menu" | null;
    current_image_url: string | null;
    current_uploaded_at: string | null;
    updated_at: string;
    show_clock: boolean | null;
    clock_timezone: string | null;
    qr_url: string | null;
    qr_label: string | null;
    qr_position: "bottom-right" | "bottom-left" | "top-right" | "top-left" | null;
  };

  const mode = row.mode ?? "image";

  // Load menu, playlist, and QR SVG conditionally so we don't hammer the DB for things we won't render.
  const [menu, playlist, qrSvgStr] = await Promise.all([
    mode === "menu" ? loadDisplayMenu(supabase, row.id) : Promise.resolve(null),
    mode === "image" ? loadPlaylist(supabase, row.id) : Promise.resolve([]),
    qrSvg(row.qr_url),
  ]);

  // Current deploy's commit SHA — kiosks reload themselves when this changes so new viewer code
  // ships without any SSH. See screen-viewer.tsx for the reload logic.
  const build = (process.env.VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_DEPLOYMENT_ID || "dev").slice(0, 12);

  return NextResponse.json(
    {
      name: row.name,
      orientation: row.orientation,
      rotate: row.rotate ?? 0,
      mode,
      image_url: row.current_image_url,
      playlist,
      menu,
      show_clock: row.show_clock ?? false,
      clock_timezone: row.clock_timezone ?? "Australia/Sydney",
      qr: row.qr_url && qrSvgStr
        ? {
            url: row.qr_url,
            label: row.qr_label ?? null,
            position: row.qr_position ?? "bottom-right",
            svg: qrSvgStr,
          }
        : null,
      build,
      // The freshness key covers everything the viewer might repaint on. The screens.updated_at
      // column is bumped by triggers whenever menu rows or playlist rows change, so any edit flows
      // through here and the viewer notices on its next poll.
      updated_at: `${row.updated_at}:${row.rotate ?? 0}:${mode}`,
    },
    { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } },
  );
}
