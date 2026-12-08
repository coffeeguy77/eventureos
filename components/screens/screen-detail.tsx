"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import {
  Building2,
  Clock,
  CloudSun,
  Copy,
  ExternalLink,
  Film,
  History,
  Image as ImageIcon,
  LayoutGrid,
  Library,
  Loader2,
  Newspaper,
  Palette,
  Plus,
  QrCode,
  RefreshCcw,
  Timer,
  Trash2,
  Upload,
  UtensilsCrossed,
  Zap,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { MAX_UPLOAD_BYTES } from "@/lib/screens/core";
import { THEMES, THEME_KEYS, type ThemeKey } from "@/lib/screens/themes";
import type { FeedKind } from "@/lib/screens/feeds";
import { SortableFormList, SortableHandle, type DragHandleProps } from "./sortable";

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Shared types
// ────────────────────────────────────────────────────────────────────────────────────────────────
type Orientation = "landscape" | "portrait";
type Rotation = 0 | 90 | 180 | 270;
type Mode = "image" | "menu" | "directory";
type QrPos = "bottom-right" | "bottom-left" | "top-right" | "top-left";
type CountdownPos = "top-left" | "top-right" | "bottom-left" | "bottom-right" | "top-centre" | "bottom-centre";

type Screen = {
  id: string;
  name: string;
  orientation: Orientation;
  rotate: Rotation;
  mode: Mode;
  theme: string;
  notes: string | null;
  token: string;
  currentImageUrl: string | null;
  currentUploadedAt: string | null;
  showClock: boolean;
  clockTimezone: string;
  qrUrl: string | null;
  qrLabel: string | null;
  qrPosition: QrPos;
  showWeather: boolean;
  weatherLat: number | null;
  weatherLon: number | null;
  weatherLabel: string | null;
  countdownLabel: string | null;
  countdownTargetAt: string | null;
  countdownPosition: CountdownPos;
  directoryEntriesPerPage: number;
  directoryPageDurationMs: number;
  directoryEntryCount: number;
  bandEnabled: boolean;
  bandHeightPct: number;
  bandShowWeather: boolean;
  bandShowClock: boolean;
  bandNewsSource: string | null;
  bandNewsCustomUrl: string | null;
  bandNewsLogoUrl: string | null;
  bandTickerSpeedS: number;
  bandTickerPace: number;
  bandSafeBottomPct: number;
};

type HistoryItem = { id: string; imageUrl: string; uploadedAtLabel: string; caption: string | null };
type PlaylistSlide = {
  id: string;
  imageUrl: string;
  durationMs: number;
  mediaType: "image" | "video";
  position: number;
};
type ArtworkCard = { id: string; name: string; imageUrl: string; tags: string[] };
type FeedChoice = { kind: FeedKind; label: string; active: boolean };

