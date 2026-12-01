"use server";

import { revalidatePath } from "next/cache";
import { canManage, requireOrg } from "@/lib/context";
import { actorName, logActivity } from "@/lib/activity";
import { readSignage } from "@/lib/signage/catalogue";
import { SIGNAGE_ICONS } from "@/lib/signage/icons";
import catalogueSeed from "@/lib/signage/data/catalogue.json";

/** Signage catalogue (office): switch categories, subcategories, products and options on/off, edit, reorder, add. */
type R<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
const UUID = /^[0-9a-f-]{36}$/i;
const err = (e: unknown) => { const m = e instanceof Error ? e.message : String(e); return /sg_|does not exist/i.test(m) ? "Signage needs its database update first (0135_signage_catalogue.sql)." : m; };
async function manager() {
  const ctx = await requireOrg();
  if (!canManage(ctx.role)) throw new Error("Only owners, admins and managers can change the catalogue.");
  return ctx;
}
const done = () => { revalidatePath("/printing/catalogue"); };

/** Set up (or top up) the 18-category catalogue and the first price book. Never changes anything already there. */
export async function setupCatalogue(): Promise<R<{ products: number }>> {
  try {
    const { supabase, org, user, profile } = await manager();
    const { data, error } = await supabase.rpc("sg_seed_catalogue", { p_org: org.id, p_cat: catalogueSeed });
    if (error) throw new Error(error.message);
    const { error: e2 } = await supabase.rpc("sg_seed_prices", { p_org: org.id });
    if (e2) throw new Error(e2.message);
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "signage.catalogue_setup", entityType: "sg_catalogue", summary: `${actorName(profile)} set up the signage catalogue (${data} products)` });
    done();
    return { ok: true, data: { products: Number(data) } };
  } catch (e) { return { ok: false, error: err(e) }; }
}

const TABLE = { category: "sg_categories", sub: "sg_subcategories", product: "sg_products", option: "sg_options" } as const;
type Kind = keyof typeof TABLE;
const FIELDS: Record<Kind, string[]> = {
  category: ["visible", "name", "blurb", "description", "icon", "photo_url", "seo_title", "seo_description"],
  sub: ["visible", "name", "blurb", "icon", "photo_url"],
  product: ["visible", "name", "blurb", "description", "icon", "photo_url", "seo_title", "seo_description", "quote_mode", "turnaround", "keywords"],
  option: ["visible", "name", "blurb", "icon", "photo_url", "is_default"],
};
const LIMIT: Record<string, number> = { name: 120, blurb: 300, description: 3000, seo_title: 90, seo_description: 300, turnaround: 80, keywords: 400, photo_url: 600, icon: 30 };

/** Change one thing (switch on/off, rename, describe, icon, photo, SEO, quote mode). Logged with before → after. */
export async function saveNode(kind: Kind, id: string, patch: Record<string, unknown>): Promise<R> {
  try {
    const { supabase, org, user, profile } = await manager();
    if (!TABLE[kind] || !UUID.test(id)) throw new Error("Refresh and try again.");
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(patch)) {
      if (!FIELDS[kind].includes(k)) continue;
      if (k === "visible" || k === "is_default") { clean[k] = v === true; continue; }
      if (k === "quote_mode") { if (!["instant", "estimate", "manual"].includes(String(v))) throw new Error("Choose instant, estimate or manual."); clean[k] = v; continue; }
      if (k === "icon") { if (!SIGNAGE_ICONS[String(v)]) throw new Error("Choose an icon from the list."); clean[k] = v; continue; }
      const s = typeof v === "string" ? v.trim().slice(0, LIMIT[k] ?? 300) : "";
      if (k === "name" && s.length < 2) throw new Error("Give it a name.");
      if (k === "photo_url" && s && !/^https:\/\//.test(s)) throw new Error("Upload the photo again.");
      clean[k] = s || (k === "name" ? undefined : null);
    }
    if (!Object.keys(clean).length) return { ok: true, data: undefined };
    if (kind !== "option") clean.updated_at = new Date().toISOString();
    const { data: old } = await supabase.from(TABLE[kind]).select("name").eq("id", id).eq("organisation_id", org.id).maybeSingle();
    if (!old) throw new Error("That wasn't found — refresh and try again.");
    const { error } = await supabase.from(TABLE[kind]).update(clean).eq("id", id).eq("organisation_id", org.id);
    if (error) throw new Error(error.message);
    const what = Object.keys(clean).filter((k) => k !== "updated_at");
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "signage.catalogue_changed", entityType: TABLE[kind], entityId: id,
      summary: `${actorName(profile)} ${"visible" in clean && what.length === 1 ? (clean.visible ? "showed" : "hid") : "changed"} ${old.name}${what.length === 1 && "visible" in clean ? "" : ` (${what.join(", ")})`}` });
    done();
    return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Move up or down among its siblings. */
