"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, Coffee, ImagePlus, Loader2, Plus, Search, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/form";
import { uploadPhoto } from "@/components/ui/photo-upload";
import { deleteProduct, saveGroupPrice, saveProduct, setDefaultFavourite, setProductFlag, type ProductInput } from "@/app/(app)/wholesale/actions";
import { cn } from "@/lib/cn";

export interface ProductRow extends ProductInput { id: string; groupPrices: Record<string, number> }

const money = (n: number) => n.toLocaleString("en-AU", { style: "currency", currency: "AUD" });
const pack = (kg?: number | null) => (kg == null || kg <= 0 ? "—" : kg >= 1 ? `${Number(kg.toFixed(3))} kg` : `${Math.round(kg * 1000)} g`);

/** An on/off switch (a real checkbox underneath, so it works with the keyboard and screen readers). */
export function Switch({ checked, onChange, disabled, label }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <label className={cn("relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center", disabled && "cursor-not-allowed opacity-50")}>
      <input type="checkbox" role="switch" aria-label={label} className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="absolute inset-0 rounded-full bg-zinc-300 transition peer-checked:bg-brand-500 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-400 peer-focus-visible:ring-offset-2" />
      <span className="absolute left-1 h-5 w-5 rounded-full bg-[#ffffff] shadow transition peer-checked:translate-x-5" />
    </label>
  );
}

