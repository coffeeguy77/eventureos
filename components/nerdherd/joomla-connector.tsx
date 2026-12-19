"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight, CheckCircle2, FileText, Loader2, Palette, Plug, RefreshCw, ShieldCheck, Trash2, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { disconnectSite } from "@/app/(app)/nerd-herd/websites/[id]/connector-actions";
import { joomlaApplySeo, joomlaBackup, joomlaCheck, joomlaInstallDesign, joomlaPublishPages, joomlaReadContent, joomlaRepair, joomlaRestorePlugins, joomlaSetAutoUpdate, joomlaUpdateConnector, joomlaUpdateExtensions, joomlaUpgrade } from "@/app/(app)/nerd-herd/websites/[id]/joomla-actions";
import { JOOMLA3_PHP_MAX, JOOMLA_CONNECTOR, cmpVersion, joomlaPath } from "@/lib/nerdherd/joomla-path";

export type JoomlaRow = {
  site_url: string; connector_version: string | null; wp_version: string | null; wp_update?: string | null; php_version: string | null; updates_plugins: number;
  auto_core?: boolean | null; auto_core_at?: string | null; auto_core_note?: string | null;
  plugins: { file: string; name: string; version: string; active: boolean; update: string | null; kind?: string; folder?: string; author?: string }[];
  environment: {
    cms?: string; db?: { type: string; version: string }; disk_free_mb?: number | null; plugins_held?: number; offline?: boolean;
    templates?: { site: { template: string; core: boolean } | null; admin: { template: string; core: boolean } | null };
    upgrade?: { from: string; target: string; phase: string; index: number; total: number } | null;
  } | null;
  last_checked_at: string | null; last_run_summary: string | null; last_run_ok: boolean | null;
};
type RunRow = { id: string; action: string; ok: boolean; summary: string | null; when: string };
type Msg = { ok: boolean; text: string } | null;

const DB: Record<string, string> = { mysql: "MySQL", mariadb: "MariaDB", postgresql: "PostgreSQL" };
// colour families flip with the theme by themselves (light tint + dark text by day, the reverse at night)
const good = "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200";
const bad = "bg-rose-50 text-rose-800 ring-1 ring-inset ring-rose-200";
const warn = "bg-amber-50 text-amber-900 ring-1 ring-inset ring-amber-200";