type Actions = {
  publishImage: (fd: FormData) => Promise<void>;
  revertToHistory: (fd: FormData) => Promise<void>;
  rotateToken: (fd: FormData) => Promise<void>;
  updateScreen: (fd: FormData) => Promise<void>;
  clearScreen: (fd: FormData) => Promise<void>;
  deleteScreen: (fd: FormData) => Promise<void>;
  addPlaylistSlide: (fd: FormData) => Promise<void>;
  updatePlaylistSlide: (fd: FormData) => Promise<void>;
  removePlaylistSlide: (fd: FormData) => Promise<void>;
  reorderPlaylistSlides: (fd: FormData) => Promise<void>;
  publishArtworkToScreen: (fd: FormData) => Promise<void>;
  toggleFeedOnScreen: (fd: FormData) => Promise<void>;
};

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Top-level
// ────────────────────────────────────────────────────────────────────────────────────────────────
export function ScreenDetail({
  screen,
  viewerUrl,
  history,
  playlist,
  artwork,
  feedChoices,
  canManage,
  actions,
}: {
  screen: Screen;
  viewerUrl: string;
  history: HistoryItem[];
  playlist: PlaylistSlide[];
  artwork: ArtworkCard[];
  feedChoices: FeedChoice[];
  canManage: boolean;
  actions: Actions;
}) {
  return (
    <div className="grid gap-5">
      <ModePicker screen={screen} updateScreen={actions.updateScreen} />

      {screen.mode === "image" && (
        <ImageModePanel
          screen={screen}
          history={history}
          playlist={playlist}
          artwork={artwork}
          canManage={canManage}
          actions={actions}
        />
      )}
      {screen.mode === "menu" && <MenuModePanel screen={screen} viewerUrl={viewerUrl} />}
      {screen.mode === "directory" && <DirectoryModePanel screen={screen} updateScreen={actions.updateScreen} />}

      <ThemePickerCard screen={screen} updateScreen={actions.updateScreen} />

      <div className="grid gap-5 lg:grid-cols-2">
        <ClockCard screen={screen} updateScreen={actions.updateScreen} />
        <WeatherCard screen={screen} updateScreen={actions.updateScreen} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <QrCard screen={screen} updateScreen={actions.updateScreen} />
        <CountdownCard screen={screen} updateScreen={actions.updateScreen} />
      </div>

      <FeedsCard screen={screen} feedChoices={feedChoices} toggleFeedOnScreen={actions.toggleFeedOnScreen} />

      <BottomBandCard screen={screen} updateScreen={actions.updateScreen} />

      <div className="grid gap-5 lg:grid-cols-2">
        <ViewerUrlCard screen={screen} viewerUrl={viewerUrl} canManage={canManage} rotateToken={actions.rotateToken} />
        <RotationCard screen={screen} updateScreen={actions.updateScreen} />
      </div>

      <ScreenDetailsForm screen={screen} updateScreen={actions.updateScreen} />

      {canManage && (
        <form
          action={actions.deleteScreen}
          className="rounded-xl border border-red-500/30 bg-surface p-4 sm:p-5"
          onSubmit={(e) => {
            if (!confirm("Delete this screen? Everything attached — menus, playlist, directory — goes with it.")) e.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={screen.id} />
          <div className="mb-1 text-[0.75rem] font-medium uppercase tracking-wider text-red-500/90">Danger zone</div>
          <p className="text-[0.8125rem] text-ink-muted">
            Removes the screen entry and everything attached to it. The physical TV will show "no image yet" until
            it's pointed at a different screen.
          </p>
          <button
            type="submit"
            className="mt-3 inline-flex items-center gap-2 rounded-lg border border-red-500/40 bg-transparent px-3 py-2 text-[0.8125rem] font-semibold text-red-500 hover:bg-red-500/10"
          >
            <Trash2 className="h-4 w-4" />
            Delete screen
          </button>
        </form>
      )}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Mode picker — three pill buttons now
// ────────────────────────────────────────────────────────────────────────────────────────────────
function ModePicker({ screen, updateScreen }: { screen: Screen; updateScreen: (fd: FormData) => Promise<void> }) {
  const options: { value: Mode; label: string; sub: string; icon: React.ReactNode }[] = [
    {
      value: "image",
      label: "Image / playlist",
      sub: "Upload artwork — rotate through several with crossfades. Video works too.",
      icon: <ImageIcon className="h-5 w-5" />,
    },
    {
      value: "menu",
      label: "Menu board",
      sub: "Data-driven menu — edit prices once, every TV updates. Dayparting supported.",
      icon: <UtensilsCrossed className="h-5 w-5" />,
    },
    {
      value: "directory",
      label: "Directory",
      sub: "Paginated rotator of tenant businesses, each with logo, hours and a QR code.",
      icon: <Building2 className="h-5 w-5" />,
    },
  ];
  return (
    <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="mb-3 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
        What's on this screen?
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        {options.map((opt) => {
          const active = screen.mode === opt.value;
          return (
            <form key={opt.value} action={updateScreen}>
              <input type="hidden" name="id" value={screen.id} />
              <input type="hidden" name="mode" value={opt.value} />
              <button
                type="submit"
                aria-pressed={active}
                className={[
                  "flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-left transition",
                  active
                    ? "border-ink bg-canvas text-ink shadow-sm"
                    : "border-line bg-canvas text-ink-muted hover:border-ink-muted hover:text-ink",
                ].join(" ")}
              >
                <div className={active ? "text-ink" : "text-ink-muted"}>{opt.icon}</div>
                <div>
                  <div className="text-[0.9375rem] font-semibold text-ink">{opt.label}</div>
                  <div className="mt-0.5 text-[0.75rem] text-ink-faint">{opt.sub}</div>
                </div>
              </button>
            </form>
          );
        })}
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Image mode (unchanged shape, but now supports video via upload MIME and shows artwork library)
// ────────────────────────────────────────────────────────────────────────────────────────────────
function ImageModePanel({
  screen,
  history,
  playlist,
  artwork,
  canManage,
  actions,
}: {
  screen: Screen;
  history: HistoryItem[];
  playlist: PlaylistSlide[];
  artwork: ArtworkCard[];
  canManage: boolean;
  actions: Actions;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(screen.currentImageUrl);
  const [addToPlaylist, setAddToPlaylist] = useState(false);

  async function uploadAndApply(file: File) {
    setError(null);
    const isImage = /^image\/(png|jpeg|webp|gif)$/.test(file.type);
    const isVideo = /^video\/(mp4|webm)$/.test(file.type);
    if (!isImage && !isVideo) {
      setError("Use JPG/PNG/WebP/GIF for images, or MP4/WebM for video.");
      return;
    }
    if (!isVideo && file.size > MAX_UPLOAD_BYTES) {
      setError("That image is too big — keep it under 10 MB.");
      return;
    }
    // Videos get a bigger allowance (100 MB per bucket setting).
    if (isVideo && file.size > 100 * 1024 * 1024) {
      setError("That video is over 100 MB — compress it first.");
      return;
    }
    setBusy(true);
    try {
      let blob: Blob = file;
      let ext =
        file.type === "image/png" ? "png"
        : file.type === "image/gif" ? "gif"
        : file.type === "image/webp" ? "webp"
        : file.type === "video/mp4" ? "mp4"
        : file.type === "video/webm" ? "webm"
        : "jpg";
      if (isImage && file.type !== "image/gif") {
        try {
          const bmp = await createImageBitmap(file);
          const scale = Math.min(1, 2160 / Math.max(bmp.width, bmp.height));
          if (scale < 1 || file.size > 2_500_000) {
            const w = Math.round(bmp.width * scale);
            const h = Math.round(bmp.height * scale);
            const canvas = document.createElement("canvas");
            canvas.width = w;
            canvas.height = h;
            canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
            const keepPng = file.type === "image/png" && file.size < 1_500_000;
            const out = await new Promise<Blob | null>((res) =>
              canvas.toBlob(res, keepPng ? "image/png" : "image/webp", 0.88),
            );
            if (out) {
              blob = out;
              ext = keepPng ? "png" : "webp";
            }
          }
        } catch {
          /* fall through */
        }
      }

      const supabase = createClient();
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user?.id) throw new Error("You're not signed in.");
      const { data: row, error: lookupErr } = await supabase
        .from("screens")
        .select("organisation_id")
        .eq("id", screen.id)
        .maybeSingle();
      if (lookupErr || !row) throw new Error("Couldn't find this screen.");
      const orgId = (row as { organisation_id: string }).organisation_id;
      const path = `${orgId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage.from("screens").upload(path, blob, {
        contentType: blob.type || file.type,
        cacheControl: "604800",
        upsert: false,
      });
      if (upErr) {
        throw new Error(
          /row-level security|not authorized|unauthorized/i.test(upErr.message)
            ? "Your role can't upload images here."
            : upErr.message,
        );
      }
      const publicUrl = supabase.storage.from("screens").getPublicUrl(path).data.publicUrl;

      if (isVideo || addToPlaylist || playlist.length > 0) {
        const fd = new FormData();
        fd.set("screen_id", screen.id);
        fd.set("image_url", publicUrl);
        fd.set("duration_ms", isVideo ? "20000" : "10000");
        fd.set("media_type", isVideo ? "video" : "image");
        await actions.addPlaylistSlide(fd);
      } else {
        const fd = new FormData();
        fd.set("id", screen.id);
        fd.set("image_url", publicUrl);
        await actions.publishImage(fd);
        setPreview(publicUrl);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    await uploadAndApply(f);
  }

  const hasPlaylist = playlist.length > 0;

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <div className="lg:col-span-3">
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <div
            className="relative bg-ink/90"
            style={{ aspectRatio: screen.orientation === "portrait" ? "9 / 16" : "16 / 9" }}
          >
            {hasPlaylist ? (
              <div className="flex h-full w-full items-center justify-center text-ink-faint">
                <div className="text-center">
                  <div className="text-[0.8125rem] font-semibold uppercase tracking-wider text-ink-muted">
                    Playlist mode
                  </div>
                  <div className="mt-1 text-[0.75rem]">
                    {playlist.length} slide{playlist.length === 1 ? "" : "s"} rotating on the TV
                  </div>
                </div>
              </div>
            ) : preview ? (
              <img src={preview} alt="" className="h-full w-full object-contain" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-ink-faint">
                <div className="text-center text-[0.8125rem] font-mono opacity-80">no image yet</div>
              </div>
            )}
            {busy && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/55 text-white backdrop-blur-sm">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-line p-3 sm:p-4">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm"
              className="sr-only"
              onChange={onPickFile}
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-[0.875rem] font-semibold text-canvas hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              {hasPlaylist ? "Add to playlist" : preview ? "Replace image" : "Upload image or video"}
            </button>
            {!hasPlaylist && preview && (
              <label className="inline-flex cursor-pointer items-center gap-2 text-[0.75rem] text-ink-muted hover:text-ink">
                <input
                  type="checkbox"
                  checked={addToPlaylist}
                  onChange={(e) => setAddToPlaylist(e.target.checked)}
                  className="h-3.5 w-3.5 accent-ink"
                />
                Start a playlist instead
              </label>
            )}
            {preview && !hasPlaylist && canManage && (
              <form
                action={(fd) => {
                  setPreview(null);
                  startTransition(() => void actions.clearScreen(fd));
                }}
              >
                <input type="hidden" name="id" value={screen.id} />
                <button
                  type="submit"
                  disabled={busy || isPending}
                  className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2.5 text-[0.875rem] font-medium text-ink-muted hover:bg-canvas hover:text-ink disabled:opacity-50"
                >
                  <ImageIcon className="h-4 w-4" />
                  Clear
                </button>
              </form>
            )}
            {error && <p className="basis-full text-[0.8125rem] font-medium text-red-500">{error}</p>}
          </div>
        </div>

        {hasPlaylist && (
          <div className="mt-5 rounded-xl border border-line bg-surface p-3 sm:p-4">
            <div className="mb-3 flex items-center gap-2 text-[0.8125rem] font-semibold uppercase tracking-wider text-ink-muted">
              <LayoutGrid className="h-4 w-4" />
              Playlist · {playlist.length} slide{playlist.length === 1 ? "" : "s"}
            </div>
            <SortableFormList
              items={playlist}
              action={actions.reorderPlaylistSlides}
              hiddenFields={{ screen_id: screen.id }}
              className="grid gap-2"
            >
              {(slide, _idx, handle) => (
                <PlaylistSlideRow
                  slide={slide}
                  orientation={screen.orientation}
                  screenId={screen.id}
                  actions={actions}
                  dragHandle={handle}
                />
              )}
            </SortableFormList>
          </div>
        )}

        {history.length > 0 && (
          <div className="mt-5 rounded-xl border border-line bg-surface p-3 sm:p-4">
            <div className="mb-3 flex items-center gap-2 text-[0.8125rem] font-semibold uppercase tracking-wider text-ink-muted">
              <History className="h-4 w-4" />
              Recent uploads
            </div>
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
              {history.map((h) => (
                <li key={h.id}>
                  <form action={actions.revertToHistory} className="block">
                    <input type="hidden" name="screen_id" value={screen.id} />
                    <input type="hidden" name="history_id" value={h.id} />
                    <button
                      type="submit"
                      title={`Revert to this image (${h.uploadedAtLabel})`}
                      className="group block w-full overflow-hidden rounded-md border border-line bg-ink/90 transition hover:border-ink-muted"
                      style={{ aspectRatio: screen.orientation === "portrait" ? "9 / 16" : "16 / 9" }}
                    >
                      <img src={h.imageUrl} alt="" className="h-full w-full object-contain transition group-hover:opacity-90" loading="lazy" />
                    </button>
                  </form>
                  <div className="mt-1 text-center text-[0.6875rem] text-ink-faint">{h.uploadedAtLabel}</div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {artwork.length > 0 && (
          <div className="mt-5 rounded-xl border border-line bg-surface p-3 sm:p-4">
            <div className="mb-3 flex items-center justify-between gap-2 text-[0.8125rem] font-semibold uppercase tracking-wider text-ink-muted">
              <div className="flex items-center gap-2">
                <Library className="h-4 w-4" />
                Artwork library
              </div>
              <Link href="/screens/artwork" className="text-[0.75rem] font-medium text-ink-muted hover:text-ink">
                Manage →
              </Link>
            </div>
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
              {artwork.map((a) => (
                <li key={a.id}>
                  <form action={actions.publishArtworkToScreen}>
                    <input type="hidden" name="screen_id" value={screen.id} />
                    <input type="hidden" name="image_url" value={a.imageUrl} />
                    <button
                      type="submit"
                      title={`Use "${a.name}"`}
                      className="group block w-full overflow-hidden rounded-md border border-line bg-ink/90 transition hover:border-ink-muted"
                      style={{ aspectRatio: screen.orientation === "portrait" ? "9 / 16" : "16 / 9" }}
                    >
                      <img src={a.imageUrl} alt={a.name} className="h-full w-full object-contain transition group-hover:opacity-90" loading="lazy" />
                    </button>
                  </form>
                  <div className="mt-1 truncate text-center text-[0.6875rem] text-ink-muted" title={a.name}>{a.name}</div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="lg:col-span-2">
        <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
          <div className="mb-2 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
            Image &amp; video mode
          </div>
          <ul className="grid gap-2 text-[0.8125rem] text-ink-muted">
            <li className="flex gap-2">
              <span className="text-ink-faint">•</span>
              <span>Upload still images (JPG/PNG/WebP/GIF) or short videos (MP4/WebM up to 100MB).</span>
            </li>
            <li className="flex gap-2">
              <span className="text-ink-faint">•</span>
              <span>Playlists crossfade between slides — video plays through, image sticks for its duration.</span>
            </li>
            <li className="flex gap-2">
              <span className="text-ink-faint">•</span>
              <span>Artwork library lets you reuse images across every screen without re-uploading.</span>
            </li>
          </ul>
          <Link
            href="/screens/artwork"
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-3 py-2 text-[0.8125rem] font-medium text-ink hover:bg-surface"
          >
            <Library className="h-3.5 w-3.5" />
            Open artwork library
          </Link>
        </div>
      </div>
    </div>
  );
}

function PlaylistSlideRow({
  slide,
  orientation,
  screenId,
  actions,
  dragHandle,
}: {
  slide: PlaylistSlide;
  orientation: Orientation;
  screenId: string;
  actions: Actions;
  dragHandle: DragHandleProps;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-line bg-canvas p-2">
      <SortableHandle dragHandleProps={dragHandle} />
      <div
        className="shrink-0 overflow-hidden rounded-md bg-ink/90"
        style={{ width: 96, aspectRatio: orientation === "portrait" ? "9 / 16" : "16 / 9" }}
      >
        {slide.mediaType === "video" ? (
          <div className="flex h-full w-full items-center justify-center text-ink-faint">
            <Film className="h-5 w-5 opacity-70" />
          </div>
        ) : (
          <img src={slide.imageUrl} alt="" className="h-full w-full object-contain" />
        )}
      </div>
      <form action={actions.updatePlaylistSlide} className="flex flex-1 flex-wrap items-center gap-2">
        <input type="hidden" name="id" value={slide.id} />
        <input type="hidden" name="screen_id" value={screenId} />
        <label className="flex items-center gap-1 text-[0.75rem] text-ink-muted">
          <Timer className="h-3.5 w-3.5" />
          Show for
          <input
            name="duration_ms"
            type="number"
            min={2000}
            max={300000}
            step={1000}
            defaultValue={slide.durationMs}
            className="w-20 rounded-md border border-line bg-surface px-2 py-1 text-[0.8125rem] text-ink focus:border-ink focus:outline-none"
          />
          <span>ms ({Math.round(slide.durationMs / 1000)}s)</span>
        </label>
        {slide.mediaType === "video" && (
          <span className="inline-flex items-center gap-1 rounded-sm bg-amber-500/20 px-1.5 py-0.5 text-[0.625rem] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            <Film className="h-3 w-3" />
            Video
          </span>
        )}
        <button type="submit" className="rounded-md border border-line bg-surface px-2.5 py-1 text-[0.75rem] font-medium text-ink hover:bg-canvas">
          Save
        </button>
      </form>
      <form
        action={actions.removePlaylistSlide}
        onSubmit={(e) => {
          if (!confirm("Remove this slide from the playlist?")) e.preventDefault();
        }}
      >
        <input type="hidden" name="id" value={slide.id} />
        <input type="hidden" name="screen_id" value={screenId} />
        <button type="submit" className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-canvas p-1.5 text-red-500/90 hover:bg-red-500/10" title="Remove slide">
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Menu mode / Directory mode panels
// ────────────────────────────────────────────────────────────────────────────────────────────────
function MenuModePanel({ screen, viewerUrl }: { screen: Screen; viewerUrl: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-5 sm:p-6">
      <div className="flex items-start gap-4">
        <div className="shrink-0 rounded-lg border border-line bg-canvas p-3">
          <UtensilsCrossed className="h-6 w-6 text-ink" />
        </div>
        <div className="flex-1">
          <div className="text-[1.0625rem] font-semibold text-ink">Menu board</div>
          <p className="mt-1 text-[0.875rem] text-ink-muted">
            Build the menu as sections and items. Each item can have flat or S/R/L prices. Dayparting lets you
            schedule breakfast, lunch and dinner versions — the TV picks the right one by the clock.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Link
              href={`/screens/${screen.id}/menu`}
              className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-[0.875rem] font-semibold text-canvas hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              Open menu editor
            </Link>
            <a href={viewerUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-3 py-2 text-[0.8125rem] font-medium text-ink hover:bg-surface">
              <ExternalLink className="h-3.5 w-3.5" />
              Open viewer
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

function DirectoryModePanel({ screen, updateScreen }: { screen: Screen; updateScreen: (fd: FormData) => Promise<void> }) {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="rounded-xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <div className="shrink-0 rounded-lg border border-line bg-canvas p-3">
            <Building2 className="h-6 w-6 text-ink" />
          </div>
          <div className="flex-1">
            <div className="text-[1.0625rem] font-semibold text-ink">Directory</div>
            <p className="mt-1 text-[0.875rem] text-ink-muted">
              {screen.directoryEntryCount > 0
                ? `${screen.directoryEntryCount} entr${screen.directoryEntryCount === 1 ? "y" : "ies"} on this screen. The TV paginates through them with crossfades.`
                : "Add tenant businesses, each with logo, hours, description and their own QR code."}
            </p>
            <div className="mt-4">
              <Link
                href={`/screens/${screen.id}/directory`}
                className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-[0.875rem] font-semibold text-canvas hover:opacity-90"
              >
                <Plus className="h-4 w-4" />
                Open directory editor
              </Link>
            </div>
          </div>
        </div>
      </div>
      <form action={updateScreen} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
        <input type="hidden" name="id" value={screen.id} />
        <div className="mb-1 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">Pagination</div>
        <label className="mt-3 grid gap-1.5">
          <span className="text-[0.75rem] font-medium text-ink-muted">Entries per page</span>
          <input
            name="directory_entries_per_page"
            type="number"
            min={1}
            max={12}
            defaultValue={screen.directoryEntriesPerPage}
            className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
          />
        </label>
        <label className="mt-3 grid gap-1.5">
          <span className="text-[0.75rem] font-medium text-ink-muted">Page duration (ms)</span>
          <input
            name="directory_page_duration_ms"
            type="number"
            min={3000}
            max={120000}
            step={1000}
            defaultValue={screen.directoryPageDurationMs}
            className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
          />
          <span className="text-[0.6875rem] text-ink-faint">
            Currently {Math.round(screen.directoryPageDurationMs / 1000)}s per page.
          </span>
        </label>
        <button type="submit" className="mt-3 rounded-lg bg-ink px-4 py-2 text-[0.8125rem] font-semibold text-canvas hover:opacity-90">
          Save
        </button>
      </form>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Theme picker
// ────────────────────────────────────────────────────────────────────────────────────────────────
function ThemePickerCard({ screen, updateScreen }: { screen: Screen; updateScreen: (fd: FormData) => Promise<void> }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="mb-1 flex items-center gap-2 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
        <Palette className="h-3.5 w-3.5" />
        Theme
      </div>
      <p className="text-[0.75rem] text-ink-faint">The look &amp; feel on the TV. Applies to every mode.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-5">
        {THEME_KEYS.map((key) => {
          const t = THEMES[key];
          const active = screen.theme === key;
          return (
            <form key={key} action={updateScreen}>
              <input type="hidden" name="id" value={screen.id} />
              <input type="hidden" name="theme" value={key} />
              <button
                type="submit"
                aria-pressed={active}
                className={[
                  "group flex w-full flex-col overflow-hidden rounded-lg border text-left transition",
                  active
                    ? "border-ink shadow-sm"
                    : "border-line hover:border-ink-muted",
                ].join(" ")}
              >
                <div className="h-14 w-full" style={{ background: t.bg }}>
                  <div className="flex h-full items-end gap-1 p-2">
                    <div style={{ width: 14, height: 14, borderRadius: 3, background: t.accent }} />
                    <div style={{ width: 14, height: 14, borderRadius: 3, background: t.ink, opacity: 0.85 }} />
                    <div style={{ width: 14, height: 14, borderRadius: 3, background: t.inkMuted, opacity: 0.6 }} />
                  </div>
                </div>
                <div className="bg-canvas px-2 py-1.5">
                  <div className="text-[0.8125rem] font-semibold text-ink">{THEMES[key as ThemeKey].label}</div>
                  <div className="text-[0.6875rem] text-ink-faint line-clamp-2">{t.description}</div>
                </div>
              </button>
            </form>
          );
        })}
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Overlay cards
// ────────────────────────────────────────────────────────────────────────────────────────────────
function ClockCard({ screen, updateScreen }: { screen: Screen; updateScreen: (fd: FormData) => Promise<void> }) {
  return (
    <form action={updateScreen} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <input type="hidden" name="id" value={screen.id} />
      <div className="flex items-center gap-2 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
        <Clock className="h-3.5 w-3.5" />
        Clock overlay
      </div>
      <p className="mt-1 text-[0.75rem] text-ink-faint">Time + day in the top-right corner.</p>
      <label className="mt-3 flex cursor-pointer items-start gap-2">
        <input type="checkbox" name="show_clock" defaultChecked={screen.showClock} className="mt-0.5 h-4 w-4 accent-ink" />
        <span className="text-[0.8125rem] font-semibold text-ink">Show clock on this screen</span>
      </label>
      {/* Hidden sibling so an UNCHECKED checkbox still submits a value — fd.get returns the checkbox's "on" first when ticked. */}
      <input type="hidden" name="show_clock" value="off" />
      <label className="mt-3 grid gap-1.5">
        <span className="text-[0.75rem] font-medium text-ink-muted">Timezone</span>
        <input
          name="clock_timezone"
          defaultValue={screen.clockTimezone}
          placeholder="Australia/Sydney"
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
        />
      </label>
      <button type="submit" className="mt-3 rounded-lg bg-ink px-4 py-2 text-[0.8125rem] font-semibold text-canvas hover:opacity-90">Save</button>
    </form>
  );
}

function WeatherCard({ screen, updateScreen }: { screen: Screen; updateScreen: (fd: FormData) => Promise<void> }) {
  return (
    <form action={updateScreen} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <input type="hidden" name="id" value={screen.id} />
      <div className="flex items-center gap-2 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
        <CloudSun className="h-3.5 w-3.5" />
        Weather overlay
      </div>
      <p className="mt-1 text-[0.75rem] text-ink-faint">
        Pulled live from Open-Meteo (no API key). Updates every ~10 minutes. Canberra is -35.28, 149.13.
      </p>
      <label className="mt-3 flex cursor-pointer items-start gap-2">
        <input type="checkbox" name="show_weather" defaultChecked={screen.showWeather} className="mt-0.5 h-4 w-4 accent-ink" />
        <span className="text-[0.8125rem] font-semibold text-ink">Show weather on this screen</span>
      </label>
      <input type="hidden" name="show_weather" value="off" />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5">
          <span className="text-[0.75rem] font-medium text-ink-muted">Latitude</span>
          <input
            name="weather_lat"
            type="text"
            inputMode="decimal"
            defaultValue={screen.weatherLat === null ? "" : String(screen.weatherLat)}
            placeholder="-35.28"
            className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
          />
        </label>
        <label className="grid gap-1.5">
          <span className="text-[0.75rem] font-medium text-ink-muted">Longitude</span>
          <input
            name="weather_lon"
            type="text"
            inputMode="decimal"
            defaultValue={screen.weatherLon === null ? "" : String(screen.weatherLon)}
            placeholder="149.13"
            className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
          />
        </label>
      </div>
      <label className="mt-3 grid gap-1.5">
        <span className="text-[0.75rem] font-medium text-ink-muted">Label (optional)</span>
        <input
          name="weather_label"
          defaultValue={screen.weatherLabel ?? ""}
          maxLength={60}
          placeholder="Canberra"
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
        />
      </label>
      <button type="submit" className="mt-3 rounded-lg bg-ink px-4 py-2 text-[0.8125rem] font-semibold text-canvas hover:opacity-90">Save</button>
    </form>
  );
}

function QrCard({ screen, updateScreen }: { screen: Screen; updateScreen: (fd: FormData) => Promise<void> }) {
  const positions: { value: QrPos; label: string }[] = [
    { value: "bottom-right", label: "Bottom right" },
    { value: "bottom-left", label: "Bottom left" },
    { value: "top-right", label: "Top right" },
    { value: "top-left", label: "Top left" },
  ];
  return (
    <form action={updateScreen} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <input type="hidden" name="id" value={screen.id} />
      <div className="flex items-center gap-2 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
        <QrCode className="h-3.5 w-3.5" />
        QR code block
      </div>
      <p className="mt-1 text-[0.75rem] text-ink-faint">Scan-me square pinned to any corner.</p>
      <label className="mt-3 grid gap-1.5">
        <span className="text-[0.75rem] font-medium text-ink-muted">URL</span>
        <input
          name="qr_url"
          defaultValue={screen.qrUrl ?? ""}
          placeholder="https://app.beanculture.com.au"
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
        />
      </label>
      <label className="mt-3 grid gap-1.5">
        <span className="text-[0.75rem] font-medium text-ink-muted">Label underneath (optional)</span>
        <input
          name="qr_label"
          defaultValue={screen.qrLabel ?? ""}
          placeholder="Order here"
          maxLength={60}
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
        />
      </label>
      <label className="mt-3 grid gap-1.5">
        <span className="text-[0.75rem] font-medium text-ink-muted">Position</span>
        <select
          name="qr_position"
          defaultValue={screen.qrPosition}
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
        >
          {positions.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>
      </label>
      <button type="submit" className="mt-3 rounded-lg bg-ink px-4 py-2 text-[0.8125rem] font-semibold text-canvas hover:opacity-90">Save</button>
    </form>
  );
}

function CountdownCard({ screen, updateScreen }: { screen: Screen; updateScreen: (fd: FormData) => Promise<void> }) {
  const positions: { value: CountdownPos; label: string }[] = [
    { value: "top-left", label: "Top left" },
    { value: "top-centre", label: "Top centre" },
    { value: "top-right", label: "Top right" },
    { value: "bottom-left", label: "Bottom left" },
    { value: "bottom-centre", label: "Bottom centre" },
    { value: "bottom-right", label: "Bottom right" },
  ];
  // `datetime-local` wants YYYY-MM-DDTHH:MM (no timezone).
  const localValue = screen.countdownTargetAt
    ? new Date(screen.countdownTargetAt).toISOString().slice(0, 16)
    : "";
  return (
    <form action={updateScreen} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <input type="hidden" name="id" value={screen.id} />
      <div className="flex items-center gap-2 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
        <Zap className="h-3.5 w-3.5" />
        Countdown widget
      </div>
      <p className="mt-1 text-[0.75rem] text-ink-faint">
        Counts down to a moment ("Happy hour", "Last orders"). Clear the fields to hide it.
      </p>
      <label className="mt-3 grid gap-1.5">
        <span className="text-[0.75rem] font-medium text-ink-muted">Label</span>
        <input
          name="countdown_label"
          defaultValue={screen.countdownLabel ?? ""}
          placeholder="Happy hour"
          maxLength={60}
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
        />
      </label>
      <label className="mt-3 grid gap-1.5">
        <span className="text-[0.75rem] font-medium text-ink-muted">Target time</span>
        <input
          name="countdown_target_at"
          type="datetime-local"
          defaultValue={localValue}
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
        />
      </label>
      <label className="mt-3 grid gap-1.5">
        <span className="text-[0.75rem] font-medium text-ink-muted">Position</span>
        <select
          name="countdown_position"
          defaultValue={screen.countdownPosition}
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
        >
          {positions.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>
      </label>
      <button type="submit" className="mt-3 rounded-lg bg-ink px-4 py-2 text-[0.8125rem] font-semibold text-canvas hover:opacity-90">Save</button>
    </form>
  );
}

function FeedsCard({
  screen,
  feedChoices,
  toggleFeedOnScreen,
}: {
  screen: Screen;
  feedChoices: FeedChoice[];
  toggleFeedOnScreen: (fd: FormData) => Promise<void>;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="mb-1 flex items-center justify-between gap-2 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
        <span>Live-data banner</span>
        <Link href="/screens/feeds" className="text-[0.75rem] font-medium text-ink-muted hover:text-ink">
          Edit the values →
        </Link>
      </div>
      <p className="text-[0.75rem] text-ink-faint">
        A small strip along the bottom of the screen, pulling live info — coffee of the day, next event, etc.
        Toggle which feeds show on this screen; set their values once from the Live feeds page.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {feedChoices.map((f) => (
          <form key={f.kind} action={toggleFeedOnScreen}>
            <input type="hidden" name="screen_id" value={screen.id} />
            <input type="hidden" name="feed_kind" value={f.kind} />
            <button
              type="submit"
              aria-pressed={f.active}
              className={[
                "flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left text-[0.8125rem] transition",
                f.active
                  ? "border-ink bg-canvas font-semibold text-ink shadow-sm"
                  : "border-line bg-canvas text-ink-muted hover:border-ink-muted hover:text-ink",
              ].join(" ")}
            >
              <span>{f.label}</span>
              <span
                className={[
                  "inline-flex h-4 w-8 shrink-0 items-center rounded-full",
                  f.active ? "justify-end bg-ink" : "justify-start bg-line",
                ].join(" ")}
              >
                <span className="mx-0.5 h-3 w-3 rounded-full bg-canvas" />
              </span>
            </button>
          </form>
        ))}
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Viewer URL + rotation + details (unchanged shape)
// ────────────────────────────────────────────────────────────────────────────────────────────────
function ViewerUrlCard({
  screen,
  viewerUrl,
  canManage,
  rotateToken,
}: {
  screen: Screen;
  viewerUrl: string;
  canManage: boolean;
  rotateToken: (fd: FormData) => Promise<void>;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="mb-1 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
        Public viewer URL
      </div>
      <p className="text-[0.75rem] text-ink-faint">
        What each Chromium kiosk loads. Keep it private.
      </p>
      <div className="mt-2 flex items-stretch gap-2">
        <input readOnly value={viewerUrl} className="min-w-0 flex-1 rounded-lg border border-line bg-canvas px-3 py-2 font-mono text-[0.8125rem] text-ink focus:outline-none" />
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(viewerUrl);
              setCopied(true);
              setTimeout(() => setCopied(false), 1400);
            } catch { /* ignore */ }
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-3 text-[0.8125rem] font-medium text-ink hover:bg-surface"
        >
          <Copy className="h-4 w-4" />
          {copied ? "Copied" : "Copy"}
        </button>
        <a href={viewerUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-3 text-[0.8125rem] font-medium text-ink hover:bg-surface">
          <ExternalLink className="h-4 w-4" />
          Open
        </a>
      </div>
      {canManage && (
        <form action={rotateToken} className="mt-3">
          <input type="hidden" name="id" value={screen.id} />
          <button type="submit" className="inline-flex items-center gap-1.5 text-[0.75rem] font-medium text-ink-muted hover:text-ink">
            <RefreshCcw className="h-3.5 w-3.5" />
            Rotate (invalidates the old URL)
          </button>
        </form>
      )}
    </div>
  );
}

function RotationCard({ screen, updateScreen }: { screen: Screen; updateScreen: (fd: FormData) => Promise<void> }) {
  const options: { value: Rotation; label: string; sub: string; glyph: string }[] = [
    { value: 0, label: "Normal", sub: "landscape TV, right way up", glyph: "↑" },
    { value: 90, label: "Rotate 90°", sub: "portrait on a sideways TV", glyph: "→" },
    { value: 180, label: "Flip 180°", sub: "upside-down mount", glyph: "↓" },
    { value: 270, label: "Rotate 270°", sub: "portrait, other way", glyph: "←" },
  ];
  return (
    <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="mb-1 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">Rotation</div>
      <p className="text-[0.75rem] text-ink-faint">
        How the whole screen's content shows on the TV.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {options.map((opt) => {
          const active = screen.rotate === opt.value;
          return (
            <form key={opt.value} action={updateScreen}>
              <input type="hidden" name="id" value={screen.id} />
              <input type="hidden" name="rotate" value={String(opt.value)} />
              <button
                type="submit"
                aria-pressed={active}
                className={[
                  "group w-full rounded-lg border px-3 py-3 text-left transition",
                  active ? "border-ink bg-canvas text-ink shadow-sm" : "border-line bg-canvas text-ink-muted hover:border-ink-muted hover:text-ink",
                ].join(" ")}
              >
                <div className="flex items-baseline gap-2">
                  <span className="text-[1.125rem] font-semibold leading-none">{opt.glyph}</span>
                  <span className="text-[0.8125rem] font-semibold">{opt.label}</span>
                </div>
                <div className="mt-1 text-[0.6875rem] leading-tight text-ink-faint">{opt.sub}</div>
              </button>
            </form>
          );
        })}
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Bottom band — a slim strip pinned to the bottom of the screen with weather + local news ticker.
// Independent of the floating weather overlay — you can have one, the other, or both.
// ────────────────────────────────────────────────────────────────────────────────────────────────
const NEWS_PRESETS: { value: string; label: string }[] = [
  { value: "abc_canberra", label: "ABC News — Canberra" },
  { value: "abc_national", label: "ABC News — Top stories" },
  { value: "abc_business", label: "ABC News — Business" },
  { value: "riotact", label: "Riotact — Canberra" },
  { value: "bom_act", label: "BOM — ACT warnings" },
  { value: "custom", label: "Custom RSS URL…" },
];

/** Ticker pace slider with a live preview strip scrolling at the same pace (2n% of its width per second). */
function TickerPace({ initial }: { initial: number }) {
  const [pace, setPace] = useState<number>(Math.max(1, Math.min(10, initial || 3)));
  const name = pace <= 2 ? "Very slow" : pace <= 4 ? "Relaxed" : pace <= 6 ? "Medium" : pace <= 8 ? "Quick" : "Fast";
  // Preview track is 2 copies of the sample, each 100% of the strip wide → one loop moves 100% at 2·pace %/s.
  const loopS = 100 / (2 * pace);
  return (
    <label className="grid gap-1.5">
      <span className="flex items-center justify-between text-[0.75rem] font-medium text-ink-muted">
        <span>News ticker speed</span>
        <span className="text-ink">{name} · {pace}/10</span>
      </span>
      <input
        type="range"
        name="band_ticker_pace"
        min={1}
        max={10}
        step={1}
        value={pace}
        onChange={(e) => setPace(Number(e.target.value))}
        className="w-full accent-ink"
      />
      <div className="relative h-7 overflow-hidden rounded-md border border-line bg-canvas" aria-hidden>
        <style>{`@keyframes tpPrev{from{transform:translateX(0)}to{transform:translateX(-50%)}}`}</style>
        <div className="absolute inset-y-0 left-0 flex w-[200%] items-center whitespace-nowrap text-[0.75rem] text-ink" style={{ animation: `tpPrev ${loopS}s linear infinite` }}>
          <span className="w-1/2 truncate px-2">• Preview of how fast headlines move across the screen • Local news from Canberra</span>
          <span className="w-1/2 truncate px-2">• Preview of how fast headlines move across the screen • Local news from Canberra</span>
        </div>
      </div>
    </label>
  );
}

/** Optional news source logo: uploads a small square image to the screens bucket; saved with the band form. */
function NewsLogoField({ screenId, initial }: { screenId: string; initial: string | null }) {
  const [url, setUrl] = useState<string>(initial ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    setErr(null);
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      setErr("Use a PNG, JPG or WebP image.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setErr("That image is too big — keep it under 10 MB.");
      return;
    }
    setBusy(true);
    try {
      let blob: Blob = file;
      let ext = file.type === "image/jpeg" ? "jpg" : file.type === "image/webp" ? "webp" : "png";
      {
        // Badges are small on screen — shrink big files to 512px so the TV loads them instantly.
        const bmp = await createImageBitmap(file);
        const scale = Math.min(1, 512 / Math.max(bmp.width, bmp.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(bmp.width * scale);
        canvas.height = Math.round(bmp.height * scale);
        canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
        const out = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"));
        if (out) {
          blob = out;
          ext = "png";
        }
      }
      const supabase = createClient();
      const { data: row } = await supabase.from("screens").select("organisation_id").eq("id", screenId).maybeSingle();
      if (!row) throw new Error("Couldn't find this screen.");
      const path = `${(row as { organisation_id: string }).organisation_id}/news-logo-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("screens").upload(path, blob, {
        contentType: blob.type || file.type,
        cacheControl: "604800",
        upsert: false,
      });
      if (error) throw new Error(/row-level security|not authorized/i.test(error.message) ? "Your role can't upload images here." : error.message);
      setUrl(supabase.storage.from("screens").getPublicUrl(path).data.publicUrl);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-1.5 sm:col-span-2">
      <span className="text-[0.75rem] font-medium text-ink-muted">News source logo (optional)</span>
      <input type="hidden" name="band_news_logo_url" value={url} />
      <div className="flex flex-wrap items-center gap-3">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="News source logo" className="h-12 w-12 rounded-full border border-line bg-canvas object-cover" />
        ) : (
          <div className="grid h-12 w-12 place-items-center rounded-full border border-dashed border-line text-[0.625rem] text-ink-faint">None</div>
        )}
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-3 py-2 text-[0.8125rem] font-medium text-ink hover:border-ink disabled:opacity-60"
        >
          <Upload className="h-4 w-4" />
          {busy ? "Uploading…" : url ? "Replace logo" : "Upload logo"}
        </button>
        {url && (
          <button type="button" onClick={() => setUrl("")} className="text-[0.8125rem] font-medium text-ink-muted hover:text-ink">
            Remove
          </button>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void upload(f);
          }}
        />
      </div>
      <span className="text-[0.6875rem] text-ink-faint">
        Shown as a small round badge instead of the text label, so headlines get more room. Use a square logo you have the right to use, then press Save band settings.
      </span>
      {err && <span className="text-[0.75rem] font-medium text-red-600 dark:text-red-400">{err}</span>}
    </div>
  );
}

function BottomBandCard({ screen, updateScreen }: { screen: Screen; updateScreen: (fd: FormData) => Promise<void> }) {
  const [source, setSource] = useState<string>(screen.bandNewsSource ?? "");
  return (
    <form action={updateScreen} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <input type="hidden" name="id" value={screen.id} />
      <div className="flex items-center gap-2 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
        <Newspaper className="h-3.5 w-3.5" />
        Bottom info band
      </div>
      <p className="mt-1 text-[0.75rem] text-ink-faint">
        A slim strip pinned to the bottom edge. Shows weather and temperature on the left, local news scrolling right.
        Height is set in % of screen height — 8% is roughly 60 mm on a 32" portrait TV.
      </p>

      <label className="mt-3 flex cursor-pointer items-start gap-2">
        <input type="checkbox" name="band_enabled" defaultChecked={screen.bandEnabled} className="mt-0.5 h-4 w-4 accent-ink" />
        <span className="text-[0.8125rem] font-semibold text-ink">Show the bottom band on this screen</span>
      </label>
      <input type="hidden" name="band_enabled" value="off" />

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5">
          <span className="text-[0.75rem] font-medium text-ink-muted">Band height</span>
          <select
            name="band_height_pct"
            defaultValue={String(screen.bandHeightPct)}
            className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
          >
            <option value="5">Slim (5% · ≈ 40 mm)</option>
            <option value="7">Compact (7% · ≈ 55 mm)</option>
            <option value="8">Standard (8% · ≈ 60 mm)</option>
            <option value="10">Tall (10% · ≈ 75 mm)</option>
            <option value="12">Chunky (12% · ≈ 90 mm)</option>
            <option value="13">Large (13% · ≈ 100 mm)</option>
            <option value="14">Extra large (14% · ≈ 105 mm)</option>
          </select>
        </label>
        <TickerPace initial={screen.bandTickerPace} />
        <label className="grid gap-1.5 sm:col-span-2">
          <span className="text-[0.75rem] font-medium text-ink-muted">TV edge margin</span>
          <select
            name="band_safe_bottom_pct"
            defaultValue={String(screen.bandSafeBottomPct)}
            className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
          >
            <option value="0">None — the TV shows the full picture</option>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={String(n)}>Lift the band {n}%</option>
            ))}
          </select>
          <span className="text-[0.6875rem] text-ink-faint">
            Many TVs crop a few % off each edge. If the bottom of the band is cut off, raise this until the news line shows in full —
            or set the TV&apos;s picture size to &ldquo;Screen fit&rdquo; / &ldquo;Just scan&rdquo; and leave this at None.
          </span>
        </label>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-line bg-canvas px-3 py-2">
          <input type="checkbox" name="band_show_weather" defaultChecked={screen.bandShowWeather} className="mt-0.5 h-4 w-4 accent-ink" />
          <span className="text-[0.8125rem] text-ink">
            Show weather &amp; temperature
            <span className="mt-0.5 block text-[0.6875rem] text-ink-faint">Animated icon (sun, cloud, rain, storm…). Uses the location from the Weather card above.</span>
            {(screen.weatherLat === null || screen.weatherLon === null) && (
              <span className="mt-1 block text-[0.6875rem] font-medium text-amber-600 dark:text-amber-400">No location set yet — add one in the Weather card or no weather will show.</span>
            )}
          </span>
        </label>
        <input type="hidden" name="band_show_weather" value="off" />

        <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-line bg-canvas px-3 py-2">
          <input type="checkbox" name="band_show_clock" defaultChecked={screen.bandShowClock} className="mt-0.5 h-4 w-4 accent-ink" />
          <span className="text-[0.8125rem] text-ink">
            Show the time
            <span className="mt-0.5 block text-[0.6875rem] text-ink-faint">Flip clock in this screen&apos;s time zone, with the date on portrait screens.</span>
          </span>
        </label>
        <input type="hidden" name="band_show_clock" value="off" />
      </div>

      <div className="mt-4 grid gap-3">
        <label className="grid gap-1.5">
          <span className="text-[0.75rem] font-medium text-ink-muted">News source</span>
          <select
            name="band_news_source"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
          >
            <option value="">— None (no ticker) —</option>
            {NEWS_PRESETS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        {source === "custom" && (
          <label className="grid gap-1.5">
            <span className="text-[0.75rem] font-medium text-ink-muted">Custom RSS / Atom URL</span>
            <input
              name="band_news_custom_url"
              type="url"
              defaultValue={screen.bandNewsCustomUrl ?? ""}
              placeholder="https://example.com/feed.xml"
              className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
            />
            <span className="text-[0.6875rem] text-ink-faint">RSS 2.0 or Atom 1.0. Cached for 10 minutes.</span>
          </label>
        )}
        {source !== "custom" && (
          <input type="hidden" name="band_news_custom_url" value={screen.bandNewsCustomUrl ?? ""} />
        )}
        <NewsLogoField screenId={screen.id} initial={screen.bandNewsLogoUrl} />
      </div>

      <button type="submit" className="mt-4 rounded-lg bg-ink px-4 py-2 text-[0.8125rem] font-semibold text-canvas hover:opacity-90">
        Save band settings
      </button>
    </form>
  );
}

function ScreenDetailsForm({ screen, updateScreen }: { screen: Screen; updateScreen: (fd: FormData) => Promise<void> }) {
  return (
    <form action={updateScreen} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <input type="hidden" name="id" value={screen.id} />
      <div className="mb-1 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">Details</div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5">
          <span className="text-[0.75rem] font-medium text-ink-muted">Name</span>
          <input
            name="name"
            defaultValue={screen.name}
            maxLength={60}
            required
            className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink focus:border-ink focus:outline-none"
          />
        </label>
        <label className="grid gap-1.5">
          <span className="text-[0.75rem] font-medium text-ink-muted">Orientation</span>
          <select
            name="orientation"
            defaultValue={screen.orientation}
            className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink focus:border-ink focus:outline-none"
          >
            <option value="landscape">Landscape (horizontal TV)</option>
            <option value="portrait">Portrait (vertical TV)</option>
          </select>
        </label>
      </div>
      <label className="mt-3 grid gap-1.5">
        <span className="text-[0.75rem] font-medium text-ink-muted">Notes</span>
        <textarea
          name="notes"
          defaultValue={screen.notes ?? ""}
          rows={2}
          maxLength={400}
          placeholder="Which real TV is this? Where's it mounted?"
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
        />
      </label>
      <div className="mt-4">
        <button type="submit" className="rounded-lg bg-ink px-4 py-2 text-[0.875rem] font-semibold text-canvas hover:opacity-90">
          Save changes
        </button>
      </div>
    </form>
  );
}
