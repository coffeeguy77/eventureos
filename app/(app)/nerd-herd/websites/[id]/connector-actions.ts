"use server";

import { revalidatePath } from "next/cache";
import { canManage, requireOrg } from "@/lib/context";
import { createServiceClient } from "@/lib/integrations/runtime";
import { logActivity } from "@/lib/activity";
import { callConnector, describeUpdate, isJoomlaKey, KEY_PATTERN, normaliseSiteUrl, sameSite, storeStatus, syncLog, type ConnectorStatus, type JoomlaStatus, type UpdateResult } from "@/lib/nerdherd/connector";

/**
 * WordPress command ops for a website (Nerd Herd → Websites → a site): connect the Web Culture Connector plugin,
 * check for updates, run updates, purge caches. Owners, admins and managers only. The key is stored server-side
 * and never sent back to the browser.
 */
type R<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
const UUID = /^[0-9a-f-]{36}$/i;
const err = (e: unknown) => {
  const m = e instanceof Error ? e.message : String(e);
  return /website_connector|website_maintenance_runs/.test(m) && /does not exist|could not find/i.test(m) ? "Command ops needs the 0093 database update first." : m;
};

async function ctx(websiteId: string) {
  const c = await requireOrg();
  if (!canManage(c.role)) throw new Error("Only owners, admins and managers can run maintenance.");
  if (!UUID.test(websiteId)) throw new Error("Refresh and try again.");
  const { data: site } = await c.supabase.from("websites").select("id, domain, customer_id").eq("id", websiteId).eq("organisation_id", c.org.id).maybeSingle();
  if (!site) throw new Error("That website no longer exists.");
  return { ...c, db: createServiceClient(), site: site as { id: string; domain: string; customer_id: string | null } };
}

async function connection(db: ReturnType<typeof createServiceClient>, orgId: string, websiteId: string) {
  const [{ data: conn }, { data: k }] = await Promise.all([
    db.from("website_connectors").select("site_url").eq("website_id", websiteId).eq("organisation_id", orgId).maybeSingle(),
    db.from("website_connector_keys").select("key").eq("website_id", websiteId).maybeSingle(),
  ]);
  if (!conn || !k?.key) throw new Error("This site isn't connected yet.");
  return { url: conn.site_url as string, key: k.key as string };
}

async function record(db: ReturnType<typeof createServiceClient>, r: { orgId: string; websiteId: string; action: string; scope?: string | null; ok: boolean; summary: string; detail?: unknown; actor: string; isPublic?: boolean }) {
  await db.from("website_maintenance_runs").insert({
    organisation_id: r.orgId, website_id: r.websiteId, action: r.action, scope: r.scope ?? null, ok: r.ok,
    summary: r.summary.slice(0, 2000), detail: r.detail ?? null, actor: r.actor, public: r.isPublic ?? !["check", "connect", "disconnect"].includes(r.action),
  });
}

const done = (id: string) => { revalidatePath(`/nerd-herd/websites/${id}`); revalidatePath("/nerd-herd/websites"); revalidatePath("/nerd-herd/maintenance"); };

/** Connect (or re-key) a site: checks the key works before saving it, then pulls the status. */
export async function connectSite(websiteId: string, siteUrlInput: string, keyInput: string): Promise<R<string>> {
  try {
    const { db, org, user, supabase, site } = await ctx(websiteId);
    let url = normaliseSiteUrl(siteUrlInput || site.domain);
    if (!sameSite(url, site.domain)) throw new Error(`The address must be on ${site.domain}.`);
    const key = (keyInput ?? "").trim();
    if (!KEY_PATTERN.test(key)) throw new Error("That isn't a connection key. Copy it from Tools → Web Culture on a WordPress site (starts wcc_), or the Web Culture Connector plugin's settings on a Joomla site (starts wccj_).");

    const ping = await callConnector<{ ok: boolean; site?: string }>(url, key, "GET", "/ping");
    // a Joomla site says its own address (e.g. with www.) — use that, so later requests aren't redirected
    if (isJoomlaKey(key) && ping.site) { try { const own = normaliseSiteUrl(ping.site); if (sameSite(own, site.domain)) url = own; } catch { /* keep the typed address */ } }
    const now = new Date().toISOString();
    const { error: e1 } = await db.from("website_connectors").upsert({ website_id: site.id, organisation_id: org.id, site_url: url, last_error: null, updated_at: now }, { onConflict: "website_id" });
    if (e1) throw new Error(e1.message);
    const { error: e2 } = await db.from("website_connector_keys").upsert({ website_id: site.id, key, updated_at: now });
    if (e2) throw new Error(e2.message);

    const status = await callConnector<ConnectorStatus>(url, key, "POST", "/check", undefined, 120_000);
    await storeStatus(db, site.id, status);
    let summary: string;
    if (isJoomlaKey(key)) {
      // a Joomla connector key: this is a Joomla site, whatever the website record said
      const j = status as unknown as JoomlaStatus;
      await db.from("websites").update({ platform: "joomla" }).eq("id", site.id).eq("organisation_id", org.id);
      summary = `Connected ${url} — Joomla ${j.environment.joomla}, PHP ${j.environment.php}`;
    } else {
      const total = status.updates.core + status.updates.plugins + status.updates.themes;
      summary = `Connected ${url} — WordPress ${status.environment.wp}, ${total} update${total === 1 ? "" : "s"} waiting`;
    }
    await record(db, { orgId: org.id, websiteId: site.id, action: "connect", ok: true, summary, actor: user.id });
    try { await syncLog(db, org.id, site.id, url, key); } catch { /* history import is best effort */ }
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "website.connector_connected", entityType: "website", entityId: site.id, customerId: site.customer_id, summary: `Connected ${site.domain} to command ops` });
    done(site.id);
    return { ok: true, data: summary };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Ask the site to check WordPress.org for updates and report back. */
