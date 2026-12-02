"use client";

/* Business Sales: the listing's basics (asking price, description, place, specs, cost to buy new), its photo gallery
   (with the choice of a slideshow or the 360° walkthrough at the top of the buyer page) and its documents (e.g. the
   manufacturer's replacement quote — private files; buyers get short-lived links). Used by every listing; an asset
   listing (e.g. the food trailer) has only these. */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Check, GripVertical, ExternalLink, FileText, ImagePlus, Loader2, Plus, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError, Input, Label, Select, Textarea } from "@/components/ui/form";
import { cn } from "@/lib/cn";
import { createClient } from "@/lib/supabase/client";
import { saveDocuments, saveGallery, saveListingBasics, type GalleryPhoto, type ListingBasics, type SaleDocument } from "@/app/(app)/business-sale/actions";
import { thumb, type GalleryDisplay } from "@/lib/sales/format";

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));

function Saved({ pending, saved, onSave, label }: { pending: boolean; saved: boolean; onSave: () => void; label: string }) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      {saved && <span className="text-[0.8125rem] font-medium text-emerald-700">Saved.</span>}
      <Button variant="primary" disabled={pending} onClick={onSave}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}{label}</Button>
    </div>
  );
}

/** Asking price, description, place, specs and cost to buy new. */
export function BasicsEditor({ listingId, details, asset }: { listingId: string; details: Record<string, unknown>; asset: boolean }) {
  const router = useRouter();
  const [f, setF] = useState<ListingBasics>({
    askingPrice: str(details.askingPrice), askingPriceMin: str(details.askingPriceMin), askingPriceMax: str(details.askingPriceMax),
    description: str(details.description), category: str(details.category), subcategory: str(details.subcategory), suburb: str(details.suburb), state: str(details.state),
    specs: Array.isArray(details.specs) ? (details.specs as { label: string; value: string }[]) : [],
    replacementCost: str(details.replacementCost), replacementNote: str(details.replacementNote),
    askingPriceGst: details.askingPriceGst === true, replacementGst: details.replacementGst === true,
  });
  const [range, setRange] = useState(!!(details.askingPriceMin || details.askingPriceMax));
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const set = (p: Partial<ListingBasics>) => { setF((x) => ({ ...x, ...p })); setSaved(false); };
  const specs = f.specs ?? [];
  const setSpec = (i: number, p: Partial<{ label: string; value: string }>) => set({ specs: specs.map((s, j) => (j === i ? { ...s, ...p } : s)) });
  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-2xl bg-surface p-4 ring-1 ring-line">
        <div className="flex flex-wrap items-end gap-3">
          {range ? (<>
            <div className="w-full sm:w-44"><Label htmlFor="lb-min">Asking price from</Label><Input id="lb-min" inputMode="decimal" value={str(f.askingPriceMin)} onChange={(e) => set({ askingPriceMin: e.target.value })} placeholder="$" /></div>
            <div className="w-full sm:w-44"><Label htmlFor="lb-max">to</Label><Input id="lb-max" inputMode="decimal" value={str(f.askingPriceMax)} onChange={(e) => set({ askingPriceMax: e.target.value })} placeholder="$" /></div>
          </>) : (
            <div className="w-full sm:w-52"><Label htmlFor="lb-price">Asking price</Label><Input id="lb-price" inputMode="decimal" value={str(f.askingPrice)} onChange={(e) => set({ askingPrice: e.target.value })} placeholder="$" /></div>
          )}
          <label className="flex h-10 items-center gap-2 text-[0.8125rem] text-ink"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={!!f.askingPriceGst} onChange={(e) => set({ askingPriceGst: e.target.checked })} />Plus GST</label>
          <button type="button" onClick={() => { setRange(!range); set(range ? { askingPriceMin: "", askingPriceMax: "" } : { askingPrice: "" }); }} className="h-10 text-[0.8125rem] font-medium text-brand-700">{range ? "One price instead" : "A price range instead"}</button>
        </div>
        <div><Label htmlFor="lb-desc" hint="the line under the title">Description</Label><Textarea id="lb-desc" rows={3} value={str(f.description)} onChange={(e) => set({ description: e.target.value })} placeholder={asset ? "e.g. 4.2 m fully fitted food trailer, built 2023, registered and compliant." : "e.g. Busy specialty café in the Canberra CBD."} /></div>
        <div className="grid gap-3 sm:grid-cols-4">
          <div><Label htmlFor="lb-cat">Category</Label><Input id="lb-cat" value={str(f.category)} onChange={(e) => set({ category: e.target.value })} placeholder={asset ? "e.g. Food trailer" : "e.g. Café"} /></div>
          <div><Label htmlFor="lb-type" hint="optional">Type</Label><Input id="lb-type" value={str(f.subcategory)} onChange={(e) => set({ subcategory: e.target.value })} /></div>
          <div><Label htmlFor="lb-sub">Suburb</Label><Input id="lb-sub" value={str(f.suburb)} onChange={(e) => set({ suburb: e.target.value })} /></div>
          <div><Label htmlFor="lb-state">State</Label><Input id="lb-state" value={str(f.state)} onChange={(e) => set({ state: e.target.value })} placeholder="ACT" /></div>
        </div>
      </div>

      <div className="space-y-3 rounded-2xl bg-surface p-4 ring-1 ring-line">
        <div><p className="text-[0.875rem] font-semibold text-ink">Specifications</p><p className="text-[0.75rem] text-ink-muted">Shown as a table on the buyer page — e.g. Length · 4.2 m, Power · 3 × 15 A, Water · 2 × 80 L tanks.</p></div>
        {specs.map((s, i) => (
          <div key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_auto] items-center gap-2">
            <Input aria-label="Specification" value={s.label} onChange={(e) => setSpec(i, { label: e.target.value })} placeholder="e.g. Length" />
            <Input aria-label="Value" value={s.value} onChange={(e) => setSpec(i, { value: e.target.value })} placeholder="e.g. 4.2 m" />
            <button type="button" aria-label="Remove" onClick={() => set({ specs: specs.filter((_, j) => j !== i) })} className="grid h-10 w-9 place-items-center text-ink-muted hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
        <Button onClick={() => set({ specs: [...specs, { label: "", value: "" }] })}><Plus className="h-4 w-4" />Add a specification</Button>
      </div>

      <div className="space-y-3 rounded-2xl bg-surface p-4 ring-1 ring-line">
        <div><p className="text-[0.875rem] font-semibold text-ink">Cost to buy new</p><p className="text-[0.75rem] text-ink-muted">Shown beside the asking price. Add the quote itself under Documents.</p></div>
        <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
          <div><Label htmlFor="lb-rep">Replacement cost</Label><Input id="lb-rep" inputMode="decimal" value={str(f.replacementCost)} onChange={(e) => set({ replacementCost: e.target.value })} placeholder="$" />
            <label className="mt-1.5 flex items-center gap-2 text-[0.8125rem] text-ink"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={!!f.replacementGst} onChange={(e) => set({ replacementGst: e.target.checked })} />Plus GST</label></div>
          <div><Label htmlFor="lb-repn" hint="optional">Where it's from</Label><Input id="lb-repn" value={str(f.replacementNote)} onChange={(e) => set({ replacementNote: e.target.value })} placeholder="e.g. Manufacturer's quote, November 2026, ex GST" /></div>
        </div>
      </div>
      <FormError message={err} />
      <Saved pending={pending} saved={saved} label="Save details" onSave={() => start(async () => {
        setErr(null);
        const r = await saveListingBasics(listingId, range ? { ...f, askingPrice: null } : { ...f, askingPriceMin: null, askingPriceMax: null });
        if (!r.ok) { setErr(r.error); return; } setSaved(true); router.refresh();
      })} />
    </div>
  );
}

/** Shrink a photo to 2400 px wide (plenty for a slideshow) and upload it to sale-media/<org>/gallery/… */
async function uploadPhoto(orgId: string, file: File): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error(`${file.name}: use a JPG, PNG or WebP photo.`);
  let blob: Blob = file, ext = (file.name.split(".").pop() || "jpg").toLowerCase();
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 2400 / bmp.width);
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    const out = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.86));
    if (out) { blob = out; ext = "jpg"; }
  } catch { /* upload as is */ }
  if (blob.size > 25 * 1024 * 1024) throw new Error(`${file.name} is over 25 MB.`);
  const supabase = createClient();
  const path = `${orgId}/gallery/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from("sale-media").upload(path, blob, { contentType: blob.type || file.type, cacheControl: "31536000", upsert: false });
  if (error) throw new Error(error.message);
  return supabase.storage.from("sale-media").getPublicUrl(path).data.publicUrl;
}

/** Photo gallery, and whether the top of the buyer page is the 360° walkthrough or a slideshow of these photos. */
export function GalleryEditor({ orgId, listingId, initial, display: initialDisplay, hasTour }: { orgId: string; listingId: string; initial: GalleryPhoto[]; display: GalleryDisplay; hasTour: boolean }) {
  const router = useRouter();
  const [photos, setPhotos] = useState<GalleryPhoto[]>(initial);
  const [display, setDisplay] = useState<GalleryDisplay>(initialDisplay);
  // drag and drop: the photo being dragged, and the one it's over
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);
  const drop = (to: number) => {
    if (dragFrom === null || dragFrom === to) { setDragFrom(null); setDragOver(null); return; }
    const n = [...photos]; const [m] = n.splice(dragFrom, 1); n.splice(to, 0, m); change(n);
    setDragFrom(null); setDragOver(null);
  };
  const [busy, setBusy] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const change = (n: GalleryPhoto[]) => { setPhotos(n); setSaved(false); };
  const move = (i: number, d: -1 | 1) => { const n = [...photos]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; change(n); };
  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    setErr(null); setBusy(files.length);
    const added: GalleryPhoto[] = [];
    for (const f of Array.from(files)) {
      try { added.push({ url: await uploadPhoto(orgId, f), caption: "" }); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
      setBusy((b) => b - 1);
    }
    change([...photos, ...added]);
  };
  return (
    <div className="space-y-4">
      <fieldset className="rounded-2xl bg-surface p-4 ring-1 ring-line">
        <legend className="sr-only">Top of the buyer page</legend>
        <p className="text-[0.875rem] font-semibold text-ink">Top of the buyer page</p>
        <div className="mt-2.5 grid grid-cols-2 gap-2 lg:grid-cols-4">
          {LAYOUTS.map((o) => (
            <label key={o.value} className={cn("flex cursor-pointer flex-col gap-2 rounded-xl p-2.5 ring-1 ring-inset", display === o.value ? "bg-brand-50 ring-brand-300 dark:bg-brand-500/15" : "ring-line hover:bg-canvas")}>
              <input type="radio" name="g-display" value={o.value} checked={display === o.value} onChange={() => { setDisplay(o.value); setSaved(false); }} className="sr-only" />
              <LayoutIcon kind={o.value} />
              <span className="text-[0.8125rem] font-medium text-ink">{o.label}{o.value === "tour" && !hasTour ? " (no rooms yet)" : ""}</span>
              <span className="text-[0.75rem] leading-snug text-ink-muted">{o.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {photos.length > 1 && <p className="text-[0.75rem] text-ink-muted">Drag a photo to move it, or use the arrows. The first photo is the cover.</p>}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map((p, i) => (
          <div key={p.url} draggable onDragStart={(e) => { setDragFrom(i); e.dataTransfer.effectAllowed = "move"; }} onDragEnd={() => { setDragFrom(null); setDragOver(null); }}
            onDragOver={(e) => { if (dragFrom === null) return; e.preventDefault(); e.dataTransfer.dropEffect = "move"; if (dragOver !== i) setDragOver(i); }} onDrop={(e) => { e.preventDefault(); drop(i); }}
            className={cn("overflow-hidden rounded-2xl bg-surface ring-1 ring-line transition-shadow", dragFrom === i && "opacity-50", dragOver === i && dragFrom !== i && "ring-2 ring-brand-500")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <div className="relative cursor-grab active:cursor-grabbing">
              <img src={thumb(p.url, 640, 420)} alt={p.caption ?? ""} draggable={false} className="aspect-[3/2] w-full object-cover" />
              <span aria-hidden className="absolute left-2 top-2 grid h-8 w-8 place-items-center rounded-lg bg-black/55 text-white"><GripVertical className="h-4 w-4" /></span>
            </div>
            <div className="space-y-2 p-3">
              <Input aria-label={`Caption for photo ${i + 1}`} value={p.caption ?? ""} onChange={(e) => change(photos.map((x, j) => (j === i ? { ...x, caption: e.target.value } : x)))} placeholder="Caption (optional)" />
              <div className="flex items-center justify-between gap-2 text-[0.75rem] text-ink-muted">
                <span>{i === 0 ? "Cover photo" : `Photo ${i + 1}`}</span>
                <span className="flex gap-1">
                  <button type="button" aria-label="Move earlier" disabled={i === 0} onClick={() => move(i, -1)} className="grid h-9 w-9 place-items-center rounded-lg ring-1 ring-inset ring-line disabled:opacity-40"><ArrowUp className="h-4 w-4" /></button>
                  <button type="button" aria-label="Move later" disabled={i === photos.length - 1} onClick={() => move(i, 1)} className="grid h-9 w-9 place-items-center rounded-lg ring-1 ring-inset ring-line disabled:opacity-40"><ArrowDown className="h-4 w-4" /></button>
                  <button type="button" aria-label="Remove photo" onClick={() => change(photos.filter((_, j) => j !== i))} className="grid h-9 w-9 place-items-center rounded-lg text-ink-muted ring-1 ring-inset ring-line hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                </span>
              </div>
            </div>
          </div>
        ))}
        <label className={cn("grid min-h-48 cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-line bg-canvas p-4 text-center text-[0.8125rem] text-ink-muted hover:text-ink", busy > 0 && "pointer-events-none opacity-70")}>
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => { void add(e.target.files); e.target.value = ""; }} />
          <span className="flex flex-col items-center gap-2">{busy > 0 ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-6 w-6" />}{busy > 0 ? `Uploading ${busy}…` : "Add photos"}</span>
        </label>
      </div>
      <FormError message={err} />
      <Saved pending={pending} saved={saved} label="Save gallery" onSave={() => start(async () => { setErr(null); const r = await saveGallery(listingId, photos, display); if (!r.ok) { setErr(r.error); return; } setSaved(true); router.refresh(); })} />
    </div>
  );
}

/** Documents for buyers (e.g. the manufacturer's quote): private files, shown to everyone or only to signed buyers. */
export function DocumentsEditor({ orgId, listingId, initial }: { orgId: string; listingId: string; initial: SaleDocument[] }) {
  const router = useRouter();
  const [docs, setDocs] = useState<SaleDocument[]>(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const change = (n: SaleDocument[]) => { setDocs(n); setSaved(false); };
  const add = async (file: File | undefined) => {
    if (!file) return;
    setErr(null);
    if (!/^(application\/pdf|image\/(jpeg|png|webp))$/.test(file.type)) { setErr("Use a PDF, or a photo of the document."); return; }
    if (file.size > 25 * 1024 * 1024) { setErr("That file is over 25 MB."); return; }
    setBusy(true);
    const ext = (file.name.split(".").pop() || "pdf").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `${orgId}/docs/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await createClient().storage.from("sale-docs").upload(path, file, { contentType: file.type, upsert: false });
    setBusy(false);
    if (error) { setErr(/bucket not found/i.test(error.message) ? "Run the database update 0141_sale_assets_gallery.sql first." : error.message); return; }
    change([...docs, { name: file.name.replace(/\.[^.]+$/, ""), path, visibility: "buyers" }]);
  };
  const open = async (path: string) => {
    const { data, error } = await createClient().storage.from("sale-docs").createSignedUrl(path, 600);
    if (error || !data) { setErr(error?.message ?? "Couldn't open it."); return; }
    window.open(data.signedUrl, "_blank", "noopener");
  };
  return (
    <div className="space-y-3">
      <p className="text-[0.8125rem] text-ink-muted">E.g. the manufacturer&apos;s replacement quote, compliance certificates or the service history. Files are private: buyers get a link that works for an hour.</p>
      {docs.map((d, i) => (
        <div key={d.path} className="grid grid-cols-1 items-center gap-2 rounded-2xl bg-surface p-3 ring-1 ring-line sm:grid-cols-[auto_minmax(0,1fr)_14rem_auto]">
          <FileText className="hidden h-5 w-5 text-ink-muted sm:block" />
          <Input aria-label="Document name" value={d.name} onChange={(e) => change(docs.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
          <Select aria-label="Who can see it" value={d.visibility} onChange={(e) => change(docs.map((x, j) => (j === i ? { ...x, visibility: e.target.value as "public" | "buyers" } : x)))}>
            <option value="buyers">Signed buyers only</option>
            <option value="public">Everyone who sees the page</option>
          </Select>
          <span className="flex gap-1">
            <button type="button" aria-label={`Open ${d.name}`} onClick={() => open(d.path)} className="grid h-10 w-10 place-items-center rounded-lg text-ink-muted ring-1 ring-inset ring-line hover:text-ink"><ExternalLink className="h-4 w-4" /></button>
            <button type="button" aria-label={`Remove ${d.name}`} onClick={() => change(docs.filter((_, j) => j !== i))} className="grid h-10 w-10 place-items-center rounded-lg text-ink-muted ring-1 ring-inset ring-line hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
          </span>
        </div>
      ))}
      <label className={cn("inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg px-3.5 text-[0.875rem] font-medium text-ink ring-1 ring-inset ring-line hover:bg-canvas", busy && "pointer-events-none opacity-70")}>
        <input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { void add(e.target.files?.[0]); e.target.value = ""; }} />
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}{busy ? "Uploading…" : "Add a document"}
      </label>
      <FormError message={err} />
      <Saved pending={pending} saved={saved} label="Save documents" onSave={() => start(async () => { setErr(null); const r = await saveDocuments(listingId, docs); if (!r.ok) { setErr(r.error); return; } setSaved(true); router.refresh(); })} />
    </div>
  );
}

