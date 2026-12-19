"use server";

import { revalidatePath } from "next/cache";
import { canManage, requireOrg } from "@/lib/context";
import { createServiceClient } from "@/lib/integrations/runtime";
import { actorName, logActivity } from "@/lib/activity";
import { callConnector, isJoomlaKey, storeStatus, syncLog, type JoomlaStatus } from "@/lib/nerdherd/connector";
import { joomlaPath } from "@/lib/nerdherd/joomla-path";
import { joomlaDesignFor } from "@/lib/nerdherd/joomla-designs";

/**
 * Joomla command ops for a website (Nerd Herd → Websites → a Joomla site): check it, back it up, install extension
 * updates and move Joomla up a version, one step at a time (3.10 → 4.4 → 5.4 → 6). Owners, admins and managers only.
 * Each call does a short piece of work so nothing runs past the time limit; the screen calls again until it's done.
 */
type R<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
const UUID = /^[0-9a-f-]{36}$/i;
const err = (e: unknown) => (e instanceof Error ? e.message : String(e));

async function open(websiteId: string) {
  const c = await requireOrg();
  if (!canManage(c.role)) throw new Error("Only owners, admins and managers can run maintenance.");
  if (!UUID.test(websiteId)) throw new Error("Refresh and try again.");
  const { data: site } = await c.supabase.from("websites").select("id, domain, customer_id").eq("id", websiteId).eq("organisation_id", c.org.id).maybeSingle();
  if (!site) throw new Error("That website no longer exists.");
  const db = createServiceClient();
  const [{ data: conn }, { data: k }] = await Promise.all([
    db.from("website_connectors").select("site_url").eq("website_id", websiteId).eq("organisation_id", c.org.id).maybeSingle(),
    db.from("website_connector_keys").select("key").eq("website_id", websiteId).maybeSingle(),
  ]);
  if (!conn || !k?.key) throw new Error("This site isn't connected yet.");
  if (!isJoomlaKey(k.key as string)) throw new Error("This site is connected as WordPress, not Joomla.");
  return { ...c, db, site: site as { id: string; domain: string; customer_id: string | null }, url: conn.site_url as string, key: k.key as string };
}

const done = (id: string) => { revalidatePath(`/nerd-herd/websites/${id}`); revalidatePath("/nerd-herd/websites"); revalidatePath("/nerd-herd/maintenance"); };

async function record(db: ReturnType<typeof createServiceClient>, r: { orgId: string; websiteId: string; action: string; ok: boolean; summary: string; detail?: unknown; actor: string; isPublic?: boolean }) {
  await db.from("website_maintenance_runs").insert({ organisation_id: r.orgId, website_id: r.websiteId, action: r.action, ok: r.ok, summary: r.summary.slice(0, 2000), detail: r.detail ?? null, actor: r.actor, public: r.isPublic ?? true });
}

async function refresh(c: Awaited<ReturnType<typeof open>>, check = false) {
  const s = await callConnector<JoomlaStatus>(c.url, c.key, check ? "POST" : "GET", check ? "/check" : "/status", undefined, 120_000);
  await storeStatus(c.db, c.site.id, s as never);
  return s;
}

/** Ask the site what it's running and what updates are waiting. */
export async function joomlaCheck(websiteId: string): Promise<R<string>> {
  try {
    const c = await open(websiteId);
    const s = await refresh(c, true);
    const steps = joomlaPath(s.environment.joomla, s.environment.php);
    done(c.site.id);
    return { ok: true, data: `Joomla ${s.environment.joomla}, PHP ${s.environment.php}. ${steps.length ? `${steps.length} step${steps.length === 1 ? "" : "s"} to Joomla ${steps[steps.length - 1].target}.` : "On the newest Joomla."}` };
  } catch (e) { return { ok: false, error: err(e) }; }
}

