/**
 * The road from a Joomla site's version to the newest Joomla. Joomla can only move up one major version at a time,
 * and only from the last release of its series: 3.10 → 4.4 → 5.4 → 6. Pure — no network.
 * Versions and PHP needs are from Joomla's releases and technical requirements (checked Dec 2026).
 */
export const JOOMLA_LATEST: Record<number, string> = { 3: "3.10.12", 4: "4.4.14", 5: "5.4.12", 6: "6.2.2" };
/** The oldest PHP each major version runs on. */
export const JOOMLA_PHP_MIN: Record<number, string> = { 3: "5.3.10", 4: "7.2.5", 5: "8.1.0", 6: "8.3.0" };
/** The newest PHP series Joomla 3.10 officially supports — a 3.x site usually needs a PHP change part-way through. */
export const JOOMLA3_PHP_MAX = "8.0";
export const JOOMLA_NEWEST_MAJOR = 6;
/** The newest Joomla connector (integrations/joomla). Keep in step with the plugin's version. */
export const JOOMLA_CONNECTOR = "1.4.0";

export type JoomlaStep = { from: string; target: string; major: boolean; phpMin: string; phpOk: boolean };

const parts = (v: string) => v.split(".").map((n) => parseInt(n, 10) || 0);
export function cmpVersion(a: string, b: string) {
  const x = parts(a), y = parts(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] ?? 0) - (y[i] ?? 0); if (d) return d < 0 ? -1 : 1; }
  return 0;
}

/** Every step from `current` to the newest Joomla, in order. `php` is the site's PHP now (each step says if that's enough). */
export function joomlaPath(current: string, php: string): JoomlaStep[] {
  let major = parts(current)[0];
  if (!JOOMLA_LATEST[major]) return [];
  const steps: JoomlaStep[] = [];
  let at = current;
  const add = (target: string, isMajor: boolean) => {
    const m = parts(target)[0];
    steps.push({ from: at, target, major: isMajor, phpMin: JOOMLA_PHP_MIN[m], phpOk: cmpVersion(php, JOOMLA_PHP_MIN[m]) >= 0 });
    at = target;
  };
  if (cmpVersion(current, JOOMLA_LATEST[major]) < 0) add(JOOMLA_LATEST[major], false);
  while (major < JOOMLA_NEWEST_MAJOR) { major++; add(JOOMLA_LATEST[major], true); }
  return steps;
}

/** Only a newer release of the same major version counts. */
export function autoTarget(current: string, offered: string | null | undefined) {
  if (!offered || !/^\d+\.\d+\.\d+$/.test(offered) || !/^\d+\.\d+\.\d+/.test(current)) return null;
  if (parseInt(offered, 10) !== parseInt(current, 10)) return null;
  return cmpVersion(offered, current) > 0 ? offered : null;
}
