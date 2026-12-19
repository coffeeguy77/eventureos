import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { callConnector, storeStatus, type JoomlaStatus } from "./connector";
import { autoTarget } from "./joomla-path";

/**
 * Keeps a Joomla site on the newest release of the major version it is already on (6.2.2 → 6.2.3 → 6.3.0), for sites with
 * the "Keep Joomla updated" switch on. It never moves a site to a new major version: those can break extensions and stay
 * a button press on the site's card. Woken with the connector updates (every 15 minutes); each site is looked at once a
 * day, one site per run. For a site with an update waiting: back up on the site, put the new files in place, let Joomla
 * finish, then check the home page loads. Every outcome is written to the site's run log.
 */
const EVERY_HOURS = 20;
type Row = { website_id: string; organisation_id: string; site_url: string; wp_version: string | null; auto_core_at: string | null };
type Backup = { id: string; done: boolean; bytes: number; warnings: string[] };
type Health = { ok: boolean; message: string };

export async function runJoomlaCoreUpdates(db: SupabaseClient, budgetMs = 200_000) {
  const started = Date.now();
  const left = () => budgetMs - (Date.now() - started);
  const out = { on: 0, looked: 0, updated: [] as string[], failed: [] as { site: string; error: string }[] };
  const { data, error } = await db.from("website_connectors").select("website_id, organisation_id, site_url, wp_version, auto_core_at").eq("auto_core", true).limit(2000);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as Row[];
  out.on = rows.length;
  const cutoff = Date.now() - EVERY_HOURS * 3_600_000;
  const r = rows.filter((x) => !x.auto_core_at || Date.parse(x.auto_core_at) < cutoff).sort((a, b) => ((a.auto_core_at ?? "") < (b.auto_core_at ?? "") ? -1 : 1))[0];
  if (!r) return out;
  out.looked = 1;
  const host = r.site_url.replace(/^https?:\/\//, "");
  const note = (text: string) => db.from("website_connectors").update({ auto_core_at: new Date().toISOString(), auto_core_note: text.slice(0, 500) }).eq("website_id", r.website_id);
  const log = (ok: boolean, summary: string, detail?: unknown) =>
    db.from("website_maintenance_runs").insert({ organisation_id: r.organisation_id, website_id: r.website_id, action: "update", ok, summary: summary.slice(0, 2000), detail: detail ?? null, actor: null, public: true }).then(() => null, () => null);
  const { data: k } = await db.from("website_connector_keys").select("key").eq("website_id", r.website_id).maybeSingle();
  const key = (k as { key?: string } | null)?.key;
  if (!key) { await note("No connection key saved."); return out; }
  const call = <T,>(method: "GET" | "POST", path: string, body?: Record<string, unknown>, ms = 90_000) => callConnector<T>(r.site_url, key, method, path, body, ms);

  let stage = "checking for updates";
  try {
    const st = await call<JoomlaStatus>("POST", "/check", undefined, 120_000);
    await storeStatus(db, r.website_id, st as never);
    const from = st.environment.joomla;
    if (st.upgrade) { await note(`An upgrade to Joomla ${st.upgrade.target} is part-way through. Finish it from the site's card.`); return out; }
    const target = autoTarget(from, st.environment.joomla_update);
    if (!target) {
      const offered = st.environment.joomla_update;
      await note(offered && parseInt(offered, 10) !== parseInt(from, 10) ? `On Joomla ${from}. Joomla ${offered} is a new major version, so it is left for you to start.` : `On Joomla ${from}, the newest release.`);
      return out;
    }

    stage = "checking the site can take it";
    const chk = await call<{ ok: boolean; blockers: string[] }>("POST", "/upgrade/prepare", { target, check_only: true, disable_plugins: false }, 60_000);
    if (!chk.ok) { await note(`Joomla ${target} is waiting but can't be installed yet: ${chk.blockers.join(" ")}`); return out; }

    stage = "backing up";
    let b = await call<Backup>("POST", "/backup/start", { label: `Before Joomla ${target} (automatic)`, scope: "full" });
    for (let i = 0; !b.done && i < 400; i++) {
      // not enough time left to finish safely: stop before anything on the site changes, and try again next run
      if (left() < 90_000) { await db.from("website_connectors").update({ auto_core_note: `Joomla ${target} is waiting. The backup ran out of time; trying again shortly.` }).eq("website_id", r.website_id); return out; }
      b = await call<Backup>("POST", "/backup/step", { id: b.id });
    }
    if (!b.done) throw new Error("The backup didn't finish, so nothing was changed.");
    if (left() < 75_000) { await db.from("website_connectors").update({ auto_core_note: `Joomla ${target} is waiting. Backed up; the update itself runs on the next pass.` }).eq("website_id", r.website_id); return out; }

    stage = "getting ready";
    const p = await call<{ ok: boolean; blockers: string[] }>("POST", "/upgrade/prepare", { target, check_only: false, disable_plugins: false }, 60_000);
    if (!p.ok) throw new Error(p.blockers.join(" "));
    stage = "downloading Joomla";
    await call("POST", "/upgrade/download", undefined, 290_000);
    stage = "putting the new files in place";
    let extracted = false;
    for (let i = 0; i < 400 && !extracted; i++) extracted = (await call<{ done: boolean }>("POST", "/upgrade/extract", { budget: 20 })).done;
    if (!extracted) throw new Error("Putting the files in place took too long.");
    stage = "finishing";
    const f = await call<{ ok: boolean; to: string; errors: string[]; warnings: string[]; health: Health }>("POST", "/upgrade/finalise", undefined, 290_000);
    const after = await call<JoomlaStatus>("GET", "/status", undefined, 60_000).catch(() => null);
    if (after) await storeStatus(db, r.website_id, after as never);
    const healthy = f.health?.ok !== false;
    const summary = `Joomla ${from} → ${target} (automatic)${healthy ? "" : ` — but the home page isn't loading (${f.health?.message ?? "no answer"})`}${f.errors?.length ? `. Errors: ${f.errors.join("; ")}` : ""}`;
    await log(f.ok && healthy, summary, { warnings: f.warnings, backup: b.id });
    await note(healthy ? `Updated to Joomla ${target}.` : `Updated to Joomla ${target}, but the home page isn't loading. Open the site's card and press Repair site.`);
    await db.from("activity_logs").insert({ organisation_id: r.organisation_id, actor_type: "system", actor_label: "Joomla auto-update", action: "website.joomla_updated", entity_type: "website", entity_id: r.website_id, summary: `${summary} on ${host}` }).then(() => null, () => null);
    if (f.ok && healthy) out.updated.push(`${host} ${from} → ${target}`); else out.failed.push({ site: host, error: summary });
  } catch (e) {
    const msg = e instanceof Error ? e.message.slice(0, 300) : String(e);
    out.failed.push({ site: host, error: msg });
    await note(`Stopped while ${stage}: ${msg}`);
    await log(false, `Automatic Joomla update stopped while ${stage}: ${msg}`);
  }
  return out;
}