export async function checkSite(websiteId: string): Promise<R<string>> {
  let c: Awaited<ReturnType<typeof ctx>> | null = null;
  try {
    c = await ctx(websiteId);
    const { url, key } = await connection(c.db, c.org.id, websiteId);
    const status = await callConnector<ConnectorStatus>(url, key, "POST", "/check", undefined, 120_000);
    await storeStatus(c.db, websiteId, status);
    const total = status.updates.core + status.updates.plugins + status.updates.themes;
    const summary = total ? `${total} update${total === 1 ? "" : "s"} waiting` : "Everything is up to date";
    let imported = 0;
    try { imported = await syncLog(c.db, c.org.id, websiteId, url, key); } catch { /* best effort */ }
    await record(c.db, { orgId: c.org.id, websiteId, action: "check", ok: true, summary, actor: c.user.id, isPublic: false });
    done(websiteId);
    if (imported) return { ok: true, data: `${summary} · ${imported} history entr${imported === 1 ? "y" : "ies"} brought in from the site` };
    return { ok: true, data: summary };
  } catch (e) {
    if (c) await c.db.from("website_connectors").update({ last_error: err(e), updated_at: new Date().toISOString() }).eq("website_id", websiteId).then(() => undefined, () => undefined);
    return { ok: false, error: err(e) };
  }
}

/** Run updates on the site. scope: all | plugins | themes | core | translations; items = plugin files / theme slugs. */
export async function updateSite(websiteId: string, scope: "all" | "plugins" | "themes" | "core" | "translations", items: string[] = []): Promise<R<string>> {
  let c: Awaited<ReturnType<typeof ctx>> | null = null;
  try {
    c = await ctx(websiteId);
    if (!["all", "plugins", "themes", "core", "translations"].includes(scope)) throw new Error("Pick what to update.");
    const clean = (items ?? []).filter((s) => typeof s === "string" && /^[A-Za-z0-9._\/-]{1,200}$/.test(s)).slice(0, 200);
    const { url, key } = await connection(c.db, c.org.id, websiteId);
    const r = await callConnector<UpdateResult>(url, key, "POST", "/update", { type: scope, items: clean }, 280_000);
    const failed = [...(r.plugins ?? []).filter((p) => !p.ok).map((p) => p.name), ...(r.themes ?? []).filter((t) => !t.ok).map((t) => t.slug), ...(r.core && !r.core.ok && r.core.error !== "Already up to date." ? ["WordPress"] : [])];
    const ok = !!r.health_after?.ok;
    const summary = describeUpdate(r, r.summary);
    // the site logs the run itself (with every plugin's old → new version); copy it in rather than writing a second row
    try { await syncLog(c.db, c.org.id, websiteId, url, key); } catch { await record(c.db, { orgId: c.org.id, websiteId, action: "update", scope, ok, summary, detail: r, actor: c.user.id }); }
    await c.db.from("website_connectors").update({ last_run_at: new Date().toISOString(), last_run_summary: summary, last_run_ok: ok, updated_at: new Date().toISOString() }).eq("website_id", websiteId);
    try {
      const status = await callConnector<ConnectorStatus>(url, key, "GET", "/status", undefined, 60_000);
      await storeStatus(c.db, websiteId, status);
    } catch { /* status refresh is best effort after an update */ }
    await logActivity(c.supabase, { orgId: c.org.id, actorId: c.user.id, action: "website.updated", entityType: "website", entityId: websiteId, customerId: c.site.customer_id, summary: `Ran ${scope} updates on ${c.site.domain}: ${summary}` });
    done(websiteId);
    return ok ? { ok: true, data: summary } : { ok: false, error: `Updates ran but the homepage check failed (${r.health_after?.message ?? "unknown"}). Check the site now. ${summary}` };
  } catch (e) {
    if (c) await record(c.db, { orgId: c.org.id, websiteId, action: "update", scope, ok: false, summary: err(e), actor: c.user.id }).then(() => undefined, () => undefined);
    return { ok: false, error: err(e) };
  }
}

