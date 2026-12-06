"use client";

import { useRef, useState, useTransition } from "react";
import {
  Copy,
  ExternalLink,
  History,
  Image as ImageIcon,
  Loader2,
  RefreshCcw,
  Trash2,
  Upload,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { MAX_UPLOAD_BYTES } from "@/lib/screens/core";

type Orientation = "landscape" | "portrait";
type Rotation = 0 | 90 | 180 | 270;

type Screen = {
  id: string;
  name: string;
  orientation: Orientation;
  rotate: Rotation;
  notes: string | null;
  token: string;
  currentImageUrl: string | null;
  currentUploadedAt: string | null;
};

type HistoryItem = {
  id: string;
  imageUrl: string;
  uploadedAtLabel: string;
  caption: string | null;
};

type Actions = {
  publishImage: (fd: FormData) => Promise<void>;
  revertToHistory: (fd: FormData) => Promise<void>;
  rotateToken: (fd: FormData) => Promise<void>;
  updateScreen: (fd: FormData) => Promise<void>;
  clearScreen: (fd: FormData) => Promise<void>;
  deleteScreen: (fd: FormData) => Promise<void>;
};

/**
 * The single-screen detail/editor. Phone-first: at narrow widths the preview stacks on top and the
 * controls below. On wider screens (Shaun's ultrawide), the preview takes the left half and the
 * controls sit beside it.
 */
export function ScreenDetail({
  screen,
  viewerUrl,
  history,
  canManage,
  actions,
}: {
  screen: Screen;
  viewerUrl: string;
  history: HistoryItem[];
  canManage: boolean;
  actions: Actions;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(screen.currentImageUrl);
  const [copied, setCopied] = useState(false);

  async function uploadAndPublish(file: File) {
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
      // Phone photos are often huge — shrink the longest side to 2160px before uploading
      // (enough for a 4K panel, keeps upload time low on café Wi-Fi).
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
          // Browser couldn't read it — try uploading the original.
        }
      }

      const supabase = createClient();
      // We need the organisation id for the storage path; the screen's path layout is
      // screens/<org_id>/<filename>. Grab it from the current session's org membership.
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) throw new Error("You're not signed in.");
      // The screen id tells us the org via a quick lookup — RLS makes this safe.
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

      const fd = new FormData();
      fd.set("id", screen.id);
      fd.set("image_url", publicUrl);
      await actions.publishImage(fd);
      setPreview(publicUrl);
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
    await uploadAndPublish(f);
  }

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(viewerUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      setError("Couldn't copy — select and copy by hand.");
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      {/* Preview */}
      <div className="lg:col-span-3">
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <div
            className="relative bg-ink/90"
            style={{ aspectRatio: screen.orientation === "portrait" ? "9 / 16" : "16 / 9" }}
          >
            {preview ? (
              <img src={preview} alt="" className="h-full w-full object-contain" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-ink-faint">
                <div className="text-center text-[0.8125rem] font-mono opacity-80">
                  no image yet
                </div>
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
              {preview ? "Replace image" : "Upload image"}
            </button>
            {preview && canManage && (
              <form
                action={(fd) => {
                  setPreview(null);
                  startTransition(() => {
                    void actions.clearScreen(fd);
                  });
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
                  <div className="mt-1 text-center text-[0.6875rem] text-ink-faint">
                    {h.uploadedAtLabel}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Settings column */}
      <div className="lg:col-span-2">
        <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
          <div className="mb-1 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
            Public viewer URL
          </div>
          <p className="text-[0.75rem] text-ink-faint">
            What each Chromium kiosk loads. Keep it private — anyone with this link can see the image.
          </p>
          <div className="mt-2 flex items-stretch gap-2">
            <input
              readOnly
              value={viewerUrl}
              className="min-w-0 flex-1 rounded-lg border border-line bg-canvas px-3 py-2 font-mono text-[0.8125rem] text-ink focus:outline-none"
            />
            <button
              type="button"
              onClick={copyUrl}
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
            <form action={actions.rotateToken} className="mt-3">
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

        <ScreenDetailsForm screen={screen} updateScreen={actions.updateScreen} />

        <RotationCard screen={screen} updateScreen={actions.updateScreen} />

        {canManage && (
          <form
            action={actions.deleteScreen}
            className="mt-5 rounded-xl border border-red-500/30 bg-surface p-4 sm:p-5"
            onSubmit={(e) => {
              if (!confirm("Delete this screen? Its history will be removed too.")) e.preventDefault();
            }}
          >
            <input type="hidden" name="id" value={screen.id} />
            <div className="mb-1 text-[0.75rem] font-medium uppercase tracking-wider text-red-500/90">
              Danger zone
            </div>
            <p className="text-[0.8125rem] text-ink-muted">
              Removes the screen entry and its upload history. The physical TV will show "no image yet"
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
    </div>
  );
}

/** Name / orientation / notes form — same look as before, kept small so it fits below the preview. */
function ScreenDetailsForm({
  screen,
  updateScreen,
}: {
  screen: Screen;
  updateScreen: (fd: FormData) => Promise<void>;
}) {
  return (
    <form action={updateScreen} className="mt-5 rounded-xl border border-line bg-surface p-4 sm:p-5">
      <input type="hidden" name="id" value={screen.id} />
      <div className="mb-1 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">Details</div>
      <label className="mt-3 grid gap-1.5">
        <span className="text-[0.75rem] font-medium text-ink-muted">Name</span>
        <input
          name="name"
          defaultValue={screen.name}
          maxLength={60}
          required
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[0.9375rem] text-ink focus:border-ink focus:outline-none"
        />
      </label>
      <label className="mt-3 grid gap-1.5">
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
      <label className="mt-3 grid gap-1.5">
        <span className="text-[0.75rem] font-medium text-ink-muted">Notes</span>
        <textarea
          name="notes"
          defaultValue={screen.notes ?? ""}
          rows={3}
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

/** Rotation picker — four big pill buttons showing a tiny arrow for each direction. Clicking a button
 *  submits immediately, so the TV updates on its next poll (~7 s) without needing a Save step. */
function RotationCard({
  screen,
  updateScreen,
}: {
  screen: Screen;
  updateScreen: (fd: FormData) => Promise<void>;
}) {
  const options: { value: Rotation; label: string; sub: string; glyph: string }[] = [
    { value: 0, label: "Normal", sub: "landscape TV, right way up", glyph: "↑" },
    { value: 90, label: "Rotate 90°", sub: "portrait on a sideways TV", glyph: "→" },
    { value: 180, label: "Flip 180°", sub: "upside-down mount", glyph: "↓" },
    { value: 270, label: "Rotate 270°", sub: "portrait, other way", glyph: "←" },
  ];
  return (
    <div className="mt-5 rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="mb-1 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">Rotation</div>
      <p className="text-[0.75rem] text-ink-faint">
        How the image shows on the TV. Pick one — the screen updates within seconds.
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