export async function moveNode(kind: Kind, id: string, dir: -1 | 1): Promise<R> {
  try {
    const { supabase, org } = await manager();
    if (!TABLE[kind] || !UUID.test(id)) throw new Error("Refresh and try again.");
    const parent = kind === "sub" ? "category_id" : kind === "product" ? "subcategory_id" : kind === "option" ? "product_id" : null;
    const { data: me } = await supabase.from(TABLE[kind]).select(`id, position${parent ? `, ${parent}` : ""}${kind === "product" ? ", category_id" : ""}`).eq("id", id).eq("organisation_id", org.id).maybeSingle();
    if (!me) throw new Error("That wasn't found.");
    const row = me as unknown as Record<string, unknown>;
    let q = supabase.from(TABLE[kind]).select("id, position").eq("organisation_id", org.id).order("position").order("name");
    if (parent) q = row[parent] == null ? q.is(parent, null) : q.eq(parent, row[parent] as string);
    if (kind === "product") q = q.eq("category_id", row.category_id as string);
    const { data: sibs } = await q;
    const list = (sibs ?? []) as { id: string; position: number }[];
    const k = list.findIndex((x) => x.id === id), j = k + dir;
    if (k < 0 || j < 0 || j >= list.length) return { ok: true, data: undefined };
    [list[k], list[j]] = [list[j], list[k]];
    for (const [i, x] of list.entries()) if (x.position !== i * 10) await supabase.from(TABLE[kind]).update({ position: i * 10 }).eq("id", x.id).eq("organisation_id", org.id);
    done();
    return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}

const slugify = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70) || "item";

/** Add a subcategory, or a product (quoted by hand until it's given a pricing engine). */
export async function addNode(kind: "sub" | "product", categoryId: string, name: string, subcategoryId?: string | null): Promise<R> {
  try {
    const { supabase, org, user, profile } = await manager();
    if (!UUID.test(categoryId) || (subcategoryId && !UUID.test(subcategoryId))) throw new Error("Refresh and try again.");
    const n = String(name ?? "").trim().slice(0, 120);
    if (n.length < 2) throw new Error("Give it a name.");
    const { data: cat } = await supabase.from("sg_categories").select("icon").eq("id", categoryId).eq("organisation_id", org.id).maybeSingle();
    if (!cat) throw new Error("That category wasn't found.");
    let slug = slugify(n);
    if (kind === "sub") {
      const { error } = await supabase.from("sg_subcategories").insert({ organisation_id: org.id, category_id: categoryId, slug, name: n, icon: cat.icon, position: 9990 });
      if (error) throw new Error(/duplicate/.test(error.message) ? "There's already one with that name." : error.message);
    } else {
      const { data: clash } = await supabase.from("sg_products").select("id").eq("organisation_id", org.id).eq("slug", slug).maybeSingle();
      if (clash) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
      const { error } = await supabase.from("sg_products").insert({ organisation_id: org.id, category_id: categoryId, subcategory_id: subcategoryId || null, slug, name: n, icon: cat.icon,
        engine: "manual", quote_mode: "manual", seo_title: `${n} Canberra`, position: 9990 });
      if (error) throw new Error(error.message);
    }
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "signage.catalogue_added", entityType: kind === "sub" ? "sg_subcategories" : "sg_products", summary: `${actorName(profile)} added ${kind === "sub" ? "subcategory" : "product"} ${n}` });
    done();
    return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** The showroom's settings: on/off, hero words, the local section, estimate range, sites allowed to use the quote API. */
export async function saveShowroom(input: { enabled?: boolean; heroTitle?: string; heroAccent?: string; intro?: string; estimatePct?: number | string; localTitle?: string; localText?: string; origins?: string }): Promise<R> {
  try {
    const { supabase, org, user, profile } = await manager();
    const { data: row } = await supabase.from("organisations").select("settings, app_access").eq("id", org.id).single();
    const settings = (row?.settings ?? {}) as Record<string, unknown>;
    const cur = readSignage(settings);
    const next = { ...cur };
    if (input.enabled !== undefined) next.enabled = input.enabled === true;
    for (const k of ["heroTitle", "heroAccent", "intro", "localTitle", "localText"] as const) if (input[k] !== undefined) next[k] = String(input[k]).trim() || null;
    if (input.estimatePct !== undefined) { const p = Number(input.estimatePct); if (!(p >= 0 && p <= 50)) throw new Error("The estimate range is 0 to 50%."); next.estimatePct = p; }
    if (input.origins !== undefined) {
      const list = String(input.origins).split(/[\s,]+/).map((x) => x.trim().replace(/\/+$/, "")).filter(Boolean);
      for (const o of list) if (!/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(o)) throw new Error(`${o} isn't a website address — use the form https://example.com.au`);
      next.origins = list.slice(0, 10);
    }
    if (next.enabled && Array.isArray(row?.app_access) && !row.app_access.includes("printing")) throw new Error("Switch on the Printing app for this business first.");
    const { error } = await supabase.from("organisations").update({ settings: { ...settings, signage: next } }).eq("id", org.id);
    if (error) throw new Error(error.message);
    if (input.enabled !== undefined && input.enabled !== cur.enabled) await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "signage.showroom", entityType: "organisation", entityId: org.id, summary: `${actorName(profile)} turned the signage showroom ${next.enabled ? "on" : "off"}` });
    done(); revalidatePath(`/signage/${org.slug}`, "layout");
    return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}
