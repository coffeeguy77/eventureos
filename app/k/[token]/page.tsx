import { notFound } from "next/navigation";
import { createServiceClient } from "@/lib/integrations/runtime";
import { ScreenViewer } from "@/components/screens/screen-viewer";
import { loadDisplayMenu, loadPlaylist } from "@/lib/screens/menu";
import { qrSvg } from "@/lib/screens/qr-svg";
import { loadDirectory, type DisplayDirectoryEntry } from "@/lib/screens/directory";
import { fetchWeather } from "@/lib/screens/weather";
import { loadScreenFeeds } from "@/lib/screens/feeds";
import { loadLivePulses } from "@/lib/screens/pulses";

/**
 * Public viewer URL for a single screen. This is what the Chromium kiosk on each Linux mini-PC
 * loads at boot. Server-renders the full state (image/menu/directory + overlays) so the TV shows
 * something within milliseconds of loading, then hands over to the client component which polls
 * every few seconds for changes and animates them.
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
    .select("id, organisation_id, name, orientation, rotate, mode, theme, current_image_url, current_uploaded_at, updated_at, show_clock, clock_timezone, qr_url, qr_label, qr_position, show_weather, weather_lat, weather_lon, weather_label, countdown_label, countdown_target_at, countdown_position, directory_entries_per_page, directory_page_duration_ms")
    .eq("token", token)
    .maybeSingle();

  if (!data) notFound();

  const row = data as unknown as {
    id: string;
    organisation_id: string;
    name: string;
    orientation: "landscape" | "portrait";
    rotate: 0 | 90 | 180 | 270 | null;
    mode: "image" | "menu" | "directory" | null;
    theme: string | null;
    current_image_url: string | null;
    current_uploaded_at: string | null;
    updated_at: string;
    show_clock: boolean | null;
    clock_timezone: string | null;
    qr_url: string | null;
    qr_label: string | null;
    qr_position: "bottom-right" | "bottom-left" | "top-right" | "top-left" | null;
    show_weather: boolean | null;
    weather_lat: number | null;
    weather_lon: number | null;
    weather_label: string | null;
    countdown_label: string | null;
    countdown_target_at: string | null;
    countdown_position: string | null;
    directory_entries_per_page: number | null;
    directory_page_duration_ms: number | null;
  };

  const mode = (row.mode ?? "image") as "image" | "menu" | "directory";
  const tz = row.clock_timezone ?? "Australia/Sydney";

  const [menu, playlist, directoryRaw, qrSvgStr, feeds, weather, pulses] = await Promise.all([
    mode === "menu" ? loadDisplayMenu(supabase, row.id, tz, row.organisation_id) : Promise.resolve(null),
    mode === "image" ? loadPlaylist(supabase, row.id) : Promise.resolve([]),
    mode === "directory" ? loadDirectory(supabase, row.id) : Promise.resolve([]),
    qrSvg(row.qr_url),
    loadScreenFeeds(supabase, row.organisation_id, row.id),
    row.show_weather && row.weather_lat !== null && row.weather_lon !== null
      ? fetchWeather(Number(row.weather_lat), Number(row.weather_lon))
      : Promise.resolve(null),
    loadLivePulses(supabase, row.organisation_id, row.id),
  ]);

  const directory: DisplayDirectoryEntry[] = await Promise.all(
    (directoryRaw ?? []).map(async (e) => ({
      id: e.id,
      name: e.name,
      subtitle: e.subtitle,
      description: e.description,
      logo_url: e.logo_url,
      qr_url: e.qr_url,
      qr_label: e.qr_label,
      qr_svg: e.qr_url ? await qrSvg(e.qr_url) : null,
      hours_line: e.hours_line,
      badge: e.badge,
      accent_color: e.accent_color,
    })),
  );

  const build = (process.env.VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_DEPLOYMENT_ID || "dev").slice(0, 12);

  return (
    <ScreenViewer
      token={token}
      name={row.name}
      orientation={row.orientation}
      initialRotate={(row.rotate ?? 0) as 0 | 90 | 180 | 270}
      initialMode={mode}
      initialTheme={row.theme ?? "bean-culture"}
      initialImageUrl={row.current_image_url}
      initialPlaylist={playlist}
      initialMenu={menu}
      initialDirectory={directory}
      initialDirectoryCfg={{
        entries_per_page: row.directory_entries_per_page ?? 4,
        page_duration_ms: row.directory_page_duration_ms ?? 12000,
      }}
      initialClock={{ show: row.show_clock ?? false, timezone: tz }}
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
      initialWeather={
        weather
          ? {
              temp_c: weather.temp_c,
              code: weather.code,
              label: weather.label,
              location_label: row.weather_label ?? null,
            }
          : null
      }
      initialCountdown={
        row.countdown_target_at && row.countdown_label
          ? {
              label: row.countdown_label,
              target_at: row.countdown_target_at,
              position: (row.countdown_position ?? "top-left") as
                | "top-left"
                | "top-right"
                | "bottom-left"
                | "bottom-right"
                | "top-centre"
                | "bottom-centre",
            }
          : null
      }
      initialFeeds={feeds}
      initialPulses={pulses}
      initialUpdatedAt={`${row.updated_at}:${row.rotate ?? 0}:${mode}`}
      initialBuild={build}
    />
  );
}
