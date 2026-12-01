"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, ImagePlus, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/form";
import { uploadPhoto } from "@/components/ui/photo-upload";
import { SIGNAGE_ICONS, SignageIcon } from "@/lib/signage/icons";
import type { Catalogue, SgCategory, SgOption, SgProduct, SgSub, SignageSettings } from "@/lib/signage/catalogue";
import { addNode, moveNode, saveNode, saveShowroom, setupCatalogue } from "@/app/(app)/printing/catalogue/actions";

type Kind = "category" | "sub" | "product" | "option";
const ENGINE: Record<string, string> = { roll: "Per metre (roll)", tiered: "Price list sizes & quantities", area: "Per m² tiers", package: "Package parts", print3d: "3D slicing", manual: "Quoted by hand" };
const MODE: Record<string, string> = { instant: "Instant price", estimate: "Estimate (range)", manual: "We'll quote" };

/** An on/off switch that saves straight away. */
function Switch({ on, label, onChange, disabled }: { on: boolean; label: string; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-50 ${on ? "bg-brand-600" : "bg-zinc-300"}`}>
      <span className={`inline-block h-5 w-5 transform rounded-full bg-surface shadow transition-transform ${on ? "translate-x-5" : "translate-x-0.5"}`} />
    </button>
  );
}

function useAct() {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) => start(async () => { setErr(null); const r = await fn(); if (!r.ok) setErr(r.error ?? "Couldn't save."); else { after?.(); router.refresh(); } });
  return { busy, err, run };
}

export function SetupCatalogue() {
  const { busy, err, run } = useAct();
  return (
    <Card className="p-5">
      <h2 className="text-[1.0625rem] font-semibold text-ink">Set up the signage catalogue</h2>
      <p className="mt-1 max-w-2xl text-[0.875rem] text-ink-muted">Adds the 18 categories (building signs to 3D printing) with their products and options, and a first price book from your sign price list. Prices you haven&rsquo;t checked are never quoted to customers.</p>
      <Button className="mt-3" variant="primary" disabled={busy} onClick={() => run(setupCatalogue)}>Set up the catalogue</Button>
      {err && <p role="alert" className="mt-2 text-[0.8125rem] text-red-700">{err}</p>}
    </Card>
  );
}

export function ShowroomSettings({ s }: { s: SignageSettings }) {
  const { busy, err, run } = useAct();
  const [open, setOpen] = useState(false);
  const [v, setV] = useState({ heroTitle: s.heroTitle ?? "", heroAccent: s.heroAccent ?? "", intro: s.intro ?? "", localTitle: s.localTitle ?? "", localText: s.localText ?? "", estimatePct: String(s.estimatePct), origins: s.origins.join("\n") });
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center gap-3">
        <Switch on={s.enabled} label="Signage showroom on the website" disabled={busy} onChange={(on) => run(() => saveShowroom({ enabled: on }))} />
        <div className="min-w-0 flex-1 basis-60">
          <p className="text-[0.875rem] font-medium text-ink">{s.enabled ? "The signage showroom is live" : "The signage showroom is off"}</p>
          <p className="text-[0.75rem] text-ink-muted">{s.enabled ? "Customers can browse, price and send projects." : "Only your team can preview it until you switch it on."}</p>
        </div>
        <Button size="sm" variant="ghost" onClick={() => setOpen(!open)}><Pencil className="h-4 w-4" />Showroom words &amp; settings</Button>
      </div>
      {open && (
        <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
          <label className="text-[0.75rem] text-ink-muted">Headline<Input value={v.heroTitle} placeholder="You imagine it." onChange={(e) => setV({ ...v, heroTitle: e.target.value })} /></label>
          <label className="text-[0.75rem] text-ink-muted">Headline, second line (orange)<Input value={v.heroAccent} placeholder="We make it." onChange={(e) => setV({ ...v, heroAccent: e.target.value })} /></label>
          <label className="text-[0.75rem] text-ink-muted sm:col-span-2">Intro<Textarea rows={2} value={v.intro} onChange={(e) => setV({ ...v, intro: e.target.value })} /></label>
          <label className="text-[0.75rem] text-ink-muted">Local section heading<Input value={v.localTitle} placeholder="Canberra's local printing & signage experts" onChange={(e) => setV({ ...v, localTitle: e.target.value })} /></label>
          <label className="text-[0.75rem] text-ink-muted">Estimate range (± %)<Input inputMode="decimal" value={v.estimatePct} onChange={(e) => setV({ ...v, estimatePct: e.target.value })} /></label>
          <label className="text-[0.75rem] text-ink-muted sm:col-span-2">Local section text<Textarea rows={3} value={v.localText} onChange={(e) => setV({ ...v, localText: e.target.value })} /></label>
          <label className="text-[0.75rem] text-ink-muted sm:col-span-2">Other websites allowed to use your quote engine (one per line, e.g. a LeadPages signage site)<Textarea rows={2} value={v.origins} placeholder="https://signs.example.com.au" onChange={(e) => setV({ ...v, origins: e.target.value })} /></label>
          <div className="flex flex-wrap gap-2 sm:col-span-2"><Button size="sm" variant="primary" disabled={busy} onClick={() => run(() => saveShowroom(v), () => setOpen(false))}>Save</Button><Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button></div>
        </div>
      )}
      {err && <p role="alert" className="mt-2 text-[0.8125rem] text-red-700">{err}</p>}
    </Card>
  );
}

/** Edit panel shared by every level: name, blurb, icon, photo, and the extra fields that level has. */
function Editor({ kind, row, orgId, onDone }: { kind: Kind; row: SgCategory | SgSub | SgProduct | SgOption; orgId: string; onDone: () => void }) {
  const { busy, err, run } = useAct();
  const r = row as unknown as Record<string, unknown>;
  const [v, setV] = useState<Record<string, string>>(Object.fromEntries(["name", "blurb", "description", "icon", "photo_url", "seo_title", "seo_description", "turnaround", "keywords"].map((k) => [k, (r[k] as string) ?? ""])));
  const [up, setUp] = useState<string | null>(null);
  const has = (k: string) => k in r;
  const upload = async (f: File | undefined) => { if (!f) return; setUp("Uploading…"); try { const url = await uploadPhoto(orgId, "signage", f); setV((x) => ({ ...x, photo_url: url })); setUp(null); } catch (e) { setUp(e instanceof Error ? e.message : "Upload failed"); } };
  const patch = Object.fromEntries(Object.entries(v).filter(([k]) => has(k)));
  return (
    <div className="space-y-3 bg-canvas px-4 py-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-[0.75rem] text-ink-muted">Name<Input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></label>
        {has("icon") && <label className="text-[0.75rem] text-ink-muted">Icon<Select value={v.icon || "box"} onChange={(e) => setV({ ...v, icon: e.target.value })}>{Object.entries(SIGNAGE_ICONS).map(([k, x]) => <option key={k} value={k}>{x.label}</option>)}</Select></label>}
        {has("blurb") && <label className="text-[0.75rem] text-ink-muted sm:col-span-2">Short description (on the tile)<Input value={v.blurb} onChange={(e) => setV({ ...v, blurb: e.target.value })} /></label>}
        {has("description") && <label className="text-[0.75rem] text-ink-muted sm:col-span-2">Page description<Textarea rows={3} value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} /></label>}
        {has("seo_title") && <label className="text-[0.75rem] text-ink-muted">Search engine title<Input value={v.seo_title} onChange={(e) => setV({ ...v, seo_title: e.target.value })} /></label>}
        {has("seo_description") && <label className="text-[0.75rem] text-ink-muted">Search engine description<Input value={v.seo_description} onChange={(e) => setV({ ...v, seo_description: e.target.value })} /></label>}
        {has("turnaround") && <label className="text-[0.75rem] text-ink-muted">Typical turnaround<Input value={v.turnaround} placeholder="2–4 business days" onChange={(e) => setV({ ...v, turnaround: e.target.value })} /></label>}
        {has("keywords") && <label className="text-[0.75rem] text-ink-muted">Extra search words<Input value={v.keywords} onChange={(e) => setV({ ...v, keywords: e.target.value })} /></label>}
      </div>
      {has("photo_url") && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex h-16 w-24 items-center justify-center overflow-hidden rounded-lg bg-surface ring-1 ring-line">
            {v.photo_url ? <img src={v.photo_url} alt="" className="h-full w-full object-cover" /> : <SignageIcon name={v.icon} className="h-7 w-7 text-ink-muted" />}
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-surface px-3 py-1.5 text-[0.8125rem] font-medium text-ink ring-1 ring-line hover:bg-canvas"><ImagePlus className="h-4 w-4" />{v.photo_url ? "Change photo" : "Add photo"}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => upload(e.target.files?.[0])} /></label>
          {v.photo_url && <Button size="sm" variant="ghost" onClick={() => setV({ ...v, photo_url: "" })}>Use the icon instead</Button>}
          {up && <span className="text-[0.75rem] text-ink-muted">{up}</span>}
        </div>
      )}
      {err && <p role="alert" className="text-[0.8125rem] text-red-700">{err}</p>}
      <div className="flex flex-wrap gap-2"><Button size="sm" variant="primary" disabled={busy} onClick={() => run(() => saveNode(kind, row.id, patch), onDone)}>Save</Button><Button size="sm" variant="ghost" onClick={onDone}>Cancel</Button></div>
    </div>
  );
}

function Row({ kind, row, orgId, depth, extra, children, onToggleOpen, open }: { kind: Kind; row: SgCategory | SgSub | SgProduct | SgOption; orgId: string; depth: number; extra?: React.ReactNode; children?: React.ReactNode; onToggleOpen?: () => void; open?: boolean }) {
  const { busy, err, run } = useAct();
  const [edit, setEdit] = useState(false);
  const r = row as unknown as { name: string; blurb?: string | null; icon?: string | null; photo_url?: string | null; visible: boolean };
  return (
    <li>
      <div className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2.5 pr-3 ${r.visible ? "" : "opacity-60"}`} style={{ paddingLeft: 12 + depth * 20 }}>
        {onToggleOpen ? <button type="button" onClick={onToggleOpen} aria-label={open ? "Collapse" : "Expand"} className="rounded p-0.5 text-ink-muted hover:text-ink">{open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</button> : <span className="w-5" />}
        <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-canvas ring-1 ring-line">{r.photo_url ? <img src={r.photo_url} alt="" className="h-full w-full object-cover" /> : <SignageIcon name={r.icon} className="h-4 w-4 text-ink-muted" />}</span>
        <div className="min-w-0 flex-1 basis-48">
          <p className={`truncate text-ink ${kind === "category" ? "text-[0.9375rem] font-semibold" : "text-[0.875rem]"}`}>{r.name}</p>
          {r.blurb && kind !== "option" && <p className="truncate text-[0.75rem] text-ink-muted">{r.blurb}</p>}
        </div>
        {extra}
        <div className="flex items-center gap-0.5">
          <Button size="sm" variant="ghost" aria-label={`Move ${r.name} up`} disabled={busy} onClick={() => run(() => moveNode(kind, row.id, -1))}><ArrowUp className="h-3.5 w-3.5" /></Button>
          <Button size="sm" variant="ghost" aria-label={`Move ${r.name} down`} disabled={busy} onClick={() => run(() => moveNode(kind, row.id, 1))}><ArrowDown className="h-3.5 w-3.5" /></Button>
          <Button size="sm" variant="ghost" aria-label={`Edit ${r.name}`} onClick={() => setEdit(!edit)}><Pencil className="h-3.5 w-3.5" /></Button>
        </div>
        <Switch on={r.visible} label={`Show ${r.name}`} disabled={busy} onChange={(on) => run(() => saveNode(kind, row.id, { visible: on }))} />
      </div>
      {err && <p role="alert" className="px-4 pb-2 text-[0.8125rem] text-red-700">{err}</p>}
      {edit && <Editor kind={kind} row={row} orgId={orgId} onDone={() => setEdit(false)} />}
      {children}
    </li>
  );
}