type BackupState = { id: string; done: boolean; phase: string; bytes: number; progress: { tables: number; table: number; files: number; file: number }; warnings: string[] };
/** Make a backup on the site: call with no id to start, then with the id until done. */
export async function joomlaBackup(websiteId: string, id: string | null, label = ""): Promise<R<{ id: string; done: boolean; text: string; warnings: string[] }>> {
  try {
    const c = await open(websiteId);
    const b = id
      ? await callConnector<BackupState>(c.url, c.key, "POST", "/backup/step", { id }, 90_000)
      : await callConnector<BackupState>(c.url, c.key, "POST", "/backup/start", { label: label.slice(0, 120), scope: "full" }, 90_000);
    const mb = Math.round(b.bytes / 1048576);
    const text = b.done ? `Backup made on the site (${mb} MB).`
      : b.phase === "db" ? `Backing up the database: table ${b.progress.table + 1} of ${b.progress.tables}`
      : b.phase === "zip" ? `Backing up files: ${b.progress.file.toLocaleString("en-AU")} of ${b.progress.files.toLocaleString("en-AU")}` : "Listing files…";
    if (b.done) {
      await record(c.db, { orgId: c.org.id, websiteId: c.site.id, action: "backup", ok: !b.warnings.length, summary: `Backup made${label ? ` (${label})` : ""}: ${mb} MB${b.warnings.length ? ` — ${b.warnings.join(" ")}` : ""}`, actor: c.user.id });
      done(c.site.id);
    }
    return { ok: true, data: { id: b.id, done: b.done, text, warnings: b.warnings } };
  } catch (e) { return { ok: false, error: err(e) }; }
}

type UpState = { from: string; target: string; phase: string; index: number; total: number; warnings: string[] } | null;
export type UpgradeProgress = { phase: "blocked" | "prepared" | "downloaded" | "extracting" | "extracted" | "done" | "cancelled"; text: string; blockers?: string[]; pluginsOff?: string[]; warnings?: string[]; healthOk?: boolean };

/**
 * One piece of a Joomla version change. The screen calls these in order:
 * check → prepare → download → extract (again and again until "extracted") → finalise.
 */