export async function purgeSite(websiteId: string): Promise<R<string>> {
  try {
    const c = await ctx(websiteId);
    const { url, key } = await connection(c.db, c.org.id, websiteId);
    const r = await callConnector<{ purged: string[] }>(url, key, "POST", "/cache/purge");
    const summary = `Caches purged: ${(r.purged ?? []).join(", ") || "none found"}`;
    try { await syncLog(c.db, c.org.id, websiteId, url, key); } catch { await record(c.db, { orgId: c.org.id, websiteId, action: "purge", ok: true, summary, actor: c.user.id }); }
    done(websiteId);
    return { ok: true, data: summary };
  } catch (e) { return { ok: false, error: err(e) }; }
}

export async function disconnectSite(websiteId: string): Promise<R<string>> {
  try {
    const c = await ctx(websiteId);
    await c.db.from("website_connectors").delete().eq("website_id", websiteId).eq("organisation_id", c.org.id);
    await record(c.db, { orgId: c.org.id, websiteId, action: "disconnect", ok: true, summary: "Disconnected from command ops", actor: c.user.id });
    await logActivity(c.supabase, { orgId: c.org.id, actorId: c.user.id, action: "website.connector_disconnected", entityType: "website", entityId: websiteId, customerId: c.site.customer_id, summary: `Disconnected ${c.site.domain} from command ops` });
    done(websiteId);
    return { ok: true, data: "Disconnected." };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/**
 * Lock or unlock the site by hand. Locking uses the linked hosting account's overdue invoice for the pay button
 * (if there is one). Normally Hosting does this automatically: suspend → lock, paid → unlock.
 */
export async function setSiteLock(websiteId: string, lock: boolean): Promise<R<string>> {
  try {
    const c = await ctx(websiteId);
    const { url, key } = await connection(c.db, c.org.id, websiteId);
    let payload: Record<string, unknown> = { note: "unlocked by hand" };
    if (lock) {
      const { data: w } = await c.db.from("websites").select("hosting_account_id").eq("id", websiteId).maybeSingle();
      const { data: org } = await c.db.from("organisations").select("name, contact_email").eq("id", c.org.id).single();
      payload = { provider: org?.name ?? "Web Culture", contact_email: org?.contact_email ?? "", reason: "manual" };
      if (w?.hosting_account_id) {
        const { data: h } = await c.db.from("hosting_accounts").select("invoice_id, amount_due").eq("id", w.hosting_account_id).maybeSingle();
        if (h?.invoice_id) {
          const { data: inv } = await c.db.from("invoices").select("number, pay_token, status").eq("id", h.invoice_id).maybeSingle();
          const { appBaseUrl } = await import("@/lib/integrations/registry");
          if (inv?.pay_token && inv.status !== "paid") payload = { ...payload, pay_url: `${appBaseUrl()}/pay/${inv.pay_token}`, invoice: inv.number ?? "", amount: h.amount_due != null ? `$${Number(h.amount_due).toFixed(2)}` : "" };
        }
      }
    }
    await callConnector(url, key, "POST", lock ? "/lock" : "/unlock", payload);
    try { await syncLog(c.db, c.org.id, websiteId, url, key); } catch { /* best effort */ }
    try { await storeStatus(c.db, websiteId, await callConnector<ConnectorStatus>(url, key, "GET", "/status")); } catch { /* best effort */ }
    await logActivity(c.supabase, { orgId: c.org.id, actorId: c.user.id, action: lock ? "website.locked" : "website.unlocked", entityType: "website", entityId: websiteId, customerId: c.site.customer_id, summary: `${lock ? "Locked" : "Unlocked"} ${c.site.domain} for visitors` });
    done(websiteId);
    return { ok: true, data: lock ? "Site locked — visitors now see the unavailable page." : "Site unlocked — it's back online." };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Bring the Web Culture Connector plugin itself up to date (needed for one-click sign-in, 1.2.0+). */
export async function updateConnectorPlugin(websiteId: string): Promise<R<string>> {
  try {
    const c = await ctx(websiteId);
    const { url, key } = await connection(c.db, c.org.id, websiteId);
    const s = await callConnector<ConnectorStatus>(url, key, "POST", "/check", undefined, 90_000);
    await storeStatus(c.db, websiteId, s);
    const me = (s.plugins ?? []).find((p) => /^webculture-connector\//.test(p.file));
    if (!me) throw new Error("Couldn't find the Connector in the site's plugin list.");
    if (!me.update) {
      const [a, b] = me.version.split(".").map(Number);
      if ((a || 0) > 1 || ((a || 0) === 1 && (b || 0) >= 2)) return { ok: true, data: `The Connector is already up to date (${me.version}).` };
      throw new Error(`The site hasn't picked up the new Connector yet (it checks every few hours). Try again later — or install it now in WordPress: Plugins → Add New → Upload, with https://www.eventureos.com.au/downloads/webculture-connector.zip`);
    }
    const r = await updateSite(websiteId, "plugins", [me.file]);
    if (!r.ok) return r;
    return { ok: true, data: `Connector updated ${me.version} → ${me.update}.` };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/**
 * The Connector shows the site is on SiteGround: add it to your SiteGround hosting (a SiteGround server is created
 * the first time) and link the website to it — so it counts as hosted with you and can be billed / locked.
 */
export async function linkDetectedHosting(websiteId: string): Promise<R<string>> {
  try {
    const c = await ctx(websiteId);
    const { data: conn } = await c.db.from("website_connectors").select("plugins").eq("website_id", websiteId).maybeSingle();
    const { detectHost } = await import("@/lib/nerdherd/host-detect");
    if (detectHost((conn?.plugins ?? []) as { file: string; name?: string }[]) !== "siteground") throw new Error("The Connector doesn't show this site on SiteGround — check for updates first.");
    const domain = c.site.domain.toLowerCase().replace(/^www\./, "");
    let { data: sv } = await c.db.from("hosting_servers").select("id, name").eq("organisation_id", c.org.id).eq("kind", "siteground").order("created_at").limit(1).maybeSingle();
    if (!sv) {
      const { data, error } = await c.db.from("hosting_servers").insert({ organisation_id: c.org.id, name: "SiteGround", kind: "siteground", active: true }).select("id, name").single();
      if (error) throw new Error(`Couldn't add the SiteGround server: ${error.message}`);
      sv = data;
    }
    let { data: acct } = await c.db.from("hosting_accounts").select("id, server_id, customer_id").eq("organisation_id", c.org.id).in("domain", [domain, `www.${domain}`]).limit(1).maybeSingle();
    if (acct && acct.server_id !== sv.id) {
      // it moved (e.g. off an old cPanel server): this is the account to link, but say where it is
      const { data: old } = await c.db.from("hosting_servers").select("name, kind").eq("id", acct.server_id).maybeSingle();
      if (old?.kind === "whm") throw new Error(`${domain} is still listed on ${old.name}. If it has moved to SiteGround, remove it there (Hosting → the account → Remove record) and try again.`);
    }
    if (!acct) {
      const { billingReference } = await import("@/lib/hosting/core");
      const { data, error } = await c.db.from("hosting_accounts").insert({ organisation_id: c.org.id, server_id: sv.id, domain, billing_reference: billingReference(domain), customer_id: c.site.customer_id }).select("id, server_id, customer_id").single();
      if (error) throw new Error(`Couldn't add the hosting account: ${error.message}`);
      acct = data;
    } else if (!acct.customer_id && c.site.customer_id) await c.db.from("hosting_accounts").update({ customer_id: c.site.customer_id }).eq("id", acct.id);
    const { error: wErr } = await c.db.from("websites").update({ hosting_account_id: acct.id, updated_at: new Date().toISOString() }).eq("id", websiteId).eq("organisation_id", c.org.id);
    if (wErr) throw new Error(wErr.message);
    await logActivity(c.supabase, { orgId: c.org.id, actorId: c.user.id, action: "website.updated", entityType: "website", entityId: websiteId, customerId: c.site.customer_id, summary: `Linked ${domain} to ${sv.name} hosting (detected by the Web Culture Connector)` });
    done(websiteId); revalidatePath("/hosting");
    return { ok: true, data: `${domain} is now on your ${sv.name} hosting.` };
  } catch (e) { return { ok: false, error: err(e) }; }
}
