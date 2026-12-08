import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireOrg } from "@/lib/context";
import { getScreen, listHistory, timeAgo, viewerUrl } from "@/lib/screens/core";
import { loadPlaylist } from "@/lib/screens/menu";
import { loadDirectory } from "@/lib/screens/directory";
import { listArtwork } from "@/lib/screens/artwork";
import { FEED_KINDS, feedKindLabel, type FeedKind } from "@/lib/screens/feeds";
import { PageHeader } from "@/components/ui/page-header";
import { ScreenDetail } from "@/components/screens/screen-detail";
import {
  addPlaylistSlide,
  clearScreen,
  deleteScreen,
  publishArtworkToScreen,
  publishImage,
  removePlaylistSlide,
  reorderPlaylistSlides,
  revertToHistory,
  rotateToken,
  toggleFeedOnScreen,
  updatePlaylistSlide,
  updateScreen,
} from "../actions";

export const dynamic = "force-dynamic";

export default async function ScreenDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, org, role } = await requireOrg();
  if (role === "customer") redirect("/dashboard");
  const { id } = await params;

  const screen = await getScreen(supabase, org.id, id);
  if (!screen) notFound();

  const [history, directoryCount, artwork, feedBindings] = await Promise.all([
    listHistory(supabase, org.id, screen.id, 24),
    loadDirectory(supabase, screen.id),
    listArtwork(supabase, org.id, 60),
    supabase
      .from("screen_feed_bindings")
      .select("feed_kind")
      .eq("screen_id", screen.id),
  ]);

  await loadPlaylist(supabase, screen.id); // warm the index (and typecheck the helper's reachability)

  const { data: playlistRows } = await supabase
    .from("screen_playlist")
    .select("id, image_url, duration_ms, media_type, position")
    .eq("screen_id", screen.id)
    .order("position", { ascending: true });
  const playlistWithIds = (playlistRows ?? []).map((r) => ({
    id: (r as { id: string }).id,
    imageUrl: (r as { image_url: string }).image_url,
    durationMs: (r as { duration_ms: number }).duration_ms,
    mediaType: ((r as { media_type?: string }).media_type ?? "image") as "image" | "video",
    position: (r as { position: number }).position,
  }));

  const activeFeedKinds = new Set(
    ((feedBindings.data ?? []) as Array<{ feed_kind: FeedKind }>).map((r) => r.feed_kind),
  );

  const canManage = role === "owner" || role === "admin" || role === "manager";

  return (
    <>
      <div className="mb-3">
        <Link
          href="/screens"
          className="inline-flex items-center gap-1 text-[0.8125rem] font-medium text-ink-muted hover:text-ink"
        >
          <ChevronLeft className="h-4 w-4" />
          All screens
        </Link>
      </div>
      <PageHeader
        eyebrow={screen.orientation === "portrait" ? "Portrait screen" : "Landscape screen"}
        title={screen.name}
        subtitle={`Updated ${timeAgo(screen.current_uploaded_at)}`}
      />

      <ScreenDetail
        screen={{
          id: screen.id,
          name: screen.name,
          orientation: screen.orientation,
          rotate: (screen.rotate ?? 0) as 0 | 90 | 180 | 270,
          mode: (screen.mode ?? "image") as "image" | "menu" | "directory",
          theme: screen.theme ?? "bean-culture",
          notes: screen.notes,
          token: screen.token,
          currentImageUrl: screen.current_image_url,
          currentUploadedAt: screen.current_uploaded_at,
          showClock: screen.show_clock ?? false,
          clockTimezone: screen.clock_timezone ?? "Australia/Sydney",
          qrUrl: screen.qr_url ?? null,
          qrLabel: screen.qr_label ?? null,
          qrPosition: (screen.qr_position ?? "bottom-right") as
            | "bottom-right"
            | "bottom-left"
            | "top-right"
            | "top-left",
          showWeather: screen.show_weather ?? false,
          weatherLat: screen.weather_lat ?? null,
          weatherLon: screen.weather_lon ?? null,
          weatherLabel: screen.weather_label ?? null,
          countdownLabel: screen.countdown_label ?? null,
          countdownTargetAt: screen.countdown_target_at ?? null,
          countdownPosition: (screen.countdown_position ?? "top-left") as
            | "top-left"
            | "top-right"
            | "bottom-left"
            | "bottom-right"
            | "top-centre"
            | "bottom-centre",
          directoryEntriesPerPage: screen.directory_entries_per_page ?? 4,
          directoryPageDurationMs: screen.directory_page_duration_ms ?? 12000,
          directoryEntryCount: directoryCount.length,
          bandEnabled: screen.band_enabled ?? false,
          bandHeightPct: screen.band_height_pct ?? 8,
          bandShowWeather: screen.band_show_weather ?? true,
          bandShowClock: screen.band_show_clock ?? false,
          bandNewsSource: screen.band_news_source ?? null,
          bandNewsCustomUrl: screen.band_news_custom_url ?? null,
          bandNewsLogoUrl: screen.band_news_logo_url ?? null,
          bandTickerSpeedS: screen.band_ticker_speed_s ?? 40,
          bandTickerPace: screen.band_ticker_pace ?? 3,
          bandSafeBottomPct: screen.band_safe_bottom_pct ?? 0,
        }}
        viewerUrl={viewerUrl(screen.token)}
        history={history.map((h) => ({
          id: h.id,
          imageUrl: h.image_url,
          uploadedAtLabel: timeAgo(h.uploaded_at),
          caption: h.caption,
        }))}
        playlist={playlistWithIds}
        artwork={artwork.map((a) => ({
          id: a.id,
          name: a.name,
          imageUrl: a.image_url,
          tags: a.tags ?? [],
        }))}
        feedChoices={FEED_KINDS.map((k) => ({
          kind: k,
          label: feedKindLabel(k),
          active: activeFeedKinds.has(k),
        }))}
        canManage={canManage}
        actions={{
          publishImage,
          revertToHistory,
          rotateToken,
          updateScreen,
          clearScreen,
          deleteScreen,
          addPlaylistSlide,
          updatePlaylistSlide,
          removePlaylistSlide,
          reorderPlaylistSlides,
          publishArtworkToScreen,
          toggleFeedOnScreen,
        }}
      />
    </>
  );
}