export async function joomlaUpgrade(websiteId: string, op: "check" | "prepare" | "download" | "extract" | "finalise" | "cancel", target: string): Promise<R<UpgradeProgress>> {
  try {
    const c = await open(websiteId);
    if (!/^\d+\.\d+\.\d+$/.test(target)) throw new Error("Refresh and try again.");
    if (op === "check" || op === "prepare") {
      const r = await callConnector<{ ok: boolean; from: string; blockers: string[]; plugins_disabled?: string[] }>(c.url, c.key, "POST", "/upgrade/prepare", { target, check_only: op === "check", disable_plugins: true }, 60_000);
      if (!r.ok) return { ok: true, data: { phase: "blocked", text: `Joomla ${target} can't go on yet.`, blockers: r.blockers } };
      if (op === "check") return { ok: true, data: { phase: "prepared", text: `The server can run Joomla ${target}.`, blockers: [] } };
      await logActivity(c.supabase, { orgId: c.org.id, actorId: c.user.id, action: "website.joomla_upgrade_started", entityType: "website", entityId: c.site.id, customerId: c.site.customer_id, summary: `${actorName(c.profile)} started moving ${c.site.domain} from Joomla ${r.from} to ${target}` });
      return { ok: true, data: { phase: "prepared", text: `Ready. ${r.plugins_disabled?.length ? `${r.plugins_disabled.length} third-party plugin${r.plugins_disabled.length === 1 ? "" : "s"} switched off for the jump.` : ""}`.trim(), pluginsOff: r.plugins_disabled ?? [] } };
    }
    if (op === "download") {
      const r = await callConnector<{ bytes: number; files: number }>(c.url, c.key, "POST", "/upgrade/download", undefined, 290_000);
      return { ok: true, data: { phase: "downloaded", text: `Joomla ${target} downloaded to the site (${Math.round(r.bytes / 1048576)} MB, ${r.files.toLocaleString("en-AU")} files).` } };
    }
    if (op === "extract") {
      const r = await callConnector<{ done: boolean; state: NonNullable<UpState> }>(c.url, c.key, "POST", "/upgrade/extract", { budget: 20 }, 90_000);
      return { ok: true, data: { phase: r.done ? "extracted" : "extracting", text: r.done ? "New files are in place." : `Putting new files in place: ${r.state.index.toLocaleString("en-AU")} of ${r.state.total.toLocaleString("en-AU")}`, warnings: r.state.warnings } };
    }
    if (op === "cancel") {
      await callConnector(c.url, c.key, "POST", "/upgrade/cancel", undefined, 30_000);
      await refresh(c).catch(() => null);
      done(c.site.id);
      return { ok: true, data: { phase: "cancelled", text: "Cancelled. No files were changed." } };
    }
    // finalise: Joomla's own finishing-up, under the new version
    const r = await callConnector<{ ok: boolean; from: string; to: string; errors: string[]; warnings: string[]; health: { ok: boolean; message: string } }>(c.url, c.key, "POST", "/upgrade/finalise", undefined, 290_000);
    const summary = r.ok ? `Joomla ${r.from} → ${r.to}${r.health.ok ? "" : ` — but the home page isn't loading (${r.health.message})`}` : `Joomla ${r.from} → ${r.to} finished with problems: ${r.errors.join("; ")}`;
    await record(c.db, { orgId: c.org.id, websiteId: c.site.id, action: "update", ok: r.ok && r.health.ok, summary, detail: { items: [{ name: "Joomla", from: r.from, to: r.to }], errors: r.errors, warnings: r.warnings }, actor: c.user.id });
    await c.db.from("website_connectors").update({ last_run_at: new Date().toISOString(), last_run_summary: summary.slice(0, 500), last_run_ok: r.ok && r.health.ok }).eq("website_id", c.site.id);
    await refresh(c, true).catch(() => null);
    await syncLog(c.db, c.org.id, c.site.id, c.url, c.key).catch(() => 0);
    await logActivity(c.supabase, { orgId: c.org.id, actorId: c.user.id, action: "website.joomla_upgraded", entityType: "website", entityId: c.site.id, customerId: c.site.customer_id, summary: `${c.site.domain}: ${summary}` });
    done(c.site.id);
    if (!r.ok) return { ok: false, error: `${summary}. The new files are in place; fix the cause and press Finish again.` };
    return { ok: true, data: { phase: "done", text: summary, warnings: r.warnings, healthOk: r.health.ok } };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Switch the third-party plugins that were turned off for a version jump back on. */
export async function joomlaRestorePlugins(websiteId: string): Promise<R<string>> {
  try {
    const c = await open(websiteId);
    const r = await callConnector<{ enabled: number; health: { ok: boolean; message: string } }>(c.url, c.key, "POST", "/plugins/restore", undefined, 60_000);
    await refresh(c).catch(() => null);
    done(c.site.id);
    if (!r.health.ok) return { ok: false, error: `${r.enabled} plugin${r.enabled === 1 ? "" : "s"} switched back on, but the home page now fails (${r.health.message}). One of them doesn't work on this Joomla version — switch them off again in the site's Plugins screen, or sign in and find the culprit.` };
    return { ok: true, data: `${r.enabled} plugin${r.enabled === 1 ? "" : "s"} switched back on. Home page loads.` };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Install the waiting updates for third-party extensions (not Joomla itself). */
export async function joomlaUpdateExtensions(websiteId: string): Promise<R<string>> {
  try {
    const c = await open(websiteId);
    const r = await callConnector<{ summary: string; extensions: { name: string; from: string | null; to: string; ok: boolean; error: string | null }[]; health_after: { ok: boolean; message: string } }>(c.url, c.key, "POST", "/update", { items: [] }, 290_000);
    const okItems = r.extensions.filter((x) => x.ok);
    const failed = r.extensions.filter((x) => !x.ok);
    const summary = `${r.summary}${failed.length ? ` Not updated: ${failed.map((x) => x.name).join(", ")}.` : ""}${r.health_after.ok ? "" : " The home page isn't loading afterwards."}`;
    await record(c.db, { orgId: c.org.id, websiteId: c.site.id, action: "update", ok: r.health_after.ok && !failed.length, summary, detail: { items: okItems.map((x) => ({ name: x.name, from: x.from, to: x.to })), failed }, actor: c.user.id });
    await refresh(c, true).catch(() => null);
    done(c.site.id);
    return r.health_after.ok ? { ok: true, data: summary } : { ok: false, error: summary };
  } catch (e) { return { ok: false, error: err(e) }; }
}

type RepairResult = { ok: boolean; actions: string[]; stopped: string | null; health: { ok: boolean; message: string }; error: { message: string; file: string; line: number } | null };
/** Find the real error behind a failing home page and switch off what causes it (template → Joomla's own, modules, plugins). */
export async function joomlaRepair(websiteId: string): Promise<R<string>> {
  try {
    const c = await open(websiteId);
    const r = await callConnector<RepairResult>(c.url, c.key, "POST", "/repair", undefined, 290_000);
    const did = r.actions.length ? r.actions.map((a) => `• ${a}`).join("\n") : "";
    const summary = r.ok ? (r.actions.length ? `Home page loads again. ${r.actions.length} change${r.actions.length === 1 ? "" : "s"} made.` : "The home page loads. Nothing needed fixing.")
      : `Couldn't get the home page loading. ${r.stopped ?? ""}${r.error ? ` Error: ${r.error.message} (${r.error.file}:${r.error.line})` : ""}`;
    await record(c.db, { orgId: c.org.id, websiteId: c.site.id, action: "other", ok: r.ok, summary: `Repair: ${summary}${r.actions.length ? ` ${r.actions.join(" | ")}` : ""}`, detail: r, actor: c.user.id, isPublic: false });
    await c.db.from("website_connectors").update({ last_run_at: new Date().toISOString(), last_run_summary: summary.slice(0, 500), last_run_ok: r.ok }).eq("website_id", c.site.id);
    await refresh(c).catch(() => null);
    await logActivity(c.supabase, { orgId: c.org.id, actorId: c.user.id, action: "website.joomla_repaired", entityType: "website", entityId: c.site.id, customerId: c.site.customer_id, summary: `${actorName(c.profile)} ran Repair on ${c.site.domain}: ${summary}` });
    done(c.site.id);
    const text = [summary, did].filter(Boolean).join("\n");
    return r.ok ? { ok: true, data: text } : { ok: false, error: text };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Have the site install the newest connector from EventureOS. */
export async function joomlaUpdateConnector(websiteId: string): Promise<R<string>> {
  try {
    const c = await open(websiteId);
    const r = await callConnector<{ from: string; to: string }>(c.url, c.key, "POST", "/self-update", undefined, 290_000);
    await refresh(c).catch(() => null);
    done(c.site.id);
    return { ok: true, data: `Connector updated from ${r.from} to ${r.to}.` };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Install the design Web Culture built for this site and make it the site's design. Goes back by itself if the home page fails. */
export async function joomlaInstallDesign(websiteId: string): Promise<R<string>> {
  try {
    const c = await open(websiteId);
    const design = joomlaDesignFor(c.site.domain);
    if (!design) throw new Error("No design has been built for this site yet.");
    const r = await callConnector<{ template: string; previous: string | null; health: { ok: boolean; message: string } }>(c.url, c.key, "POST", "/design/install",
      { url: `https://www.eventureos.com.au/downloads/joomla-templates/${design.file}` }, 290_000);
    const summary = `New design installed: ${design.name} ${design.version}${r.previous && r.previous !== r.template ? ` (was ${r.previous})` : ""}. ${r.health.message}`;
    await record(c.db, { orgId: c.org.id, websiteId: c.site.id, action: "other", ok: r.health.ok, summary, actor: c.user.id });
    await c.db.from("website_connectors").update({ last_run_at: new Date().toISOString(), last_run_summary: summary.slice(0, 500), last_run_ok: r.health.ok }).eq("website_id", c.site.id);
    await refresh(c).catch(() => null);
    await logActivity(c.supabase, { orgId: c.org.id, actorId: c.user.id, action: "website.joomla_design", entityType: "website", entityId: c.site.id, customerId: c.site.customer_id, summary: `${actorName(c.profile)} installed the ${design.name} design on ${c.site.domain}` });
    done(c.site.id);
    return { ok: true, data: summary };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Read the site's pages, menus, modules and page-builder content, and keep the copy with this site's maintenance records. */
export async function joomlaReadContent(websiteId: string): Promise<R<string>> {
  try {
    const c = await open(websiteId);
    const x = await callConnector<{ articles: unknown[]; menu: unknown[]; modules: unknown[]; widgetkit: Record<string, unknown> }>(c.url, c.key, "GET", "/content/export", undefined, 120_000);
    await record(c.db, { orgId: c.org.id, websiteId: c.site.id, action: "content", ok: true, summary: `Site content read: ${x.articles.length} articles, ${x.menu.length} menu items, ${x.modules.length} modules`, detail: { export: x }, actor: c.user.id, isPublic: false });
    done(c.site.id);
    return { ok: true, data: `Read ${x.articles.length} articles, ${x.menu.length} menu items and ${x.modules.length} modules from the site.` };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Publish the pages Web Culture has written for this site (lib/nerdherd/joomla-content). Sending them again updates them. */
export async function joomlaPublishPages(websiteId: string): Promise<R<string>> {
  try {
    const c = await open(websiteId);
    const { joomlaContentFor } = await import("@/lib/nerdherd/joomla-content");
    const pack = joomlaContentFor(c.site.domain);
    if (!pack) throw new Error("No pages have been written for this site yet.");
    if (pack.hideMenu.length) await callConnector(c.url, c.key, "POST", "/content/hide-menu", { aliases: pack.hideMenu }, 60_000);
    const r = await callConnector<{ ok: boolean; pages: { alias: string; ok: boolean; url?: string; error?: string }[]; health: { ok: boolean; message: string } }>(c.url, c.key, "POST", "/content/pages", { pages: pack.pages }, 290_000);
    const bad = r.pages.filter((p) => !p.ok);
    const summary = `${r.pages.length - bad.length} of ${r.pages.length} pages published.${bad.length ? ` Failed: ${bad.map((p) => `${p.alias} (${p.error})`).join("; ")}` : ""}${r.health.ok ? "" : " The home page isn't loading afterwards."}`;
    await record(c.db, { orgId: c.org.id, websiteId: c.site.id, action: "content", ok: r.ok && r.health.ok, summary, detail: { pages: r.pages }, actor: c.user.id });
    await logActivity(c.supabase, { orgId: c.org.id, actorId: c.user.id, action: "website.joomla_pages", entityType: "website", entityId: c.site.id, customerId: c.site.customer_id, summary: `${actorName(c.profile)} published pages on ${c.site.domain}: ${summary}` });
    done(c.site.id);
    return r.ok && r.health.ok ? { ok: true, data: summary } : { ok: false, error: summary };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Search set-up: read the site's redirects and not-found list, then send the redirects and search files written for it. */
export async function joomlaApplySeo(websiteId: string): Promise<R<string>> {
  try {
    const c = await open(websiteId);
    const { joomlaSeoFor } = await import("@/lib/nerdherd/joomla-seo");
    const pack = joomlaSeoFor(c.site.domain);
    if (!pack) throw new Error("No search set-up has been written for this site yet.");
    const before = await callConnector<{ links: { old_url: string; new_url: string | null; hits: number; published: number }[]; files: Record<string, string | null>; redirect_plugin: boolean; sef: number; sef_rewrite: number }>(c.url, c.key, "GET", "/seo/read", undefined, 60_000);
    const r = await callConnector<{ ok: boolean; redirects: string[]; files: string[]; redirect_plugin: boolean; health: { ok: boolean; message: string } }>(c.url, c.key, "POST", "/seo/apply", pack, 120_000);
    const notFound = before.links.filter((l) => !l.new_url).length;
    const summary = `Search set-up applied: ${r.redirects.length} redirects, files written: ${r.files.join(", ") || "none"}. The site had recorded ${notFound} addresses as not found.${r.health.ok ? "" : " The home page isn't loading afterwards."}`;
    await record(c.db, { orgId: c.org.id, websiteId: c.site.id, action: "seo", ok: r.ok && r.health.ok, summary, detail: { before, applied: { redirects: r.redirects, files: r.files } }, actor: c.user.id, isPublic: false });
    await logActivity(c.supabase, { orgId: c.org.id, actorId: c.user.id, action: "website.joomla_seo", entityType: "website", entityId: c.site.id, customerId: c.site.customer_id, summary: `${actorName(c.profile)} applied the search set-up on ${c.site.domain}: ${summary}` });
    done(c.site.id);
    return r.ok && r.health.ok ? { ok: true, data: summary } : { ok: false, error: summary };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** The per-site switch for automatic Joomla updates (newest release of the major version the site is on; never a new major). */
export async function joomlaSetAutoUpdate(websiteId: string, on: boolean): Promise<R<string>> {
  try {
    const c = await open(websiteId);
    const { error } = await c.db.from("website_connectors").update({ auto_core: on, auto_core_at: null, auto_core_note: null }).eq("website_id", c.site.id).eq("organisation_id", c.org.id);
    if (error) throw new Error(error.message);
    await logActivity(c.supabase, { orgId: c.org.id, actorId: c.user.id, action: "website.joomla_auto_update", entityType: "website", entityId: c.site.id, customerId: c.site.customer_id, summary: `${actorName(c.profile)} turned automatic Joomla updates ${on ? "on" : "off"} for ${c.site.domain}` });
    done(c.site.id);
    return { ok: true, data: on ? "Automatic Joomla updates are on. The site is checked once a day." : "Automatic Joomla updates are off." };
  } catch (e) { return { ok: false, error: err(e) }; }
}
