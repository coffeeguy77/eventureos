import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireOrg } from "@/lib/context";
import { getScreen, listHistory, timeAgo, viewerUrl } from "@/lib/screens/core";
import { loadPlaylist } from "@/lib/screens/menu";
import { PageHeader } from "@/components/ui/page-header";
import { ScreenDetail } from "@/components/screens/screen-detail";
import {
  addPlaylistSlide,
  clearScreen,
  deleteScreen,
  publishImage,
  removePlaylistSlide,
  revertToHistory,
  rotateToken,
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

  const [history, playlist] = await Promise.all([
    listHistory(supabase, org.id, screen.id, 24),
    loadPlaylist(supabase, screen.id),
  ]);

  // Load the playlist with the row ids too (loadPlaylist returns only the display payload).
  const { data: playlistRows } = await supabase
    .from("screen_playlist")
    .select("id, image_url, duration_ms, position")
    .eq("screen_id", screen.id)
    .order("position", { ascending: true });
  const playlistWithIds = (playlistRows ?? []).map((r) => ({
    id: (r as { id: string }).id,
    imageUrl: (r as { image_url: string }).image_url,
    durationMs: (r as { duration_ms: number }).duration_ms,
    position: (r as { position: number }).position,
  }));
  void playlist;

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
          mode: (screen.mode ?? "image") as "image" | "menu",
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
        }}
        viewerUrl={viewerUrl(screen.token)}
        history={history.map((h) => ({
          id: h.id,
          imageUrl: h.image_url,
          uploadedAtLabel: timeAgo(h.uploaded_at),
          caption: h.caption,
        }))}
        playlist={playlistWithIds}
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
        }}
      />
    </>
  );
}
