"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import {
  Clock,
  Copy,
  ExternalLink,
  History,
  Image as ImageIcon,
  LayoutGrid,
  Loader2,
  Plus,
  QrCode,
  RefreshCcw,
  Timer,
  Trash2,
  Upload,
  UtensilsCrossed,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { MAX_UPLOAD_BYTES } from "@/lib/screens/core";

type Orientation = "landscape" | "portrait";
type Rotation = 0 | 90 | 180 | 270;
type Mode = "image" | "menu";
type QrPos = "bottom-right" | "bottom-left" | "top-right" | "top-left";

type Screen = {
  id: string;
  name: string;
  orientation: Orientation;
  rotate: Rotation;
  mode: Mode;
  notes: string | null;
  token: string;
  currentImageUrl: string | null;
  currentUploadedAt: string | null;
  showClock: boolean;
  clockTimezone: string;
  qrUrl: string | null;
  qrLabel: string | null;
  qrPosition: QrPos;
};

type HistoryItem = {
  id: string;
  imageUrl: string;
  uploadedAtLabel: string;
  caption: string | null;
};

type PlaylistSlide = {
  id: string;
  imageUrl: string;
  durationMs: number;
  position: number;
};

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
};

/**
 * Single-screen admin page. At the top: pick the mode (Image or Menu). Below that, settings specific
 * to the chosen mode, then shared settings (clock overlay, QR block, rotation, details, danger zone).
 * Phone-first: everything stacks at narrow widths.
 */