/** Joomla command ops for one website: what it runs, the steps to the newest Joomla, backups and extension updates. */
export function JoomlaConnector({ websiteId, connector, runs, canRun, checkedLabel, design = null, pages = 0, seo = false }: { seo?: boolean; websiteId: string; connector: JoomlaRow; runs: RunRow[]; canRun: boolean; checkedLabel: string | null; design?: { name: string; version: string } | null; pages?: number }) {
  const router = useRouter();
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [blockers, setBlockers] = useState<string[]>([]);
  const [skipBackup, setSkipBackup] = useState(false);

  const env = connector.environment ?? {};
  const version = connector.wp_version ?? "";
  const php = connector.php_version ?? "";
  const steps = version && php ? joomlaPath(version, php) : [];
  const next = steps[0];
  const inFlight = env.upgrade ?? null;
  const third = connector.plugins ?? [];
  const siteTpl = env.templates?.site ?? null;
  const held = env.plugins_held ?? 0;
  const behind = !!connector.connector_version && cmpVersion(connector.connector_version, JOOMLA_CONNECTOR) < 0;

  const simple = async (label: string, fn: () => Promise<{ ok: true; data: string } | { ok: false; error: string }>, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(label); setMsg(null); setBlockers([]);
    const r = await fn().catch(() => ({ ok: false as const, error: "Couldn't reach the server." }));
    setMsg(r.ok ? { ok: true, text: r.data } : { ok: false, text: r.error });
    setBusy(null); router.refresh();
  };

  /** Back up, then walk one version step through to the end. Picks up where an interrupted step left off. */
  const upgrade = async (target: string, resumeFrom?: string) => {
    if (!resumeFrom && !window.confirm(`Move this site to Joomla ${target}?\n\n${skipBackup ? "No backup will be made first." : "A backup is made on the site first."} The site may show errors for a minute while files change.`)) return;
    setBusy("upgrade"); setMsg(null); setBlockers([]);
    const fail = (text: string) => { setMsg({ ok: false, text }); setBusy(null); setProgress(null); router.refresh(); };
    try {
      let phase = resumeFrom ?? "new";
      if (phase === "new") {
        setProgress("Checking the server…");
        const chk = await joomlaUpgrade(websiteId, "check", target);
        if (!chk.ok) return fail(chk.error);
        if (chk.data.phase === "blocked") { setBlockers(chk.data.blockers ?? []); return fail(chk.data.text); }
        if (!skipBackup) {
          setProgress("Starting the backup…");
          let b = await joomlaBackup(websiteId, null, `Before Joomla ${target}`);
          for (let i = 0; b.ok && !b.data.done && i < 600; i++) { setProgress(b.data.text); b = await joomlaBackup(websiteId, b.data.id); }
          if (!b.ok) return fail(`The backup failed, so nothing was changed. ${b.error}`);
          if (!b.data.done) return fail("The backup didn't finish, so nothing was changed.");
        }
        setProgress("Getting ready…");
        const p = await joomlaUpgrade(websiteId, "prepare", target);
        if (!p.ok) return fail(p.error);
        if (p.data.phase === "blocked") { setBlockers(p.data.blockers ?? []); return fail(p.data.text); }
        phase = "prepared";
      }
      if (phase === "prepared") {
        setProgress(`Downloading Joomla ${target} to the site…`);
        const d = await joomlaUpgrade(websiteId, "download", target);
        if (!d.ok) return fail(d.error);
        phase = "downloaded";
      }
      if (phase === "downloaded" || phase === "extracting") {
        for (let i = 0; i < 400; i++) {
          const x = await joomlaUpgrade(websiteId, "extract", target);
          if (!x.ok) return fail(x.error);
          setProgress(x.data.text);
          if (x.data.phase === "extracted") { phase = "extracted"; break; }
        }
        if (phase !== "extracted") return fail("Putting the files in place is taking too long. Press Continue to carry on.");
      }
      setProgress("Finishing up (database changes, clearing old files)…");
      const f = await joomlaUpgrade(websiteId, "finalise", target);
      if (!f.ok) return fail(f.error);
      setMsg({ ok: f.data.healthOk !== false, text: `${f.data.text}.${f.data.warnings?.length ? ` Notes: ${f.data.warnings.join("; ")}` : ""}` });
    } catch { return fail("Lost contact part-way. Press Check, then Continue."); }
    setBusy(null); setProgress(null); router.refresh();
  };

  const offered = connector.wp_update ?? null;
  const newer = offered && /^\d+\.\d+\.\d+$/.test(offered) && parseInt(offered, 10) === parseInt(version || "0", 10) && cmpVersion(offered, version || "0") > 0 ? offered : null;
  const spin = (label: string) => (busy === label ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null);
  const pct = inFlight && inFlight.total ? Math.round((inFlight.index / inFlight.total) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={steps.length ? "amber" : "green"}>Joomla {version || "?"}</Badge>
        <Badge tone="neutral">PHP {php || "?"}</Badge>
        {env.db && <Badge tone="neutral">{DB[env.db.type] ?? env.db.type} {env.db.version}</Badge>}
        {env.offline && <Badge tone="amber">Site is offline</Badge>}
        <span className="text-[0.75rem] text-ink-muted">Connector {connector.connector_version ?? "?"}{checkedLabel ? ` · checked ${checkedLabel}` : ""}</span>
        {canRun && <Button size="sm" className="ml-auto" disabled={!!busy} onClick={() => simple("check", () => joomlaCheck(websiteId))}>{spin("check") ?? <RefreshCw className="h-3.5 w-3.5" />}Check</Button>}
      </div>

      {msg && <p role="status" className={`whitespace-pre-line rounded-lg px-3 py-2 text-[0.8125rem] ${msg.ok ? good : bad}`}>{msg.text}</p>}
      {blockers.length > 0 && (
        <ul className={`space-y-1 rounded-lg px-3 py-2 text-[0.8125rem] ${warn}`}>
          {blockers.map((b, i) => <li key={i} className="flex gap-2"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{b}</li>)}
        </ul>
      )}
      {busy === "upgrade" && progress && <p role="status" className="flex items-center gap-2 rounded-lg bg-canvas px-3 py-2 text-[0.8125rem] text-ink ring-1 ring-line"><Loader2 className="h-4 w-4 shrink-0 animate-spin" />{progress} <span className="text-ink-muted">Keep this page open.</span></p>}

      {inFlight && busy !== "upgrade" && (
        <div className={`rounded-lg px-3 py-3 text-[0.8125rem] ${warn}`}>
          <p className="font-medium">A move from Joomla {inFlight.from} to {inFlight.target} is part-way through{inFlight.phase === "extracting" ? ` (${pct}% of files in place)` : inFlight.phase === "extracted" ? " (files in place, finishing-up still to run)" : ""}.</p>
          {canRun && (
            <div className="mt-2 flex flex-wrap gap-2">
              <Button size="sm" variant="primary" disabled={!!busy} onClick={() => upgrade(inFlight.target, inFlight.phase)}>{inFlight.phase === "extracted" ? "Finish" : "Continue"}</Button>
              {(inFlight.phase === "prepared" || inFlight.phase === "downloaded") && <Button size="sm" disabled={!!busy} onClick={() => simple("cancel", async () => { const r = await joomlaUpgrade(websiteId, "cancel", inFlight.target); return r.ok ? { ok: true, data: r.data.text } : r; })}>Cancel it</Button>}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-start gap-3 rounded-lg bg-surface px-3 py-2.5 ring-1 ring-inset ring-line">
        <div className="min-w-0 flex-1">
          <p className="text-[0.8125rem] font-medium text-ink">Keep Joomla updated automatically</p>
          <p className="text-[0.75rem] text-ink-muted">Checked once a day. Installs new releases of the Joomla version this site is on, after a backup. A new major version is never installed automatically.</p>
          {connector.auto_core && connector.auto_core_note && <p className="mt-1 text-[0.75rem] text-ink-muted">Last check: {connector.auto_core_note}</p>}
        </div>
        <button type="button" role="switch" aria-checked={!!connector.auto_core} aria-label="Keep Joomla updated automatically" disabled={!canRun || !!busy}
          onClick={() => simple("auto", () => joomlaSetAutoUpdate(websiteId, !connector.auto_core))}
          className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50 ${connector.auto_core ? "bg-emerald-600" : "bg-line"}`}>
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${connector.auto_core ? "left-[1.375rem]" : "left-0.5"}`} />
        </button>
      </div>
      <div>
        <p className="mb-2 text-[0.8125rem] font-medium text-ink">Steps to the newest Joomla</p>
        {steps.length === 0 && newer ? (
          <div className={`flex flex-wrap items-center gap-2 rounded-lg px-3 py-2 text-[0.8125rem] ${warn}`}>
            <span className="min-w-0 flex-1">Joomla {newer} is out (this site is on {version}).{connector.auto_core ? " It will be installed automatically within a day." : ""}</span>
            {canRun && <Button size="sm" disabled={!!busy} onClick={() => upgrade(newer)}>{spin("upgrade") ?? <ArrowRight className="h-3.5 w-3.5" />}Update now</Button>}
          </div>
        ) : steps.length === 0 ? <p className={`flex items-center gap-2 rounded-lg px-3 py-2 text-[0.8125rem] ${good}`}><CheckCircle2 className="h-4 w-4" />This site is on the newest Joomla.</p> : (
          <ol className="divide-y divide-line rounded-xl ring-1 ring-line">
            {steps.map((s, i) => (
              <li key={s.target} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5 text-[0.8125rem]">
                <span className="flex min-w-0 items-center gap-1.5 font-medium text-ink"><span className="tabular-nums">{s.from}</span><ArrowRight className="h-3.5 w-3.5 text-ink-muted" /><span className="tabular-nums">{s.target}</span></span>
                <span className={`rounded-full px-2 py-0.5 text-[0.75rem] ${s.phpOk ? good : warn}`}>{s.phpOk ? `PHP ${php} is fine` : `Needs PHP ${s.phpMin.replace(/\.0$/, "")}+ (change it in the hosting panel first)`}</span>
                {s.major && <span className="text-[0.75rem] text-ink-muted">big jump: third-party plugins are switched off first</span>}
                {i === 0 && canRun && !inFlight && <Button size="sm" variant="primary" className="ml-auto" disabled={!!busy || !s.phpOk} onClick={() => upgrade(s.target)}>{spin("upgrade")}Do this step</Button>}
              </li>
            ))}
          </ol>
        )}
        {next && canRun && !inFlight && (
          <label className="mt-2 flex items-center gap-2 text-[0.75rem] text-ink-muted"><input type="checkbox" className="h-4 w-4" checked={skipBackup} onChange={(e) => setSkipBackup(e.target.checked)} />Skip the backup (I already have one, e.g. in SiteGround)</label>
        )}
        {version.startsWith("3.") && <p className="mt-2 text-[0.75rem] text-ink-muted">Joomla 3.10 officially supports PHP up to {JOOMLA3_PHP_MAX}. Go to Joomla 4.4 on PHP 7.4 or 8.0, then switch the site to PHP 8.3 for the steps to 5.4 and 6.</p>}
      </div>

      {(siteTpl && !siteTpl.core) || third.length > 0 || held > 0 ? (
        <div className="space-y-2">
          {siteTpl && !siteTpl.core && steps.some((s) => s.major) && (
            <p className={`flex gap-2 rounded-lg px-3 py-2 text-[0.8125rem] ${warn}`}><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><span>The site&apos;s design is a third-party template (<strong>{siteTpl.template}</strong>). It needs a version made for the next Joomla, or the site can break after a big jump. Test on a copy of the site first.</span></p>
          )}
          {held > 0 && (
            <div className={`flex flex-wrap items-center gap-2 rounded-lg px-3 py-2 text-[0.8125rem] ${warn}`}>
              <span className="min-w-0 flex-1">{held} third-party plugin{held === 1 ? " is" : "s are"} switched off from a version jump.</span>
              {canRun && <Button size="sm" disabled={!!busy} onClick={() => simple("plugins", () => joomlaRestorePlugins(websiteId), "Switch them back on? If one doesn't work on this Joomla version the site can break — you'll be told straight away.")}>{spin("plugins")}Switch them back on</Button>}
            </div>
          )}
          {third.length > 0 && (
            <details className="rounded-xl ring-1 ring-line">
              <summary className="flex cursor-pointer select-none flex-wrap items-center gap-2 px-3 py-2.5 text-[0.8125rem] font-medium text-ink">
                {third.length} third-party extension{third.length === 1 ? "" : "s"}
                {connector.updates_plugins > 0 && <Badge tone="amber">{connector.updates_plugins} update{connector.updates_plugins === 1 ? "" : "s"}</Badge>}
                <span className="font-normal text-ink-muted">each needs a version for the Joomla you&apos;re moving to</span>
              </summary>
              <ul className="divide-y divide-line border-t border-line">
                {third.map((e) => (
                  <li key={e.file} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-[0.8125rem]">
                    <span className="min-w-0 flex-1 basis-48 text-ink">{e.name}<span className="ml-2 text-[0.75rem] text-ink-muted">{[e.kind, e.folder].filter(Boolean).join(" · ")}{e.author ? ` · ${e.author}` : ""}</span></span>
                    <span className="tabular-nums text-ink-muted">{e.version || "?"}</span>
                    {e.update && <Badge tone="amber">{e.update} available</Badge>}
                    {!e.active && <Badge tone="neutral">Off</Badge>}
                  </li>
                ))}
              </ul>
              {canRun && connector.updates_plugins > 0 && (
                <div className="border-t border-line px-3 py-2.5"><Button size="sm" disabled={!!busy} onClick={() => simple("ext", () => joomlaUpdateExtensions(websiteId), "Install the waiting extension updates?")}>{spin("ext")}Install extension updates</Button></div>
              )}
            </details>
          )}
        </div>
      ) : null}

      {canRun && (
        <div className="flex flex-wrap gap-2 border-t border-line pt-3">
          <Button size="sm" disabled={!!busy} onClick={async () => {
            setBusy("backup"); setMsg(null);
            let b = await joomlaBackup(websiteId, null, "Manual backup");
            for (let i = 0; b.ok && !b.data.done && i < 600; i++) { setMsg({ ok: true, text: b.data.text }); b = await joomlaBackup(websiteId, b.data.id); }
            setMsg(b.ok ? { ok: !b.data.warnings.length, text: `${b.data.text}${b.data.warnings.length ? ` ${b.data.warnings.join(" ")}` : ""}` } : { ok: false, text: b.error });
            setBusy(null); router.refresh();
          }}>{spin("backup") ?? <ShieldCheck className="h-3.5 w-3.5" />}Back up now</Button>
          <Button size="sm" disabled={!!busy} onClick={() => simple("repair", () => joomlaRepair(websiteId), "Find what's stopping the home page and switch it off?\n\nIf the site's design is the cause it is swapped for Joomla's own plain design. Modules and plugins that cause errors are switched off. Nothing is deleted.")}>{spin("repair") ?? <Wrench className="h-3.5 w-3.5" />}Repair site</Button>
          {design && <Button size="sm" variant="primary" disabled={!!busy} onClick={() => simple("design", () => joomlaInstallDesign(websiteId))}>{spin("design") ?? <Palette className="h-3.5 w-3.5" />}{siteTpl && !siteTpl.core && siteTpl.template !== "rt_anacron" ? "Update" : "Install"} design: {design.name}</Button>}
          {pages > 0 && <Button size="sm" variant="primary" disabled={!!busy} onClick={() => simple("pages", () => joomlaPublishPages(websiteId))}>{spin("pages") ?? <FileText className="h-3.5 w-3.5" />}Publish {pages} page{pages === 1 ? "" : "s"}</Button>}
          {seo && <Button size="sm" disabled={!!busy} onClick={() => simple("seo", () => joomlaApplySeo(websiteId))}>{spin("seo") ?? <FileText className="h-3.5 w-3.5" />}Apply search set-up</Button>}
          <Button size="sm" disabled={!!busy} onClick={() => simple("read", () => joomlaReadContent(websiteId))}>{spin("read") ?? <FileText className="h-3.5 w-3.5" />}Read site content</Button>
          {behind && <Button size="sm" disabled={!!busy} onClick={() => simple("connector", () => joomlaUpdateConnector(websiteId))}>{spin("connector") ?? <RefreshCw className="h-3.5 w-3.5" />}Update connector to {JOOMLA_CONNECTOR}</Button>}
          <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => simple("disconnect", () => disconnectSite(websiteId), "Disconnect this site? The plugin stays installed; you can connect again with its key.")}><Trash2 className="h-3.5 w-3.5" />Disconnect</Button>
          <span className="ml-auto flex items-center gap-1 text-[0.75rem] text-ink-muted"><Plug className="h-3.5 w-3.5" />{connector.site_url.replace(/^https?:\/\//, "")}</span>
        </div>
      )}

      {runs.length > 0 && (
        <ul className="divide-y divide-line rounded-xl ring-1 ring-line">
          {runs.slice(0, 8).map((r) => (
            <li key={r.id} className="flex flex-wrap items-baseline gap-x-3 px-3 py-2 text-[0.8125rem]">
              <span className={`min-w-0 flex-1 basis-56 ${r.ok ? "text-ink" : "font-medium text-rose-800"}`}>{r.summary ?? r.action}</span>
              <span className="text-[0.75rem] text-ink-muted">{r.when}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