function AddInline({ label, onAdd }: { label: string; onAdd: (name: string) => Promise<{ ok: boolean; error?: string }> }) {
  const { busy, err, run } = useAct();
  const [name, setName] = useState<string | null>(null);
  if (name === null) return <button type="button" onClick={() => setName("")} className="inline-flex items-center gap-1 text-[0.75rem] font-medium text-brand-700 hover:underline"><Plus className="h-3.5 w-3.5" />{label}</button>;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input autoFocus value={name} placeholder="Name" onChange={(e) => setName(e.target.value)} className="max-w-xs" />
      <Button size="sm" variant="primary" disabled={busy} onClick={() => run(() => onAdd(name), () => setName(null))}>Add</Button>
      <Button size="sm" variant="ghost" onClick={() => setName(null)}>Cancel</Button>
      {err && <span role="alert" className="text-[0.75rem] text-red-700">{err}</span>}
    </div>
  );
}

function ProductRow({ p, cat, orgId, depth }: { p: SgProduct; cat: Catalogue; orgId: string; depth: number }) {
  const { busy, err, run } = useAct();
  const [open, setOpen] = useState(false);
  const opts = cat.options.filter((o) => o.product_id === p.id);
  return (
    <Row kind="product" row={p} orgId={orgId} depth={depth} open={open} onToggleOpen={opts.length ? () => setOpen(!open) : undefined}
      extra={<div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-canvas px-2 py-0.5 text-[0.6875rem] text-ink-muted ring-1 ring-line">{ENGINE[p.engine]}</span>
        <Select aria-label={`How ${p.name} is quoted`} value={p.quote_mode} disabled={busy || p.engine === "manual"} onChange={(e) => run(() => saveNode("product", p.id, { quote_mode: e.target.value }))} className="h-8 w-auto py-0 text-[0.75rem]">
          {Object.entries(MODE).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </Select>
        {err && <span role="alert" className="text-[0.75rem] text-red-700">{err}</span>}
      </div>}>
      {open && <ul className="border-t border-line bg-canvas">{opts.map((o) => <Row key={o.id} kind="option" row={o} orgId={orgId} depth={depth + 1} extra={<span className="text-[0.6875rem] text-ink-muted">{({ material: "Material", finish: "Finish", cutting: "Cutting", install: "Installation", extra: "Extra" } as Record<string, string>)[o.kind]}{o.price_key ? "" : " · no extra charge"}</span>} />)}</ul>}
    </Row>
  );
}

function CategoryRow({ c, cat, orgId }: { c: SgCategory; cat: Catalogue; orgId: string }) {
  const [open, setOpen] = useState(false);
  const subs = cat.subs.filter((s) => s.category_id === c.id);
  const loose = cat.products.filter((p) => p.category_id === c.id && !p.subcategory_id);
  const count = cat.products.filter((p) => p.category_id === c.id).length;
  const on = cat.products.filter((p) => p.category_id === c.id && p.visible).length;
  return (
    <Row kind="category" row={c} orgId={orgId} depth={0} open={open} onToggleOpen={() => setOpen(!open)} extra={<span className="text-[0.75rem] tabular-nums text-ink-muted">{on}/{count} products on</span>}>
      {open && (
        <ul className="border-t border-line">
          {subs.map((s) => {
            const prods = cat.products.filter((p) => p.subcategory_id === s.id);
            const single = prods.length === 1 && prods[0].name === s.name;
            return (
              <Row key={s.id} kind="sub" row={s} orgId={orgId} depth={1}>
                <ul>{prods.map((p) => <ProductRow key={p.id} p={p} cat={cat} orgId={orgId} depth={single ? 2 : 2} />)}</ul>
                <div style={{ paddingLeft: 12 + 3 * 20 }} className="pb-2"><AddInline label="Add a product here" onAdd={(n) => addNode("product", c.id, n, s.id)} /></div>
              </Row>
            );
          })}
          {loose.map((p) => <ProductRow key={p.id} p={p} cat={cat} orgId={orgId} depth={1} />)}
          <li style={{ paddingLeft: 32 }} className="py-2.5"><AddInline label="Add a subcategory" onAdd={(n) => addNode("sub", c.id, n)} /></li>
        </ul>
      )}
    </Row>
  );
}

/** The whole catalogue: categories → subcategories → products → options, each with its own switch. */
export function CatalogueAdmin({ cat, orgId }: { cat: Catalogue; orgId: string }) {
  const products = cat.products.length, live = cat.products.filter((p) => p.visible).length;
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3 text-[0.8125rem] text-ink-muted">
        <span>{cat.categories.length} categories · {products} products ({live} switched on)</span>
        <span className="text-ink-faint">· Products priced by hand show &ldquo;We&rsquo;ll quote&rdquo;; prices are checked in Prices.</span>
      </div>
      <ul className="divide-y divide-line">{cat.categories.map((c) => <CategoryRow key={c.id} c={c} cat={cat} orgId={orgId} />)}</ul>
    </Card>
  );
}