function Thumb({ url, className }: { url?: string | null; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <img src={url} alt="" className={cn("rounded-lg object-cover", className)} /> : <span aria-hidden className={cn("grid place-items-center rounded-lg bg-brand-50 text-brand-500", className)}><Coffee className="h-1/2 w-1/2" /></span>;
}

/** Wholesale products: a searchable table, and the edit panel for the selected product. */
export function ProductsEditor({ orgId, rows, groups, categories, canEdit, adding, onAdded, defaultFavs = [] }: {
  orgId: string; rows: ProductRow[]; groups: string[]; categories: string[]; canEdit: boolean; defaultFavs?: string[]; adding?: boolean; onAdded?: () => void;
}) {
  const router = useRouter();
  const [find, setFind] = useState("");
  const [cat, setCat] = useState("");
  const [vis, setVis] = useState<"all" | "online" | "hidden" | "soldout">("all");
  const [desc, setDesc] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [, start] = useTransition();
  useEffect(() => { if (adding) { setSel(null); setIsNew(true); } }, [adding]);
  // the page header's "Add product" button
  useEffect(() => { const on = () => { setSel(null); setIsNew(true); }; window.addEventListener("wholesale:add-product", on); return () => window.removeEventListener("wholesale:add-product", on); }, []);
  const q = find.trim().toLowerCase();
  const list = useMemo(() => rows
    .filter((r) => !cat || (r.category ?? "") === cat)
    .filter((r) => vis === "all" || (vis === "online" ? r.active && !r.sold_out : vis === "hidden" ? !r.active : !!r.sold_out))
    .filter((r) => !q || `${r.name} ${r.sku ?? ""} ${r.description ?? ""}`.toLowerCase().includes(q))
    .sort((a, b) => (desc ? -1 : 1) * a.name.localeCompare(b.name)), [rows, cat, vis, q, desc]);
  const current = isNew ? null : rows.find((r) => r.id === sel) ?? null;
  const panelOpen = isNew || !!current;
  const close = () => { setSel(null); setIsNew(false); onAdded?.(); };

  return (
    <div className={cn("grid gap-6", panelOpen && "xl:grid-cols-[minmax(0,1.45fr)_minmax(22rem,1fr)]")}>
      <section className="min-w-0 overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)_minmax(0,0.9fr)] sm:items-end">
          <label className="flex h-10 items-center gap-2 rounded-lg px-3 ring-1 ring-inset ring-line-strong focus-within:ring-2 focus-within:ring-brand-400">
            <Search className="h-4 w-4 shrink-0 text-ink-muted" /><span className="sr-only">Search products</span>
            <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Search products…" className="h-full min-w-0 flex-1 bg-transparent text-[0.875rem] text-ink outline-none placeholder:text-ink-faint" />
          </label>
          <div><Label htmlFor="pf-cat">Category</Label><Select id="pf-cat" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{categories.map((c) => <option key={c} value={c}>{c}</option>)}</Select></div>
          <div><Label htmlFor="pf-vis">Visibility</Label><Select id="pf-vis" value={vis} onChange={(e) => setVis(e.target.value as typeof vis)}><option value="all">All products</option><option value="online">Online</option><option value="hidden">Hidden</option><option value="soldout">Sold out</option></Select></div>
        </div>
        {list.length === 0 ? <p className="px-5 py-10 text-center text-[0.875rem] text-ink-muted">{rows.length ? "No products match." : "No products yet."}</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-[0.875rem]">
              <thead><tr className="bg-zinc-50 text-left text-[0.8125rem] font-semibold text-ink">
                <th className="py-3 pl-5 pr-3"><button type="button" onClick={() => setDesc(!desc)} className="inline-flex items-center gap-1.5">Product<ArrowUp className={cn("h-4 w-4 transition", desc && "rotate-180")} /></button></th>
                <th className="px-3 py-3">Pack size</th><th className="px-3 py-3 text-right">Base price</th><th className="py-3 pl-3 pr-5 text-center">Online</th>
              </tr></thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.id} onClick={() => { setSel(r.id); setIsNew(false); }} aria-selected={sel === r.id}
                    className={cn("cursor-pointer border-t border-line transition-colors", sel === r.id ? "bg-brand-50" : "hover:bg-zinc-50/70")}>
                    <td className="py-3 pl-5 pr-3">
                      <div className="flex items-center gap-3">
                        <Thumb url={r.image_url} className="h-11 w-11 shrink-0" />
                        <div className="min-w-0">
                          <button type="button" className="text-left text-[0.9375rem] font-semibold text-ink focus:outline-none focus-visible:underline" onClick={(e) => { e.stopPropagation(); setSel(r.id); setIsNew(false); }}>{r.name}</button>
                          {r.description && <p className="line-clamp-2 max-w-md text-[0.8125rem] text-ink-muted">{r.description}</p>}
                          {(r.sold_out || !r.active) && <p className="text-[0.75rem] font-medium text-amber-700">{r.sold_out ? "Sold out" : "Hidden from ordering"}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-ink">{pack(r.weight_kg)}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-semibold tabular text-ink">{money(r.unit_price)}</td>
                    <td className="py-3 pl-3 pr-5 text-center" onClick={(e) => e.stopPropagation()}>
                      <Switch label={`${r.name} online`} checked={r.active} disabled={!canEdit} onChange={(v) => start(async () => { await setProductFlag(r.id, "active", v); router.refresh(); })} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {panelOpen && (
        <ProductPanel key={current?.id ?? "new"} orgId={orgId} p={current} groups={groups} categories={categories} canEdit={canEdit} isDefaultFav={!!current && defaultFavs.includes(current.id)}
          onClose={close} onSaved={(id) => { setIsNew(false); setSel(id); onAdded?.(); }} />
      )}
    </div>
  );
}

function ProductPanel({ orgId, p, groups, categories, canEdit, onClose, onSaved, isDefaultFav = false }: {
  orgId: string; p: ProductRow | null; groups: string[]; categories: string[]; canEdit: boolean; isDefaultFav?: boolean; onClose: () => void; onSaved: (id: string) => void;
}) {
  const [fav, setFav] = useState(isDefaultFav);
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [askDelete, setAskDelete] = useState(false);
  const [newCat, setNewCat] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [v, setV] = useState<ProductInput>({ sku: p?.sku ?? "", name: p?.name ?? "", category: p?.category ?? "", unit_price: p?.unit_price ?? 0, tax_rate: p?.tax_rate ?? 10, weight_kg: p?.weight_kg ?? null,
    min_qty: p?.min_qty ?? 1, active: p?.active ?? true, description: p?.description ?? "", image_url: p?.image_url ?? null, sold_out: p?.sold_out ?? false });
  const set = <K extends keyof ProductInput>(k: K, val: ProductInput[K]) => setV((x) => ({ ...x, [k]: val }));
  const catList = [...new Set([...categories, ...(p?.category ? [p.category] : [])])].sort((a, b) => a.localeCompare(b));
  const used = Object.keys(p?.groupPrices ?? {});
  const [extra, setExtra] = useState<string[]>([]);
  const shownGroups = [...used, ...extra.filter((g) => !used.includes(g))];
  const spare = groups.filter((g) => !shownGroups.includes(g));
  const ro = !canEdit;
  const save = () => start(async () => {
    const r = await saveProduct(p?.id ?? null, v).catch(() => ({ ok: false as const, error: "Couldn't reach the server." }));
    setMsg(r.ok ? { ok: true, text: "Saved." } : { ok: false, text: r.error });
    if (r.ok) { router.refresh(); onSaved(r.data.id); }
  });

  return (
    <aside className="self-start rounded-2xl bg-surface p-5 ring-1 ring-line xl:sticky xl:top-4" aria-label={p ? `Edit ${p.name}` : "Add product"}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div><h2 className="text-[1.5rem] font-bold tracking-tight text-ink">{p ? "Edit product" : "Add product"}</h2>{p && <p className="text-[0.9375rem] font-medium text-ink-muted">{p.name}</p>}</div>
        <button type="button" onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-lg text-ink-muted hover:bg-zinc-100 hover:text-ink"><X className="h-5 w-5" /></button>
      </div>
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <Thumb url={v.image_url} className="h-20 w-20 shrink-0" />
          {canEdit && (
            <div className="space-y-1.5">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-[0.8125rem] font-medium text-ink ring-1 ring-inset ring-line-strong hover:bg-zinc-50">
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}{v.image_url ? "Change photo" : "Add photo"}
                <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={uploading} onChange={async (e) => {
                  const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
                  setUploading(true); setMsg(null);
                  try { set("image_url", await uploadPhoto(orgId, "wholesale", f, 1200)); setMsg({ ok: true, text: "Photo added — save to keep it." }); }
                  catch (er) { setMsg({ ok: false, text: er instanceof Error ? er.message : "Upload failed." }); }
                  finally { setUploading(false); }
                }} />
              </label>
              {v.image_url && <button type="button" onClick={() => set("image_url", null)} className="block text-[0.75rem] text-ink-muted hover:text-rose-700">Remove photo</button>}
              <p className="text-[0.75rem] text-ink-muted">Shown on the customer&apos;s ordering page.</p>
            </div>
          )}
        </div>
        <div><Label htmlFor="pp-name">Product name *</Label><Input id="pp-name" value={v.name} disabled={ro} onChange={(e) => set("name", e.target.value)} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><Label htmlFor="pp-cat">Category</Label>
            {newCat ? <Input id="pp-cat" autoFocus placeholder="New category name" value={v.category ?? ""} disabled={ro} onChange={(e) => set("category", e.target.value)} />
              : <Select id="pp-cat" value={v.category ?? ""} disabled={ro} onChange={(e) => { if (e.target.value === "__new") { setNewCat(true); set("category", ""); } else set("category", e.target.value); }}>
                  <option value="">No category</option>{catList.map((c) => <option key={c} value={c}>{c}</option>)}<option value="__new">+ New category…</option>
                </Select>}
          </div>
          <div><Label htmlFor="pp-sku">SKU</Label><Input id="pp-sku" value={v.sku ?? ""} disabled={ro} onChange={(e) => set("sku", e.target.value)} /></div>
          <div><Label htmlFor="pp-kg" hint="per unit">Weight (kg)</Label><Input id="pp-kg" type="number" min={0} step="0.001" value={v.weight_kg ?? ""} disabled={ro} onChange={(e) => set("weight_kg", e.target.value === "" ? null : Number(e.target.value))} /></div>
          <div><Label htmlFor="pp-price" hint="ex GST">Base price *</Label><Input id="pp-price" type="number" min={0} step="0.01" value={v.unit_price} disabled={ro} onChange={(e) => set("unit_price", Number(e.target.value))} /></div>
          <div><Label htmlFor="pp-gst">GST treatment</Label><Select id="pp-gst" value={Number(v.tax_rate) > 0 ? "10" : "0"} disabled={ro} onChange={(e) => set("tax_rate", Number(e.target.value))}><option value="10">GST on sale (10%)</option><option value="0">GST-free</option></Select></div>
          <div><Label htmlFor="pp-min">Minimum quantity</Label><Input id="pp-min" type="number" min={1} value={v.min_qty ?? 1} disabled={ro} onChange={(e) => set("min_qty", Number(e.target.value))} /></div>
        </div>
        <div><Label htmlFor="pp-desc">Description</Label><Textarea id="pp-desc" rows={3} value={v.description ?? ""} disabled={ro} onChange={(e) => set("description", e.target.value)} /></div>
        <div className="space-y-3">
          <div className="flex items-start gap-3"><Switch label="Visible online" checked={v.active} disabled={ro} onChange={(x) => set("active", x)} /><div><p className="text-[0.875rem] font-medium text-ink">Visible online</p><p className="text-[0.8125rem] text-ink-muted">Show this product on customers&apos; ordering pages.</p></div></div>
          {p && <div className="flex items-start gap-3"><Switch label="Everyone's favourite" checked={fav} disabled={ro} onChange={(x) => { setFav(x); void setDefaultFavourite(p.id, x).then((r) => { if (!r.ok) setFav(!x); else router.refresh(); }); }} /><div><p className="text-[0.875rem] font-medium text-ink">Everyone&apos;s favourite</p><p className="text-[0.8125rem] text-ink-muted">Shows on every customer&apos;s Favourites tab (they can remove it).</p></div></div>}
          <div className="flex items-start gap-3"><Switch label="Marked as sold out" checked={!!v.sold_out} disabled={ro} onChange={(x) => set("sold_out", x)} /><div><p className="text-[0.875rem] font-medium text-ink">Marked as sold out</p><p className="text-[0.8125rem] text-ink-muted">Customers see it but can&apos;t order it until you switch this off.</p></div></div>
        </div>

        {p && (
          <div className="border-t border-line pt-4">
            <h3 className="text-[1.0625rem] font-bold text-ink">Price group overrides</h3>
            <p className="text-[0.8125rem] text-ink-muted">Special prices (ex GST) for customers in a price group. Blank uses the base price.</p>
            <div className="mt-3 space-y-2">
              {shownGroups.map((g) => <GroupPrice key={g} productId={p.id} group={g} value={p.groupPrices[g]} canEdit={canEdit} onRemoved={() => setExtra((x) => x.filter((y) => y !== g))} />)}
              {shownGroups.length === 0 && <p className="text-[0.8125rem] text-ink-muted">No overrides — every customer pays the base price.</p>}
            </div>
            {canEdit && spare.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Select aria-label="Price group to add" className="h-9 w-auto py-1" defaultValue="" onChange={(e) => { if (e.target.value) { setExtra((x) => [...x, e.target.value]); e.target.value = ""; } }}>
                  <option value="">+ Add override for…</option>{spare.map((g) => <option key={g} value={g}>{g}</option>)}
                </Select>
              </div>
            )}
            {groups.length === 0 && <p className="mt-2 text-[0.8125rem] text-ink-muted">Add price groups under Price groups to set customer-specific prices.</p>}
          </div>
        )}

        {msg && <p role="status" className={cn("text-[0.8125rem]", msg.ok ? "text-emerald-700" : "text-rose-700")}>{msg.text}</p>}
        {canEdit && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
            <div className="flex gap-2">
              <Button onClick={onClose}>Cancel</Button>
              {p && (askDelete
                ? <><Button variant="danger" disabled={pending} onClick={() => start(async () => { const r = await deleteProduct(p.id).catch(() => ({ ok: false as const, error: "Couldn't reach the server." })); if (!r.ok) setMsg({ ok: false, text: r.error }); else { router.refresh(); onClose(); } })}>Yes, delete</Button><Button variant="ghost" onClick={() => setAskDelete(false)}>Keep</Button></>
                : <Button variant="ghost" className="text-rose-700" onClick={() => setAskDelete(true)}><Trash2 className="h-4 w-4" />Delete</Button>)}
            </div>
            <Button variant="primary" className="h-10 px-5" disabled={pending || uploading || !v.name.trim()} onClick={save}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}{p ? "Save product" : "Add product"}</Button>
          </div>
        )}
        {askDelete && p && <p className="text-[0.75rem] text-rose-700">Delete {p.name} for good? Past orders keep their lines.</p>}
      </div>
    </aside>
  );
}

