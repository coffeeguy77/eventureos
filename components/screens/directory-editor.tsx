"use client";

import { useRef, useState, useTransition } from "react";
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Library,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { MAX_UPLOAD_BYTES } from "@/lib/screens/core";
import { SortableFormList, SortableHandle, type DragHandleProps } from "./sortable";

type DirEntry = {
  id: string;
  name: string;
  subtitle: string | null;
  description: string | null;
  logoUrl: string | null;
  qrUrl: string | null;
  qrLabel: string | null;
  hoursLine: string | null;
  badge: string | null;
  accentColor: string | null;
};

type Artwork = { id: string; name: string; imageUrl: string };

type Actions = {
  addDirectoryEntry: (fd: FormData) => Promise<void>;
  updateDirectoryEntry: (fd: FormData) => Promise<void>;
  moveDirectoryEntry: (fd: FormData) => Promise<void>;
  deleteDirectoryEntry: (fd: FormData) => Promise<void>;
  reorderDirectoryEntries: (fd: FormData) => Promise<void>;
};

/**
 * Directory entry editor. One stacked card per entry — expand to edit all fields + swap the logo
 * (upload a new one OR pick from the artwork library). Preserves the existing form-action pattern
 * so each save is independent and we don't need a top-level save button.
 */
export function DirectoryEditor({
  screenId,
  viewerUrl,
  entries,
  artwork,
  actions,
}: {
  screenId: string;
  viewerUrl: string;
  entries: DirEntry[];
  artwork: Artwork[];
  actions: Actions;
}) {
  return (
    <div className="grid gap-4">
      <div className="rounded-xl border border-line bg-surface p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[0.75rem] font-semibold uppercase tracking-wider text-ink-muted">
            {entries.length} entr{entries.length === 1 ? "y" : "ies"}
          </div>
          <div className="flex items-center gap-2">
            <a
              href={viewerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-line bg-canvas px-2.5 py-1.5 text-[0.75rem] font-medium text-ink hover:bg-surface"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open viewer
            </a>
            <form action={actions.addDirectoryEntry}>
              <input type="hidden" name="screen_id" value={screenId} />
              <input type="hidden" name="name" value="New entry" />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-md bg-ink px-3 py-1.5 text-[0.75rem] font-semibold text-canvas hover:opacity-90"
              >
                <Plus className="h-3.5 w-3.5" />
                Add entry
              </button>
            </form>
          </div>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line/60 bg-surface px-4 py-10 text-center text-[0.875rem] text-ink-muted">
          No entries yet. Add one to start building the directory.
        </div>
      ) : (
        <SortableFormList
          items={entries}
          action={actions.reorderDirectoryEntries}
          hiddenFields={{ screen_id: screenId }}
          className="grid gap-3"
        >
          {(e, idx, handle) => (
            <EntryCard
              entry={e}
              screenId={screenId}
              artwork={artwork}
              isFirst={idx === 0}
              isLast={idx === entries.length - 1}
              actions={actions}
              dragHandle={handle}
            />
          )}
        </SortableFormList>
      )}
    </div>
  );
}