export function ScreenDetail({
  screen,
  viewerUrl,
  history,
  playlist,
  canManage,
  actions,
}: {
  screen: Screen;
  viewerUrl: string;
  history: HistoryItem[];
  playlist: PlaylistSlide[];
  canManage: boolean;
  actions: Actions;
}) {
  return (
    <div className="grid gap-5">
      <ModePicker screen={screen} updateScreen={actions.updateScreen} />

      {screen.mode === "image" ? (
        <ImageModePanel
          screen={screen}
          history={history}
          playlist={playlist}
          canManage={canManage}
          actions={actions}
        />
      ) : (
        <MenuModePanel screen={screen} viewerUrl={viewerUrl} />
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <ClockCard screen={screen} updateScreen={actions.updateScreen} />
        <QrCard screen={screen} updateScreen={actions.updateScreen} />
      </div>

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
            if (!confirm("Delete this screen? Its history, menu and playlist will be removed too.")) e.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={screen.id} />
          <div className="mb-1 text-[0.75rem] font-medium uppercase tracking-wider text-red-500/90">
            Danger zone
          </div>
          <p className="text-[0.8125rem] text-ink-muted">
            Removes the screen entry and everything attached to it. The physical TV will show "no image yet"
            until it's pointed at a different screen.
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
// Mode picker — two pill buttons, submits on click.
// ────────────────────────────────────────────────────────────────────────────────────────────────
function ModePicker({ screen, updateScreen }: { screen: Screen; updateScreen: (fd: FormData) => Promise<void> }) {
  const options: { value: Mode; label: string; sub: string; icon: React.ReactNode }[] = [
    {
      value: "image",
      label: "Image / playlist",
      sub: "Upload artwork — rotate through several images with crossfades.",
      icon: <ImageIcon className="h-5 w-5" />,
    },
    {
      value: "menu",
      label: "Menu board",
      sub: "Data-driven menu — edit prices once, every TV updates.",
      icon: <UtensilsCrossed className="h-5 w-5" />,
    },
  ];
  return (
    <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="mb-3 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
        What's on this screen?
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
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
// Image mode — upload area + playlist + history. The uploader also doubles as "add to playlist"
// when there's already at least one slide; otherwise it becomes the single current image.
// ────────────────────────────────────────────────────────────────────────────────────────────────
function ImageModePanel({
  screen,
  history,
  playlist,
  canManage,
  actions,
}: {
  screen: Screen;
  history: HistoryItem[];
  playlist: PlaylistSlide[];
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
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) {
      setError("Use a JPG, PNG, WebP or GIF image.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError("That image is too big — keep it under 10 MB.");
      return;
    }
    setBusy(true);
    try {
      // Shrink big phone photos before uploading.
      let blob: Blob = file;
      let ext =
        file.type === "image/png"
          ? "png"
          : file.type === "image/gif"
            ? "gif"
            : file.type === "image/webp"
              ? "webp"
              : "jpg";
      if (file.type !== "image/gif") {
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
          // fall through — try uploading the original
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

      if (addToPlaylist || playlist.length > 0) {
        // Add as a new playlist slide.
        const fd = new FormData();
        fd.set("screen_id", screen.id);
        fd.set("image_url", publicUrl);
        fd.set("duration_ms", "10000");
        await actions.addPlaylistSlide(fd);
      } else {
        // Replace the single current image.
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
      {/* Preview / uploader */}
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
              accept="image/png,image/jpeg,image/webp,image/gif"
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
              {hasPlaylist ? "Add to playlist" : preview ? "Replace image" : "Upload image"}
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

        {/* Playlist slides */}
        {hasPlaylist && (
          <div className="mt-5 rounded-xl border border-line bg-surface p-3 sm:p-4">
            <div className="mb-3 flex items-center gap-2 text-[0.8125rem] font-semibold uppercase tracking-wider text-ink-muted">
              <LayoutGrid className="h-4 w-4" />
              Playlist · {playlist.length} slide{playlist.length === 1 ? "" : "s"}
            </div>
            <ul className="grid gap-2">
              {playlist.map((slide) => (
                <PlaylistSlideRow
                  key={slide.id}
                  slide={slide}
                  orientation={screen.orientation}
                  screenId={screen.id}
                  actions={actions}
                />
              ))}
            </ul>
          </div>
        )}

        {/* History */}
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
                      style={{
                        aspectRatio: screen.orientation === "portrait" ? "9 / 16" : "16 / 9",
                      }}
                    >
                      <img
                        src={h.imageUrl}
                        alt=""
                        className="h-full w-full object-contain transition group-hover:opacity-90"
                        loading="lazy"
                      />
                    </button>
                  </form>
                  <div className="mt-1 text-center text-[0.6875rem] text-ink-faint">{h.uploadedAtLabel}</div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Helper text column */}
      <div className="lg:col-span-2">
        <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
          <div className="mb-2 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
            How image mode works
          </div>
          <ul className="grid gap-2 text-[0.8125rem] text-ink-muted">
            <li className="flex gap-2">
              <span className="text-ink-faint">1.</span>
              <span>
                Upload one image — the TV shows that image, full-bleed with a subtle background drift.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="text-ink-faint">2.</span>
              <span>
                Add more — the TV rotates through them with crossfades. Adjust each slide's duration below.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="text-ink-faint">3.</span>
              <span>
                Phone photos get shrunk automatically before upload so they don't eat your café Wi-Fi.
              </span>
            </li>
          </ul>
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
}: {
  slide: PlaylistSlide;
  orientation: Orientation;
  screenId: string;
  actions: Actions;
}) {
  return (
    <li className="flex items-center gap-3 rounded-lg border border-line bg-canvas p-2">
      <div
        className="shrink-0 overflow-hidden rounded-md bg-ink/90"
        style={{
          width: 96,
          aspectRatio: orientation === "portrait" ? "9 / 16" : "16 / 9",
        }}
      >
        <img src={slide.imageUrl} alt="" className="h-full w-full object-contain" />
      </div>
      <form
        action={actions.updatePlaylistSlide}
        className="flex flex-1 flex-wrap items-center gap-2"
      >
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
        <button
          type="submit"
          className="rounded-md border border-line bg-surface px-2.5 py-1 text-[0.75rem] font-medium text-ink hover:bg-canvas"
        >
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
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-canvas p-1.5 text-red-500/90 hover:bg-red-500/10"
          title="Remove slide"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </form>
    </li>
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Menu mode — brief explainer + link to the menu editor.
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
            Build the menu as sections and items. Each item can have flat or S/R/L prices. Changes
            appear on the TV within about 7 seconds — the whole row pulses so you can see what updated.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Link
              href={`/screens/${screen.id}/menu`}
              className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-[0.875rem] font-semibold text-canvas hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              Open menu editor
            </Link>
            <a
              href={viewerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-3 py-2 text-[0.8125rem] font-medium text-ink hover:bg-surface"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open viewer
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Clock settings
// ────────────────────────────────────────────────────────────────────────────────────────────────
function ClockCard({ screen, updateScreen }: { screen: Screen; updateScreen: (fd: FormData) => Promise<void> }) {
  return (
    <form action={updateScreen} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <input type="hidden" name="id" value={screen.id} />
      <div className="flex items-center gap-2 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
        <Clock className="h-3.5 w-3.5" />
        Clock overlay
      </div>
      <p className="mt-1 text-[0.75rem] text-ink-faint">
        Shows the time + day in the top-right corner of the TV. Useful behind the counter.
      </p>
      <label className="mt-3 flex cursor-pointer items-start gap-2">
        <input
          type="checkbox"
          name="show_clock"
          defaultChecked={screen.showClock}
          className="mt-0.5 h-4 w-4 accent-ink"
        />
        <span className="text-[0.8125rem] font-semibold text-ink">Show clock on this screen</span>
      </label>
      <label className="mt-3 grid gap-1.5">
        <span className="text-[0.75rem] font-medium text-ink-muted">Timezone</span>
        <input
          name="clock_timezone"
          defaultValue={screen.clockTimezone}
          placeholder="Australia/Sydney"
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
        />
      </label>
      <button
        type="submit"
        className="mt-3 rounded-lg bg-ink px-4 py-2 text-[0.8125rem] font-semibold text-canvas hover:opacity-90"
      >
        Save
      </button>
    </form>
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// QR card
// ────────────────────────────────────────────────────────────────────────────────────────────────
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
      <p className="mt-1 text-[0.75rem] text-ink-faint">
        Pin a scan-me square anywhere on the TV — order online, loyalty signup, menu PDF, Instagram.
      </p>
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
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        className="mt-3 rounded-lg bg-ink px-4 py-2 text-[0.8125rem] font-semibold text-canvas hover:opacity-90"
      >
        Save
      </button>
    </form>
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Viewer URL card (unchanged from Phase 1)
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
        What each Chromium kiosk loads. Keep it private — anyone with this link can see the screen.
      </p>
      <div className="mt-2 flex items-stretch gap-2">
        <input
          readOnly
          value={viewerUrl}
          className="min-w-0 flex-1 rounded-lg border border-line bg-canvas px-3 py-2 font-mono text-[0.8125rem] text-ink focus:outline-none"
        />
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(viewerUrl);
              setCopied(true);
              setTimeout(() => setCopied(false), 1400);
            } catch {
              /* copy denied by browser — user can select manually */
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-3 text-[0.8125rem] font-medium text-ink hover:bg-surface"
        >
          <Copy className="h-4 w-4" />
          {copied ? "Copied" : "Copy"}
        </button>
        <a
          href={viewerUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-3 text-[0.8125rem] font-medium text-ink hover:bg-surface"
        >
          <ExternalLink className="h-4 w-4" />
          Open
        </a>
      </div>
      {canManage && (
        <form action={rotateToken} className="mt-3">
          <input type="hidden" name="id" value={screen.id} />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 text-[0.75rem] font-medium text-ink-muted hover:text-ink"
          >
            <RefreshCcw className="h-3.5 w-3.5" />
            Rotate (invalidates the old URL)
          </button>
        </form>
      )}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────────────────────────
// Rotation
// ────────────────────────────────────────────────────────────────────────────────────────────────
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
        How the whole screen's content shows on the TV. Pick one — the screen updates within seconds.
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
                  active
                    ? "border-ink bg-canvas text-ink shadow-sm"
                    : "border-line bg-canvas text-ink-muted hover:border-ink-muted hover:text-ink",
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
// Details form
// ────────────────────────────────────────────────────────────────────────────────────────────────
function ScreenDetailsForm({
  screen,
  updateScreen,
}: {
  screen: Screen;
  updateScreen: (fd: FormData) => Promise<void>;
}) {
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
        <button
          type="submit"
          className="rounded-lg bg-ink px-4 py-2 text-[0.875rem] font-semibold text-canvas hover:opacity-90"
        >
          Save changes
        </button>
      </div>
    </form>
  );
}
