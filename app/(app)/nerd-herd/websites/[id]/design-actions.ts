"use server";

import { revalidatePath } from "next/cache";
import { canManage, requireOrg } from "@/lib/context";
import { createServiceClient } from "@/lib/integrations/runtime";
import { actorName, logActivity } from "@/lib/activity";
import { callConnector, isJoomlaKey, storeStatus, type JoomlaStatus } from "@/lib/nerdherd/connector";
import { IMAGE_MIME, MAX_ASSET, MAX_TEXT_FILE, MAX_TOTAL, cleanPath, extOf, isTextPath, joomlaDesignProblems } from "@/lib/nerdherd/design-zip";
import { designToken } from "@/lib/nerdherd/design-token";

/**
 * Site designs and page content sent to a client's website from outside the screens (the Claude connector): a design is
 * kept as files with the website, checked, then installed on the site through its Web Culture Connector. Also publishing
 * pages and search set-up written for one site. Owners, admins and managers only; every change is logged.
 */
type R<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
const UUID = /^[0-9a-f-]{36}$/i;
const err = (e: unknown) => (e instanceof Error ? e.message : String(e));
const done = (id: string) => { revalidatePath(`/nerd-herd/websites/${id}`); revalidatePath("/nerd-herd/websites"); };

async function ctx(websiteId: string, needConnection = true) {
  const c = await requireOrg();
  if (!canManage(c.role)) throw new Error("Only owners, admins and managers can change client websites.");
  if (!UUID.test(websiteId)) throw new Error("That is not a website id.");
  const { data: site } = await c.supabase.from("websites").select("id, domain, customer_id, platform").eq("id", websiteId).eq("organisation_id", c.org.id).maybeSingle();
  if (!site) throw new Error("That website wasn't found in this business.");
  const db = createServiceClient();
  const [{ data: conn }, { data: k }] = await Promise.all([
    db.from("website_connectors").select("site_url").eq("website_id", websiteId).eq("organisation_id", c.org.id).maybeSingle(),
    db.from("website_connector_keys").select("key").eq("website_id", websiteId).maybeSingle(),
  ]);
  const key = (k?.key as string | undefined) ?? null;
  if (needConnection && (!conn || !key)) throw new Error(`${site.domain} isn't connected to the Web Culture Connector yet.`);
  return { ...c, db, site: site as { id: string; domain: string; customer_id: string | null; platform: string | null }, url: (conn?.site_url as string | undefined) ?? "", key: key ?? "", joomla: !!key && isJoomlaKey(key) };
}
const needJoomla = (c: { joomla: boolean; site: { domain: string } }) => { if (!c.joomla) throw new Error(`${c.site.domain} is a WordPress site. This works on Joomla sites; for WordPress use an AI maintenance job.`); };
const run = (c: Awaited<ReturnType<typeof ctx>>, r: { action: string; ok: boolean; summary: string; detail?: unknown; isPublic?: boolean }) =>
  c.db.from("website_maintenance_runs").insert({ organisation_id: c.org.id, website_id: c.site.id, action: r.action, ok: r.ok, summary: r.summary.slice(0, 2000), detail: r.detail ?? null, actor: c.user.id, public: r.isPublic ?? true }).then(() => null, () => null);

type DesignRow = { id: string; website_id: string; name: string; title: string; version: number; installed_version: number | null; installed_at: string | null; files: Record<string, string>; updated_at: string };
async function design(c: Awaited<ReturnType<typeof ctx>>, designId: string) {
  if (!UUID.test(designId)) throw new Error("That is not a design id.");
  const { data } = await c.db.from("website_designs").select("id, website_id, name, title, version, installed_version, installed_at, files, updated_at").eq("id", designId).eq("website_id", c.site.id).eq("organisation_id", c.org.id).maybeSingle();
  if (!data) throw new Error("That design wasn't found for this website.");
  return data as DesignRow;
}
const assetsOf = async (c: Awaited<ReturnType<typeof ctx>>, id: string) =>
  (((await c.db.from("website_design_assets").select("path, mime, bytes").eq("design_id", id).order("path").limit(500)).data ?? []) as { path: string; mime: string; bytes: number }[]);

