import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServiceClient } from "@/lib/integrations/runtime";
import { createClient } from "@/lib/supabase/server";
import { publicOrg, type PublicOrg } from "@/lib/bookings/server";
import { ARTWORK } from "@/lib/printing/server";
import { readPrinting } from "@/lib/printing/core";
import { basketTotals, quoteProduct, type Quote, type Selection, type SliceInput } from "./engines";
import { productDef, readSignage, toBook, visibleCatalogue, type Catalogue, type SgProduct, type SignageSettings } from "./catalogue";

/**
 * Signage (public side, server only): the showroom's catalogue and prices, live quotes and project submission.
 * Everything a customer sees is read here with the service client and filtered to what the business has switched on.
 * Prices are always worked out here — a browser never sends a price, only what was chosen.
 */

export interface SignageOrg { org: PublicOrg; s: SignageSettings; gstPct: number; preview: boolean }

/** The business's showroom, or null when it isn't on. Staff of the business can preview it before it's switched on. */
export async function signageOrg(slug: string, allowPreview = false): Promise<SignageOrg | null> {
  const org = await publicOrg(slug).catch(() => null);
  if (!org) return null;
  const s = readSignage(org.rawSettings);
  let preview = false;
  if (!s.enabled) {
    if (!allowPreview) return null;
    try {
      const sb = await createClient();
      const { data } = await sb.rpc("is_org_staff", { org: org.id });
      preview = data === true;
    } catch { preview = false; }
    if (!preview) return null;
  }
  return { org, s, gstPct: readPrinting(org.rawSettings).gstPct, preview };
}

export async function loadCatalogue(orgId: string, db: SupabaseClient = createServiceClient()): Promise<Catalogue> {
  const [c, s, p, o] = await Promise.all([
    db.from("sg_categories").select("id, slug, name, blurb, description, icon, photo_url, seo_title, seo_description, visible, position").eq("organisation_id", orgId).order("position"),
    db.from("sg_subcategories").select("id, category_id, slug, name, blurb, icon, photo_url, visible, position").eq("organisation_id", orgId).order("position"),
    db.from("sg_products").select("id, category_id, subcategory_id, slug, name, blurb, description, icon, photo_url, engine, quote_mode, config, keywords, seo_title, seo_description, legacy, turnaround, visible, position").eq("organisation_id", orgId).order("position"),
    db.from("sg_options").select("id, product_id, kind, slug, name, blurb, icon, photo_url, price_key, per, is_default, visible, position").eq("organisation_id", orgId).order("position"),
  ]);
  for (const r of [c, s, p, o]) if (r.error) throw new Error(/sg_/.test(r.error.message) ? "Signage needs its database update first (0135_signage_catalogue.sql)." : r.error.message);
  return { categories: (c.data ?? []) as never, subs: (s.data ?? []) as never, products: (p.data ?? []) as never, options: (o.data ?? []) as never };
}

/** The published price book (the only one customers are ever quoted from). */
export async function publishedBook(orgId: string, db: SupabaseClient = createServiceClient()) {
  const { data: v } = await db.from("sg_price_versions").select("id, number").eq("organisation_id", orgId).eq("status", "published").maybeSingle();
  if (!v) return { versionId: null as string | null, number: 0, book: toBook([]) };
  const rows: Parameters<typeof toBook>[0] = [];
  for (let from = 0; ; from += 1000) {
    const { data } = await db.from("sg_prices").select("key, label, unit, variant, retail_cents, minimum_cents, reviewed, meta").eq("version_id", v.id).range(from, from + 999);
    rows.push(...((data ?? []) as typeof rows));
    if (!data || data.length < 1000) break;
  }
  return { versionId: v.id as string, number: v.number as number, book: toBook(rows) };
}

export interface Machine { slug: string; name: string; slicer: string; printer_profile: string; colours: number; bed_x_mm: number; bed_y_mm: number; bed_z_mm: number; materials: { slug: string; name: string; visible?: boolean; filament_profile?: string }[]; qualities: { slug: string; name: string; layer_mm?: number; process_profile?: string }[]; validated: boolean; visible: boolean }
export async function loadMachines(orgId: string, db: SupabaseClient = createServiceClient()): Promise<Machine[]> {
  const { data } = await db.from("sg_machines").select("slug, name, slicer, printer_profile, colours, bed_x_mm, bed_y_mm, bed_z_mm, materials, qualities, validated, visible").eq("organisation_id", orgId).order("position");
  return (data ?? []) as Machine[];
}