function EntryCard({
  entry,
  screenId,
  artwork,
  isFirst,
  isLast,
  actions,
  dragHandle,
}: {
  entry: DirEntry;
  screenId: string;
  artwork: Artwork[];
  isFirst: boolean;
  isLast: boolean;
  actions: Actions;
  dragHandle: DragHandleProps;
}) {
  const [expanded, setExpanded] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [logoUrl, setLogoUrl] = useState<string | null>(entry.logoUrl);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [logoBusy, setLogoBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function uploadLogo(file: File) {
    setLogoError(null);
    if (!/^image\/(png|jpeg|webp|gif|svg\+xml)$/.test(file.type)) {
      setLogoError("Logos must be PNG / JPG / WebP / GIF / SVG.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setLogoError("Keep the logo under 10 MB.");
      return;
    }
    setLogoBusy(true);
    try {
      const supabase = createClient();
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user?.id) throw new Error("You're not signed in.");
      // Find org id via the entry's screen — RLS keeps this safe.
      const { data: row } = await supabase
        .from("screens")
        .select("organisation_id")
        .eq("id", screenId)
        .maybeSingle();
      if (!row) throw new Error("Couldn't find the screen.");
      const orgId = (row as { organisation_id: string }).organisation_id;
      const ext = file.type === "image/svg+xml" ? "svg" : file.type.split("/")[1];
      const path = `${orgId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage.from("screens").upload(path, file, {
        contentType: file.type,
        cacheControl: "604800",
      });
      if (upErr) throw new Error(upErr.message);
      const publicUrl = supabase.storage.from("screens").getPublicUrl(path).data.publicUrl;
      // Save against this entry.
      const fd = new FormData();
      fd.set("id", entry.id);
      fd.set("screen_id", screenId);
      fd.set("logo_url", publicUrl);
      await actions.updateDirectoryEntry(fd);
      setLogoUrl(publicUrl);
    } catch (e) {
      setLogoError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setLogoBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="rounded-xl border border-line bg-surface p-3 sm:p-4">
      <div className="flex items-center gap-3">
        <SortableHandle dragHandleProps={dragHandle} />
        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-md bg-ink/90">
          {logoUrl ? (
            <img src={logoUrl} alt="" className="h-full w-full object-contain" />
          ) : (
            <div className="grid h-full w-full place-items-center text-ink-faint">
              <Library className="h-4 w-4" />
            </div>
          )}
        </div>
        <button type="button" onClick={() => setExpanded((v) => !v)} className="flex-1 text-left">
          <div className="text-[0.9375rem] font-semibold text-ink">{entry.name || "Untitled entry"}</div>
          {entry.subtitle && <div className="text-[0.75rem] italic text-ink-faint">{entry.subtitle}</div>}
          {entry.hoursLine && (
            <div className="text-[0.75rem] text-ink-muted">{entry.hoursLine}</div>
          )}
        </button>
        <div className="flex items-center gap-1">
          <MoveButton screenId={screenId} id={entry.id} direction="up" disabled={isFirst} action={actions.moveDirectoryEntry} />
          <MoveButton screenId={screenId} id={entry.id} direction="down" disabled={isLast} action={actions.moveDirectoryEntry} />
          <DeleteButton screenId={screenId} id={entry.id} action={actions.deleteDirectoryEntry} />
        </div>
      </div>

      {expanded && (
        <div className="mt-3 border-t border-line pt-3">
          {/* Logo row */}
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
              className="sr-only"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadLogo(f); }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={logoBusy}
              className="inline-flex items-center gap-1.5 rounded-md border border-line bg-canvas px-3 py-1.5 text-[0.75rem] font-semibold text-ink hover:bg-surface disabled:opacity-50"
            >
              {logoBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              {logoUrl ? "Replace logo" : "Upload logo"}
            </button>
            {logoUrl && (
              <form
                action={(fd) => startTransition(() => void actions.updateDirectoryEntry(fd))}
                onSubmit={() => setLogoUrl(null)}
              >
                <input type="hidden" name="id" value={entry.id} />
                <input type="hidden" name="screen_id" value={screenId} />
                <input type="hidden" name="clear_logo" value="true" />
                <button type="submit" className="inline-flex items-center gap-1.5 rounded-md border border-line bg-canvas px-3 py-1.5 text-[0.75rem] text-ink-muted hover:text-ink">
                  Remove logo
                </button>
              </form>
            )}
            {artwork.length > 0 && (
              <details className="relative">
                <summary className="cursor-pointer list-none rounded-md border border-line bg-canvas px-3 py-1.5 text-[0.75rem] font-semibold text-ink hover:bg-surface">
                  <span className="inline-flex items-center gap-1.5">
                    <Library className="h-3.5 w-3.5" />
                    Pick from library
                  </span>
                </summary>
                <div className="absolute left-0 z-10 mt-2 grid max-h-72 w-72 grid-cols-3 gap-2 overflow-auto rounded-lg border border-line bg-surface p-2 shadow-lg">
                  {artwork.map((a) => (
                    <form
                      key={a.id}
                      action={(fd) => {
                        setLogoUrl(a.imageUrl);
                        startTransition(() => void actions.updateDirectoryEntry(fd));
                      }}
                    >
                      <input type="hidden" name="id" value={entry.id} />
                      <input type="hidden" name="screen_id" value={screenId} />
                      <input type="hidden" name="logo_url" value={a.imageUrl} />
                      <button type="submit" className="block w-full overflow-hidden rounded-md border border-line bg-ink/90" title={a.name}>
                        <img src={a.imageUrl} alt="" className="h-16 w-full object-contain" />
                      </button>
                    </form>
                  ))}
                </div>
              </details>
            )}
            {logoError && <p className="basis-full text-[0.75rem] text-red-500">{logoError}</p>}
          </div>

          <form
            action={(fd) => startTransition(() => void actions.updateDirectoryEntry(fd))}
            className="grid gap-3 sm:grid-cols-2"
          >
            <input type="hidden" name="id" value={entry.id} />
            <input type="hidden" name="screen_id" value={screenId} />

            <label className="grid gap-1">
              <span className="text-[0.6875rem] font-medium text-ink-faint">Name</span>
              <input
                name="name"
                defaultValue={entry.name}
                maxLength={120}
                className="rounded-md border border-line bg-canvas px-3 py-2 text-[0.9375rem] text-ink focus:border-ink focus:outline-none"
              />
            </label>
            <label className="grid gap-1">
              <span className="text-[0.6875rem] font-medium text-ink-faint">Badge (optional, short)</span>
              <input
                name="badge"
                defaultValue={entry.badge ?? ""}
                maxLength={24}
                placeholder="New · Featured · 2 for 1"
                className="rounded-md border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
              />
            </label>

            <label className="grid gap-1 sm:col-span-2">
              <span className="text-[0.6875rem] font-medium text-ink-faint">Subtitle (one-line tagline)</span>
              <input
                name="subtitle"
                defaultValue={entry.subtitle ?? ""}
                maxLength={160}
                placeholder="Specialty coffee + brunch"
                className="rounded-md border border-line bg-canvas px-3 py-2 text-[0.875rem] italic text-ink-muted focus:border-ink focus:outline-none"
              />
            </label>

            <label className="grid gap-1 sm:col-span-2">
              <span className="text-[0.6875rem] font-medium text-ink-faint">Description</span>
              <textarea
                name="description"
                defaultValue={entry.description ?? ""}
                rows={2}
                maxLength={400}
                className="rounded-md border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
              />
            </label>

            <label className="grid gap-1">
              <span className="text-[0.6875rem] font-medium text-ink-faint">Hours line</span>
              <input
                name="hours_line"
                defaultValue={entry.hoursLine ?? ""}
                maxLength={80}
                placeholder="Mon–Fri · 7am–3pm"
                className="rounded-md border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
              />
            </label>
            <label className="grid gap-1">
              <span className="text-[0.6875rem] font-medium text-ink-faint">Accent colour (hex, optional)</span>
              <input
                name="accent_color"
                defaultValue={entry.accentColor ?? ""}
                maxLength={16}
                placeholder="#d4a574"
                className="rounded-md border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
              />
            </label>

            <label className="grid gap-1">
              <span className="text-[0.6875rem] font-medium text-ink-faint">QR URL</span>
              <input
                name="qr_url"
                defaultValue={entry.qrUrl ?? ""}
                maxLength={2048}
                placeholder="https://…"
                className="rounded-md border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
              />
            </label>
            <label className="grid gap-1">
              <span className="text-[0.6875rem] font-medium text-ink-faint">QR label</span>
              <input
                name="qr_label"
                defaultValue={entry.qrLabel ?? ""}
                maxLength={60}
                placeholder="Website · Book · Menu"
                className="rounded-md border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-ink focus:outline-none"
              />
            </label>

            <div className="sm:col-span-2 flex items-center gap-2">
              <button
                type="submit"
                disabled={isPending}
                className="rounded-md bg-ink px-3 py-1.5 text-[0.8125rem] font-semibold text-canvas hover:opacity-90 disabled:opacity-50"
              >
                {isPending ? "Saving…" : "Save entry"}
              </button>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="text-[0.75rem] text-ink-muted hover:text-ink"
              >
                Collapse
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function MoveButton({
  screenId,
  id,
  direction,
  disabled,
  action,
}: {
  screenId: string;
  id: string;
  direction: "up" | "down";
  disabled: boolean;
  action: (fd: FormData) => Promise<void>;
}) {
  return (
    <form action={action}>
      <input type="hidden" name="screen_id" value={screenId} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="direction" value={direction} />
      <button
        type="submit"
        disabled={disabled}
        className="inline-flex items-center gap-1 rounded-md border border-line bg-canvas p-1.5 text-ink-muted hover:bg-surface hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
      >
        {direction === "up" ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />}
      </button>
    </form>
  );
}

function DeleteButton({
  screenId,
  id,
  action,
}: {
  screenId: string;
  id: string;
  action: (fd: FormData) => Promise<void>;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm("Delete this entry?")) e.preventDefault();
      }}
    >
      <input type="hidden" name="screen_id" value={screenId} />
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-canvas p-1.5 text-red-500/90 hover:bg-red-500/10">
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </form>
  );
}