const LAYOUTS: { value: GalleryDisplay; label: string; hint: string }[] = [
  { value: "slideshow", label: "Slideshow", hint: "One big photo at a time; buyers swipe through." },
  { value: "mosaic", label: "Mosaic", hint: "The cover photo large, four beside it; tap for all." },
  { value: "grid", label: "Grid", hint: "Every photo in even rows; tap to enlarge." },
  { value: "tour", label: "360° walkthrough", hint: "The rooms first; photos further down." },
];

/** A small sketch of each layout, so the choice reads at a glance. */
function LayoutIcon({ kind }: { kind: GalleryDisplay }) {
  const box = "fill-current opacity-40";
  return (
    <svg viewBox="0 0 60 36" className="h-9 w-full text-ink-muted" aria-hidden>
      {kind === "slideshow" && <><rect x="8" y="2" width="44" height="26" rx="3" className={box} /><circle cx="25" cy="33" r="1.6" className="fill-current" /><circle cx="30" cy="33" r="1.6" className={box} /><circle cx="35" cy="33" r="1.6" className={box} /></>}
      {kind === "mosaic" && <><rect x="2" y="2" width="30" height="32" rx="3" className={box} /><rect x="34" y="2" width="11" height="15" rx="2" className={box} /><rect x="47" y="2" width="11" height="15" rx="2" className={box} /><rect x="34" y="19" width="11" height="15" rx="2" className={box} /><rect x="47" y="19" width="11" height="15" rx="2" className={box} /></>}
      {kind === "grid" && [0, 1, 2].flatMap((c) => [0, 1].map((r) => <rect key={`${c}${r}`} x={2 + c * 19.3} y={2 + r * 17} width="17.3" height="15" rx="2" className={box} />))}
      {kind === "tour" && <><rect x="2" y="2" width="56" height="32" rx="3" className={box} /><path d="M22 18a8 4 0 1 0 16 0a8 4 0 1 0-16 0" className="fill-none stroke-current" strokeWidth="1.5" /><path d="M36 14l3 4-4 1" className="fill-none stroke-current" strokeWidth="1.5" /></>}
    </svg>
  );
}