/** Everything the showroom pages need, already filtered to what customers may see. */
export async function showroom(slug: string, allowPreview = false) {
  const so = await signageOrg(slug, allowPreview);
  if (!so) return null;
  const db = createServiceClient();
  const [all, price] = await Promise.all([loadCatalogue(so.org.id, db), publishedBook(so.org.id, db)]);
  return { ...so, cat: visibleCatalogue(all), ...price };
}

/** A slice result this business has already worked out for a 3D model (never trusted from the browser). */
async function sliceFor(db: SupabaseClient, orgId: string, sel: Record<string, unknown>, machines: Machine[]): Promise<SliceInput | null> {
  const id = typeof sel.sliceId === "string" && /^[0-9a-f-]{36}$/i.test(sel.sliceId) ? sel.sliceId : null;
  if (!id) return null;
  const { data } = await db.from("sg_slices").select("machine_slug, material, print_seconds, grams, status").eq("id", id).eq("organisation_id", orgId).maybeSingle();
  if (!data || data.status !== "done" || data.print_seconds == null || data.grams == null) return null;
  const m = machines.find((x) => x.slug === data.machine_slug);
  return { machine: data.machine_slug as string, material: data.material as string, print_seconds: Number(data.print_seconds), grams: Number(data.grams), validated: !!m?.validated };
}

/** What the browser may send for one product. Anything else is dropped. */
export function cleanSelection(raw: unknown): Selection & { sliceId?: string } {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const num = (v: unknown, hi: number) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.min(n, hi) : undefined; };
  const strs = (v: unknown, n: number) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").map((x) => x.slice(0, 120)).slice(0, n) : undefined);
  const choices: Record<string, string> = {};
  if (o.choices && typeof o.choices === "object") for (const [k, v] of Object.entries(o.choices as Record<string, unknown>).slice(0, 8)) if (typeof v === "string") choices[k.slice(0, 60)] = v.slice(0, 120);
  return {
    width_mm: num(o.width_mm, 100_000), height_mm: num(o.height_mm, 100_000), qty: num(o.qty, 100_000),
    choices, options: strs(o.options, 20), components: strs(o.components, 20),
    ...(typeof o.sliceId === "string" ? { sliceId: o.sliceId } : {}),
  };
}

export interface PricedLine { product: SgProduct; selection: Selection & { sliceId?: string }; quote: Quote }

/** Price one product for a customer, from the published price book. */
export async function quoteFor(slug: string, productSlug: string, rawSel: unknown, allowPreview = false): Promise<{ versionId: string | null; line: PricedLine }> {
  const so = await signageOrg(slug, allowPreview);
  if (!so) throw new Error("Online quotes aren't available right now.");
  const db = createServiceClient();
  const [all, price, machines] = await Promise.all([loadCatalogue(so.org.id, db), publishedBook(so.org.id, db), loadMachines(so.org.id, db)]);
  const cat = visibleCatalogue(all);
  const product = cat.products.find((p) => p.slug === productSlug);
  if (!product) throw new Error("That product isn't available.");
  const sel = cleanSelection(rawSel);
  if (product.engine === "print3d") sel.slice = await sliceFor(db, so.org.id, sel as Record<string, unknown>, machines);
  const quote = quoteProduct(productDef(product, cat.options), sel, price.book, { gstPct: so.gstPct, estimatePct: so.s.estimatePct });
  return { versionId: price.versionId, line: { product, selection: sel, quote } };
}

const EMAIL = /^[^\s@<>"',;:()]+@[^\s@<>"',;:()]+\.[^\s@<>"',;:()]{2,}$/;
const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const safeName = (n: string) => n.replace(/[^\w.() -]+/g, "_").replace(/\s+/g, " ").trim().slice(-120) || "artwork";
const MAX_FILE = 200 * 1024 * 1024;

export interface SubmitInput {
  slug: string; site?: string; name: string; email: string; phone?: string; company?: string; notes?: string; neededBy?: string; delivery?: string;
  save?: boolean; website?: string; t?: number;
  lines: { product: string; selection: unknown; files?: { name: string; size: number; type?: string }[] }[];
}

/**
 * Submit (or save) the basket: every line is priced again here from the published price book, then the quote is
 * stored with that price book's version (so it never changes later), and — when submitted — a print job is created in
 * the business's EventureOS with the customer, the priced lines and one-time upload links for the artwork.
 * Signage projects are print jobs, never events or enquiries.
 */