export function GroupPrice({ productId, group, value, canEdit, onRemoved, compact }: { productId: string; group: string; value: number | undefined; canEdit: boolean; onRemoved?: () => void; compact?: boolean }) {
  const router = useRouter();
  const [v, setV] = useState(value == null ? "" : String(value));
  const [pending, start] = useTransition();
  const [bad, setBad] = useState(false);
  const commit = (raw: string) => { const n = raw.trim() === "" ? null : Number(raw); if ((n ?? null) === (value ?? null)) return; if (n != null && !(n >= 0)) { setBad(true); return; } start(async () => { const r = await saveGroupPrice(productId, group, n); setBad(!r.ok); router.refresh(); }); };
  if (compact) {
    return (
      <input value={v} inputMode="decimal" disabled={!canEdit || pending} onChange={(e) => setV(e.target.value)} placeholder="—" onBlur={() => commit(v)}
        className={cn("h-8 w-24 rounded-lg border bg-surface px-2 text-right tabular text-[0.8125rem] text-ink", bad ? "border-rose-400" : "border-line-strong")} aria-label={`${group} price`} />
    );
  }
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_7.5rem_2.25rem] items-center gap-2">
      <span className="truncate rounded-lg px-3 py-2 text-[0.875rem] text-ink ring-1 ring-inset ring-line">{group}</span>
      <label className="flex h-10 items-center gap-1 rounded-lg px-2.5 ring-1 ring-inset ring-line-strong focus-within:ring-2 focus-within:ring-brand-400">
        <span className="text-[0.875rem] text-ink-muted">$</span>
        <input value={v} inputMode="decimal" disabled={!canEdit || pending} onChange={(e) => setV(e.target.value)} placeholder="Base" onBlur={() => commit(v)}
          className={cn("h-full w-full min-w-0 bg-transparent text-right tabular text-[0.875rem] text-ink outline-none", bad && "text-rose-700")} aria-label={`${group} price`} />
      </label>
      {canEdit && <button type="button" aria-label={`Remove ${group} price`} disabled={pending} onClick={() => { setV(""); if (value != null) commit(""); onRemoved?.(); }} className="grid h-9 w-9 place-items-center rounded-lg text-ink-muted hover:bg-zinc-100 hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>}
    </div>
  );
}

/** "Add product" in the page header — opens the edit panel empty. */
export function AddProductButton() {
  return <Button variant="primary" className="h-11 px-5 text-[0.9375rem]" onClick={() => window.dispatchEvent(new Event("wholesale:add-product"))}><Plus className="h-5 w-5" />Add product</Button>;
}