export type DesignSummary = { id: string; name: string; title: string; version: number; installed_version: number | null; installed_at: string | null; updated_at: string; files: { path: string; bytes: number }[]; images: { path: string; mime: string; bytes: number }[]; problems: string[] };
async function summarise(c: Awaited<ReturnType<typeof ctx>>, d: DesignRow): Promise<DesignSummary> {
  const images = await assetsOf(c, d.id);
  const files = Object.entries(d.files ?? {}).map(([path, text]) => ({ path, bytes: Buffer.byteLength(text, "utf8") })).sort((a, b) => a.path.localeCompare(b.path));
  return { id: d.id, name: d.name, title: d.title, version: d.version, installed_version: d.installed_version, installed_at: d.installed_at, updated_at: d.updated_at, files, images,
    problems: joomlaDesignProblems(d.name, [...files.map((f) => f.path), ...images.map((i) => i.path)], d.files?.["templateDetails.xml"]) };
}

/** Designs kept for a website. */
export async function designList(websiteId: string): Promise<R<DesignSummary[]>> {
  try {
    const c = await ctx(websiteId, false);
    const { data } = await c.db.from("website_designs").select("id, website_id, name, title, version, installed_version, installed_at, files, updated_at").eq("website_id", c.site.id).eq("organisation_id", c.org.id).order("updated_at", { ascending: false }).limit(50);
    return { ok: true, data: await Promise.all(((data ?? []) as DesignRow[]).map((d) => summarise(c, d))) };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** One design: what it holds, and (with paths) the text of those files. */
export async function designGet(websiteId: string, designId: string, paths: string[] = []): Promise<R<DesignSummary & { contents: Record<string, string> }>> {
  try {
    const c = await ctx(websiteId, false);
    const d = await design(c, designId);
    const contents: Record<string, string> = {};
    for (const p of paths.slice(0, 20)) { const k = cleanPath(p); if (d.files[k] === undefined) throw new Error(`${k} is not a text file in this design.`); contents[k] = d.files[k]; }
    return { ok: true, data: { ...(await summarise(c, d)), contents } };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Create a design, or add, replace and remove text files in one. Each save moves the design to a new version. */
export async function designSave(i: { websiteId: string; designId?: string | null; name?: string; title?: string; files?: Record<string, string>; remove?: string[] }): Promise<R<DesignSummary>> {
  try {
    const c = await ctx(i.websiteId, false);
    const put: Record<string, string> = {};
    for (const [p, text] of Object.entries(i.files ?? {})) {
      const k = cleanPath(p);
      if (!isTextPath(k)) throw new Error(`${k}: only text files go here (${["php", "xml", "css", "js", "svg", "html", "json", "txt"].join(", ")}). Add pictures and fonts with the image tool.`);
      if (typeof text !== "string" || Buffer.byteLength(text, "utf8") > MAX_TEXT_FILE) throw new Error(`${k} is too large (limit ${Math.round(MAX_TEXT_FILE / 1000)} KB a file).`);
      put[k] = text;
    }
    let d: DesignRow;
    if (i.designId) d = await design(c, i.designId);
    else {
      const name = (i.name ?? "").trim().toLowerCase();
      if (!/^[a-z][a-z0-9_]{1,39}$/.test(name)) throw new Error("Give the design a short name: lowercase letters, numbers and underscores, starting with a letter (e.g. acme_plumbing).");
      const { data: existing } = await c.db.from("website_designs").select("id").eq("website_id", c.site.id).eq("name", name).maybeSingle();
      if (existing) throw new Error(`This website already has a design called ${name}. Pass its design_id to change it.`);
      const { data, error } = await c.db.from("website_designs").insert({ organisation_id: c.org.id, website_id: c.site.id, name, title: (i.title ?? name).trim().slice(0, 120) || name, version: 0, files: {}, created_by: c.user.id }).select("id, website_id, name, title, version, installed_version, installed_at, files, updated_at").single();
      if (error) throw new Error(error.message);
      d = data as DesignRow;
      await logActivity(c.supabase, { orgId: c.org.id, actorId: c.user.id, action: "website.design_created", entityType: "website", entityId: c.site.id, customerId: c.site.customer_id, summary: `${actorName(c.profile)} started the ${d.title} design for ${c.site.domain}` });
    }
    const files = { ...(d.files ?? {}), ...put };
    for (const p of i.remove ?? []) delete files[cleanPath(p)];
    if (Object.keys(files).length > 300) throw new Error("A design can hold up to 300 text files.");
    const { data: saved, error } = await c.db.from("website_designs").update({ files, version: d.version + 1, title: i.title?.trim().slice(0, 120) || d.title, updated_at: new Date().toISOString() }).eq("id", d.id)
      .select("id, website_id, name, title, version, installed_version, installed_at, files, updated_at").single();
    if (error) throw new Error(error.message);
    if (i.remove?.length) await c.db.from("website_design_assets").delete().eq("design_id", d.id).in("path", i.remove.map(cleanPath));
    done(c.site.id);
    return { ok: true, data: await summarise(c, saved as DesignRow) };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Add a picture or font to a design: fetched from a public https address, or passed as base64 for small files. */
export async function designAddImage(i: { websiteId: string; designId: string; path: string; url?: string; base64?: string; mime?: string }): Promise<R<DesignSummary>> {
  try {
    const c = await ctx(i.websiteId, false);
    const d = await design(c, i.designId);
    const path = cleanPath(i.path);
    let buf: Buffer, mime: string;
    if (i.url) {
      const u = new URL(i.url);
      if (u.protocol !== "https:" || /^(localhost|127\.|10\.|192\.168\.|169\.254\.|\[)/i.test(u.hostname) || !u.hostname.includes(".")) throw new Error("Give a public https address for the picture.");
      const res = await fetch(u, { redirect: "follow", signal: AbortSignal.timeout(25_000) });
      if (!res.ok) throw new Error(`Couldn't fetch the picture (HTTP ${res.status}).`);
      mime = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
      buf = Buffer.from(await res.arrayBuffer());
    } else if (i.base64) {
      buf = Buffer.from(i.base64.replace(/^data:[^,]*,/, ""), "base64");
      mime = (i.mime ?? "").toLowerCase();
    } else throw new Error("Give the picture's address (url) or its base64 data.");
    if (!IMAGE_MIME[mime]) throw new Error(`That isn't a picture or font this accepts (${mime || "unknown type"}). Accepted: JPEG, PNG, WebP, GIF, SVG, ICO, WOFF and WOFF2.`);
    const want = IMAGE_MIME[mime], got = extOf(path) === "jpeg" ? "jpg" : extOf(path);
    if (got !== want) throw new Error(`${path} should end in .${want} to match the file (${mime}).`);
    if (!buf.length || buf.length > MAX_ASSET) throw new Error(`The file is ${buf.length ? "too large" : "empty"} (limit ${MAX_ASSET / 1_000_000} MB each). Resize it first.`);
    const total = (await assetsOf(c, d.id)).filter((a) => a.path !== path).reduce((n, a) => n + a.bytes, 0) + buf.length;
    if (total > MAX_TOTAL) throw new Error("The design's pictures add up to more than 30 MB. Use smaller files.");
    const { error } = await c.db.from("website_design_assets").upsert({ design_id: d.id, organisation_id: c.org.id, path, mime, bytes: buf.length, data: buf.toString("base64") }, { onConflict: "design_id,path" });
    if (error) throw new Error(error.message);
    const { data: saved } = await c.db.from("website_designs").update({ version: d.version + 1, updated_at: new Date().toISOString() }).eq("id", d.id).select("id, website_id, name, title, version, installed_version, installed_at, files, updated_at").single();
    return { ok: true, data: await summarise(c, saved as DesignRow) };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Install a design on the site and make it the site's look. If the home page stops loading, the site goes back to its previous design. */
export async function designInstall(websiteId: string, designId: string): Promise<R<string>> {
  try {
    const c = await ctx(websiteId);
    needJoomla(c);
    const d = await design(c, designId);
    const s = await summarise(c, d);
    if (s.problems.length) throw new Error(`The design isn't ready to install: ${s.problems.join(" ")}`);
    const url = `https://www.eventureos.com.au/api/public/design/${designToken(d.id, d.version, c.key)}.zip`;
    const r = await callConnector<{ template: string; previous: string | null; health: { ok: boolean; message: string } }>(c.url, c.key, "POST", "/design/install", { url }, 290_000);
    const summary = `Design installed: ${d.title} (version ${d.version})${r.previous && r.previous !== r.template ? `, replacing ${r.previous}` : ""}. ${r.health.message}`;
    await c.db.from("website_designs").update({ installed_version: d.version, installed_at: new Date().toISOString() }).eq("id", d.id);
    await run(c, { action: "other", ok: r.health.ok, summary });
    await c.db.from("website_connectors").update({ last_run_at: new Date().toISOString(), last_run_summary: summary.slice(0, 500), last_run_ok: r.health.ok }).eq("website_id", c.site.id);
    await logActivity(c.supabase, { orgId: c.org.id, actorId: c.user.id, action: "website.joomla_design", entityType: "website", entityId: c.site.id, customerId: c.site.customer_id, summary: `${actorName(c.profile)} installed the ${d.title} design (version ${d.version}) on ${c.site.domain}` });
    done(c.site.id);
    return { ok: true, data: summary };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** What the site runs now, straight from the site (also refreshes what EventureOS shows). */
export async function siteLiveStatus(websiteId: string): Promise<R<{ joomla: string; joomla_update: string | null; php: string; connector: string; upgrade: JoomlaStatus["upgrade"]; template: string | null; plugins_held: number }>> {
  try {
    const c = await ctx(websiteId);
    needJoomla(c);
    const s = await callConnector<JoomlaStatus>(c.url, c.key, "GET", "/status", undefined, 60_000);
    await storeStatus(c.db, c.site.id, s as never);
    return { ok: true, data: { joomla: s.environment.joomla, joomla_update: s.environment.joomla_update, php: s.environment.php, connector: s.connector, upgrade: s.upgrade, template: s.environment.templates.site?.template ?? null, plugins_held: s.environment.plugins_held } };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** The site's pages and menu as they are now; with article ids, the full text of those pages. */
export async function joomlaExport(websiteId: string, articleIds: number[] = []): Promise<R<{ articles: unknown[]; menu: unknown[]; modules: number }>> {
  try {
    const c = await ctx(websiteId);
    needJoomla(c);
    const x = await callConnector<{ articles: Record<string, unknown>[]; menu: Record<string, unknown>[]; modules: unknown[] }>(c.url, c.key, "GET", "/content/export", undefined, 120_000);
    const want = new Set(articleIds.map(Number));
    const articles = x.articles.map((a) => want.has(Number(a.id))
      ? { id: a.id, alias: a.alias, title: a.title, state: a.state, metadesc: a.metadesc, html: `${a.introtext ?? ""}${a.fulltext ?? ""}`.slice(0, 60_000) }
      : { id: a.id, alias: a.alias, title: a.title, state: a.state, chars: `${a.introtext ?? ""}${a.fulltext ?? ""}`.length });
    const menu = x.menu.map((m) => ({ id: m.id, title: m.title, path: m.path, menutype: m.menutype, published: m.published, home: m.home, link: m.link }));
    return { ok: true, data: { articles, menu, modules: x.modules.length } };
  } catch (e) { return { ok: false, error: err(e) }; }
}

export type CustomPage = { alias: string; title: string; html: string; parent?: string; metadesc?: string; page_title?: string; menu_title?: string; hide?: boolean };
/** Publish pages on the site: a page whose alias already exists is updated in place and keeps its address. */
export async function joomlaPublishCustom(websiteId: string, pages: CustomPage[]): Promise<R<string>> {
  try {
    const c = await ctx(websiteId);
    needJoomla(c);
    if (!Array.isArray(pages) || !pages.length || pages.length > 40) throw new Error("Send between 1 and 40 pages.");
    const clean = pages.map((p) => {
      const alias = String(p.alias ?? "").trim().toLowerCase();
      if (!/^[a-z0-9][a-z0-9-]{1,120}$/.test(alias)) throw new Error(`"${alias}" is not a usable page alias (lowercase letters, numbers and dashes).`);
      const title = String(p.title ?? "").trim();
      if (!title || typeof p.html !== "string" || !p.html.trim()) throw new Error(`${alias}: give a title and the page's HTML.`);
      if (p.html.length > 200_000) throw new Error(`${alias}: the page is too long.`);
      return { alias, title: title.slice(0, 200), html: p.html, parent: String(p.parent ?? "").trim(), metadesc: String(p.metadesc ?? "").slice(0, 320), page_title: p.page_title ? String(p.page_title).slice(0, 200) : undefined, menu_title: p.menu_title ? String(p.menu_title).slice(0, 120) : undefined, hide: !!p.hide };
    });
    const r = await callConnector<{ ok: boolean; pages: { alias: string; ok: boolean; url?: string; error?: string }[]; health: { ok: boolean; message: string } }>(c.url, c.key, "POST", "/content/pages", { pages: clean }, 290_000);
    const bad = r.pages.filter((p) => !p.ok);
    const summary = `${r.pages.length - bad.length} of ${r.pages.length} pages published.${bad.length ? ` Failed: ${bad.map((p) => `${p.alias} (${p.error})`).join("; ")}` : ""}${r.health.ok ? "" : " The home page isn't loading afterwards."}`;
    await run(c, { action: "content", ok: r.ok && r.health.ok, summary, detail: { pages: r.pages } });
    await logActivity(c.supabase, { orgId: c.org.id, actorId: c.user.id, action: "website.joomla_pages", entityType: "website", entityId: c.site.id, customerId: c.site.customer_id, summary: `${actorName(c.profile)} published pages on ${c.site.domain}: ${summary}` });
    done(c.site.id);
    const urls = r.pages.filter((p) => p.ok && p.url).map((p) => `${p.alias}: ${p.url}`).join("\n");
    return r.ok && r.health.ok ? { ok: true, data: `${summary}\n${urls}` } : { ok: false, error: summary };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Search set-up for one site: redirects from old addresses, and the sitemap.xml, robots.txt and llms.txt files. */
export async function joomlaSeoCustom(websiteId: string, pack: { redirects?: { from: string; to: string }[]; files?: Record<string, string> }): Promise<R<string>> {
  try {
    const c = await ctx(websiteId);
    needJoomla(c);
    const redirects = (pack.redirects ?? []).slice(0, 200).map((r) => ({ from: String(r.from ?? ""), to: String(r.to ?? "") }));
    const files: Record<string, string> = {};
    for (const [n, text] of Object.entries(pack.files ?? {})) { if (!["sitemap.xml", "robots.txt", "llms.txt"].includes(n)) throw new Error(`${n}: only sitemap.xml, robots.txt and llms.txt can be written.`); files[n] = String(text); }
    if (!redirects.length && !Object.keys(files).length) throw new Error("Send redirects, files or both.");
    const r = await callConnector<{ ok: boolean; redirects: string[]; files: string[]; health: { ok: boolean; message: string } }>(c.url, c.key, "POST", "/seo/apply", { redirects, files }, 120_000);
    const summary = `Search set-up applied: ${r.redirects.length} redirects, files written: ${r.files.join(", ") || "none"}.${r.health.ok ? "" : " The home page isn't loading afterwards."}`;
    await run(c, { action: "seo", ok: r.ok && r.health.ok, summary, detail: { applied: { redirects: r.redirects, files: r.files } }, isPublic: false });
    await logActivity(c.supabase, { orgId: c.org.id, actorId: c.user.id, action: "website.joomla_seo", entityType: "website", entityId: c.site.id, customerId: c.site.customer_id, summary: `${actorName(c.profile)} applied search set-up on ${c.site.domain}: ${summary}` });
    done(c.site.id);
    return r.ok && r.health.ok ? { ok: true, data: summary } : { ok: false, error: summary };
  } catch (e) { return { ok: false, error: err(e) }; }
}
