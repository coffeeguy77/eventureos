import { notFound } from "next/navigation";
import { createServiceClient } from "@/lib/integrations/runtime";
import { ScreenViewer } from "@/components/screens/screen-viewer";
import { loadDisplayMenu, loadPlaylist } from "@/lib/screens/menu";
import { qrSvg } from "@/lib/screens/qr-svg";

/**
 * Public viewer URL for a single screen. This is what the Chromium kiosk on each Linux mini-PC
 * loads at boot. No authentication — the unguessable token in the URL is the credential; rotate it
 * via the admin if a URL ever leaks.
 *
 * Server-renders the initial state (image or menu + overlays) so the TV shows something within
 * milliseconds of loading, then hands over to the client component which polls every few seconds
 * for changes and animates them.
 */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const metadata = { title: "Screen", robots: "noindex, nofollow" };

export default async function KioskPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!token || !/^[A-Za-z0-9_-]{6,64}$/.test(token)) notFound();

  const supabase = createServiceClient();
  const { data } = await supabase
    .from("screens")
    .select(
      "id, name, orientation, rotate, mode, current_image_url, current_uploaded_at, updated_at, show_clock, clock_timezone, qr_url, qr_label, qr_position",
    )
    .eq("token", token)
    .maybeSingle();

  if (!data) notFound();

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

  const [menu, playlist, qrSvgStr] = await Promise.all([
    mode === "menu" ? loadDisplayMenu(supabase, row.id) : Promise.resolve(null),
    mode === "image" ? loadPlaylist(supabase, row.id) : Promise.resolve([]),
    qrSvg(row.qr_url),
  ]);

  const build = (process.env.VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_DEPLOYMENT_ID || "dev").slice(0, 12);

  return (
    <ScreenViewer
      token={token}
      name={row.name}
      orientation={row.orientation}
      initialRotate={(row.rotate ?? 0) as 0 | 90 | 180 | 270}
      initialMode={mode}
      initialImageUrl={row.current_image_url}
      initialPlaylist={playlist}
      initialMenu={menu}
      initialClock={{ show: row.show_clock ?? false, timezone: row.clock_timezone ?? "Australia/Sydney" }}
      initialQr={
        row.qr_url && qrSvgStr
          ? {
              url: row.qr_url,
              label: row.qr_label ?? null,
              position: (row.qr_position ?? "bottom-right") as
                | "bottom-right"
                | "bottom-left"
                | "top-right"
                | "top-left",
              svg: qrSvgStr,
            }
          : null
      }
      initialUpdatedAt={`${row.updated_at}:${row.rotate ?? 0}:${mode}`}
      initialBuild={build}
    />
  );
}