export async function submitSignage(i: SubmitInput) {
  if (i.website) return { ok: true as const, number: "", quoteId: "", token: "", jobId: null, jobToken: null, uploads: [] };
  if (i.t && Date.now() - Number(i.t) < 3000) throw new Error("Please check your details, then send again.");
  const so = await signageOrg(i.slug);
  if (!so) throw new Error("Online quotes aren't available right now — please contact us.");
  const name = str(i.name, 120), email = str(i.email, 200).toLowerCase(), phone = str(i.phone, 40);
  if (name.length < 2) throw new Error("Please add your name.");
  if (!EMAIL.test(email)) throw new Error("Please check your email address.");
  const rawLines = (Array.isArray(i.lines) ? i.lines : []).slice(0, 25);
  if (!rawLines.length) throw new Error("Your quote is empty — add a product first.");
  for (const l of rawLines) for (const f of (Array.isArray(l.files) ? l.files : []).slice(0, 10)) {
    if (!ARTWORK.test(String(f.name ?? "")) && !/\.(stl|3mf)$/i.test(String(f.name ?? ""))) throw new Error(`${f.name}: please send PDF, AI, EPS, SVG, PNG, JPG, TIFF, PSD, ZIP, STL or 3MF files.`);
    if (!(Number(f.size) > 0) || Number(f.size) > MAX_FILE) throw new Error(`${f.name} is over 200 MB — please send a smaller file or a link.`);
  }
  const db = createServiceClient();
  const { org } = so;
  const { count } = await db.from("sg_quotes").select("id", { count: "exact", head: true }).eq("organisation_id", org.id).ilike("contact_email", email.replace(/[%_]/g, "")).gte("created_at", new Date(Date.now() - 60_000).toISOString());
  if ((count ?? 0) > 2) throw new Error("We've just received a quote from you — check your email, or contact us.");

  const [all, price, machines] = await Promise.all([loadCatalogue(org.id, db), publishedBook(org.id, db), loadMachines(org.id, db)]);
  const cat = visibleCatalogue(all);
  const priced: (PricedLine & { files: { name: string; size: number; type?: string }[]; modelPath: string | null })[] = [];
  for (const l of rawLines) {
    const product = cat.products.find((p) => p.slug === String(l.product));
    if (!product) throw new Error("A product in your quote isn't available any more — please remove it.");
    const sel = cleanSelection(l.selection);
    let modelPath: string | null = null;
    if (product.engine === "print3d") {
      sel.slice = await sliceFor(db, org.id, sel as Record<string, unknown>, machines);
      if (sel.sliceId) { const { data } = await db.from("sg_slices").select("file_path").eq("id", sel.sliceId).eq("organisation_id", org.id).maybeSingle(); modelPath = (data?.file_path as string) ?? null; }
    }
    const quote = quoteProduct(productDef(product, cat.options), sel, price.book, { gstPct: so.gstPct, estimatePct: so.s.estimatePct });
    if (quote.errors.length) throw new Error(`${product.name}: ${quote.errors[0]}`);
    priced.push({ product, selection: sel, quote, files: (Array.isArray(l.files) ? l.files : []).slice(0, 10), modelPath });
  }
  const tot = basketTotals(priced.map((p) => p.quote), so.gstPct);
  const { data: q, error } = await db.from("sg_quotes").insert({
    organisation_id: org.id, status: i.save ? "saved" : "submitted", contact_name: name, contact_email: email, contact_phone: phone || null,
    company: str(i.company, 160) || null, notes: str(i.notes, 4000) || null, needed_by: /^\d{4}-\d{2}-\d{2}$/.test(String(i.neededBy ?? "")) ? i.neededBy : null,
    delivery: str(i.delivery, 200) || null, ex_gst_cents: tot.ex_cents, gst_cents: tot.gst_cents, total_cents: tot.total_cents, mode: tot.mode,
    site: str(i.site, 200) || null, submitted_at: i.save ? null : new Date().toISOString(),
  }).select("id, number, token").single();
  if (error) throw new Error(error.message);
  await db.from("sg_quote_lines").insert(priced.map((p, k) => ({
    organisation_id: org.id, quote_id: q.id, product_id: p.product.id, version_id: price.versionId, product_name: p.product.name,
    config: { ...p.selection, slice: p.selection.slice ?? null }, lines: p.quote.lines, ex_gst_cents: p.quote.ex_cents, mode: p.quote.mode,
    files: p.files.map((f) => ({ name: str(f.name, 200), size: Number(f.size) || null, type: str(f.type, 100) || null })), position: k,
  })));
  if (i.save) return { ok: true as const, number: q.number as string, quoteId: q.id as string, token: q.token as string, jobId: null, jobToken: null, uploads: [] };

  // The print job in EventureOS: priced lines as extras (ex GST), anything still to confirm in the details.
  const { data: cust } = await db.from("customers").select("id").eq("organisation_id", org.id).ilike("email", email).limit(1).maybeSingle();
  const summary = priced.map((p) => {
    const s = p.selection;
    const size = s.width_mm && s.height_mm ? ` ${s.width_mm} × ${s.height_mm} mm` : "";
    const chose = [...Object.values(s.choices ?? {}), ...(s.options ?? []), ...(s.components ?? [])].join(", ");
    const pend = p.quote.pending.length ? ` — to confirm: ${p.quote.pending.join("; ")}` : "";
    return `• ${p.product.name}${size} × ${s.qty ?? 1}${chose ? ` (${chose})` : ""} — ${p.quote.mode === "manual" ? "to quote" : `$${(p.quote.ex_cents / 100).toFixed(2)} ex GST${p.quote.mode === "estimate" ? " estimate" : ""}`}${pend}`;
  }).join("\n");
  const extras = priced.flatMap((p) => p.quote.lines.filter((l) => !l.pending && l.cents > 0).map((l) => ({ description: `${p.product.name}: ${l.label}`.slice(0, 200), amount: Math.round(l.cents) / 100 })));
  const { data: job, error: je } = await db.from("print_jobs").insert({
    organisation_id: org.id, customer_id: cust?.id ?? null, contact_name: name, contact_email: email, contact_phone: phone || null, company: str(i.company, 160) || null,
    title: (priced.length === 1 ? priced[0].product.name : `${priced[0].product.name} + ${priced.length - 1} more`).slice(0, 120),
    details: [`Online quote ${q.number} (${tot.mode === "instant" ? "instant price" : tot.mode === "estimate" ? "estimate" : "to be quoted"})`, summary, str(i.notes, 3000), i.delivery ? `Delivery: ${str(i.delivery, 200)}` : ""].filter(Boolean).join("\n\n").slice(0, 8000),
    items: [], setup: false, cut: false, extras, price_ex_gst: tot.ex_cents / 100, gst: tot.gst_cents / 100, total: tot.total_cents / 100,
    needed_by: /^\d{4}-\d{2}-\d{2}$/.test(String(i.neededBy ?? "")) ? i.neededBy : null, source: "online", created_by: null,
  }).select("id, number, upload_token").single();
  if (je) throw new Error(je.message);
  await db.from("sg_quotes").update({ print_job_id: job.id }).eq("id", q.id);
  // 3D models were uploaded before slicing: record them on the job now
  const models = priced.filter((p) => p.modelPath).map((p) => ({ organisation_id: org.id, job_id: job.id, name: `${p.product.name} — 3D model`, path: p.modelPath!, uploaded_by: "customer" }));
  if (models.length) await db.from("print_files").insert(models);
  const uploads: { line: number; name: string; path: string; token: string }[] = [];
  for (const [k, p] of priced.entries()) for (const f of p.files) {
    if (/\.(stl|3mf)$/i.test(f.name) && p.modelPath) continue;
    const path = `${org.id}/${job.id}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${safeName(String(f.name))}`;
    const { data: s, error: e } = await db.storage.from("print-artwork").createSignedUploadUrl(path);
    if (e || !s) throw new Error("Couldn't get the upload ready — please try again.");
    uploads.push({ line: k, name: String(f.name), path, token: s.token });
  }
  return { ok: true as const, number: q.number as string, quoteId: q.id as string, token: q.token as string, jobId: job.id as string, jobNumber: job.number as string, jobToken: job.upload_token as string, uploads };
}

/** The printers a customer can choose from (visible ones, visible materials only). */
export function formMachines(ms: Machine[]) {
  return ms.filter((m) => m.visible).map((m) => ({
    slug: m.slug, name: m.name, colours: m.colours, bed: [m.bed_x_mm, m.bed_y_mm, m.bed_z_mm] as [number, number, number],
    materials: (m.materials ?? []).filter((x) => x.visible !== false).map((x) => ({ slug: x.slug, name: x.name })),
    qualities: (m.qualities ?? []).map((x) => ({ slug: x.slug, name: x.name })), validated: m.validated,
  }));
}
