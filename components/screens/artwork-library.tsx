"use client";

import { useRef, useState, useTransition } from "react";
import { Loader2, Trash2, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { MAX_UPLOAD_BYTES } from "@/lib/screens/core";

type Item = { id: string; name: string; imageUrl: string; tags: string[]; createdAt: string };

type Actions = {
  addArtworkItem: (fd: FormData) => Promise<void>;
  updateArtworkItem: (fd: FormData) => Promise<void>;
  deleteArtworkItem: (fd: FormData) => Promise<void>;
};

export function ArtworkLibrary({ orgId, items, actions }: { orgId: string; items: Item[]; actions: Actions }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [isPending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [tagsRaw, setTagsRaw] = useState("");

  async function uploadAndAdd(file: File) {
    setError(null);
    if (!/^image\/(png|jpeg|webp|gif|svg\+xml)$/.test(file.type)) {
      setError("Use PNG / JPG / WebP / GIF / SVG.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError("Keep files under 10 MB.");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const ext = file.type === "image/svg+xml" ? "svg" : file.type.split("/")[1];
      const path = `${orgId}/library/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage.from("screens").upload(path, file, {
        contentType: file.type,
        cacheControl: "604800",
      });
      if (upErr) throw new Error(upErr.message);
      const publicUrl = supabase.storage.from("screens").getPublicUrl(path).data.publicUrl;
      const fd = new FormData();
      fd.set("image_url", publicUrl);
      fd.set("name", name.trim() || file.name.replace(/\.[^.]+$/, ""));
      fd.set("tags", tagsRaw);
      await actions.addArtworkItem(fd);
      setName("");
      setTagsRaw("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const filtered = items.filter((it) => {
    if (!filter) return true;
    const q = filter.toLowerCase();
    return it.name.toLowerCase().includes(q) || it.tags.some((t) => t.toLowerCase().includes(q));
  });

  return (
    <div className="grid gap-5">
      {/* Upload form */}
      <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
        <div className="mb-3 text-[0.75rem] font-medium uppercase tracking-wider text-ink-muted">
          Add artwork
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="grid gap-1.5">
            <span className="text-[0.75rem] font-medium text-ink-muted">Name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Coffee of the week · Winter promo"
              maxLength={120}
              className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
            />
          </label>
          <label className="grid gap-1.5 sm:col-span-2">
            <span className="text-[0.75rem] font-medium text-ink-muted">Tags (comma-separated)</span>
            <input
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              placeholder="logo, coffee, event"
              className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
            />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
            className="sr-only"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadAndAdd(f); }}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-[0.875rem] font-semibold text-canvas hover:opacity-90 disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            Upload image
          </button>
          {error && <p className="basis-full text-[0.8125rem] font-medium text-red-500">{error}</p>}
        </div>
      </div>

      {/* Filter + grid */}
      <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter by name or tag…"
            className="w-full sm:w-72 rounded-lg border border-line bg-canvas px-3 py-2 text-[0.875rem] text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
          />
          <div className="text-[0.75rem] text-ink-faint">{filtered.length} of {items.length}</div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-lg border border-dashed border-line/60 px-3 py-10 text-center text-[0.8125rem] text-ink-faint">
            {items.length === 0 ? "No artwork yet — upload something above." : "Nothing matches that filter."}
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {filtered.map((it) => (
              <li key={it.id} className="rounded-lg border border-line bg-canvas p-2">
                <div className="aspect-square overflow-hidden rounded-md bg-ink/90">
                  <img src={it.imageUrl} alt={it.name} className="h-full w-full object-contain" />
                </div>
                <form
                  action={(fd) => startTransition(() => void actions.updateArtworkItem(fd))}
                  className="mt-2 grid gap-1"
                >
                  <input type="hidden" name="id" value={it.id} />
                  <input
                    name="name"
                    defaultValue={it.name}
                    maxLength={120}
                    className="w-full rounded-md border border-line bg-surface px-2 py-1 text-[0.8125rem] text-ink focus:border-ink focus:outline-none"
                  />
                  <input
                    name="tags"
                    defaultValue={it.tags.join(", ")}
                    placeholder="tags, comma, separated"
                    className="w-full rounded-md border border-line bg-surface px-2 py-1 text-[0.75rem] italic text-ink-muted focus:border-ink focus:outline-none"
                  />
                  <button type="submit" disabled={isPending} className="mt-1 rounded-md border border-line bg-surface px-2 py-1 text-[0.75rem] font-medium text-ink hover:bg-canvas disabled:opacity-50">
                    Save
                  </button>
                </form>
                <form
                  action={actions.deleteArtworkItem}
                  onSubmit={(e) => {
                    if (!confirm(`Delete "${it.name}"?`)) e.preventDefault();
                  }}
                  className="mt-1"
                >
                  <input type="hidden" name="id" value={it.id} />
                  <button type="submit" className="flex w-full items-center justify-center gap-1 rounded-md border border-red-500/30 bg-surface px-2 py-1 text-[0.6875rem] font-medium text-red-500/90 hover:bg-red-500/10">
                    <Trash2 className="h-3 w-3" />
                    Delete
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
