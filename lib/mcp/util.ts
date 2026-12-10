/** Small helpers shared by the MCP connector's tools (no server-only imports, so they can be unit tested). */

export type Args = Record<string, unknown>;

export function str(v: unknown, max = 500): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  return s ? s.slice(0, max) : null;
}

export function int(v: unknown, def: number, min: number, max: number): number {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  if (!Number.isFinite(n)) return def;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

export function bool(v: unknown): boolean {
  return v === true || v === "true";
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function uuid(v: unknown, what: string): string {
  const s = typeof v === "string" ? v.trim() : "";
  if (!UUID.test(s)) throw new Error(`${what} must be an EventureOS id (a UUID like 3f2b…). Use a list or search tool to find it.`);
  return s;
}
export function optUuid(v: unknown, what: string): string | null {
  if (v === undefined || v === null || v === "") return null;
  return uuid(v, what);
}

/** YYYY-MM-DD or a full ISO date-time. */
export function date(v: unknown, what: string): string | null {
  const s = str(v, 40);
  if (!s) return null;
  if (!/^\d{4}-\d{2}-\d{2}([T ][0-9:.]+(Z|[+-]\d{2}:?\d{2})?)?$/.test(s) || Number.isNaN(Date.parse(s))) {
    throw new Error(`${what} must be a date like 2026-12-24 (or an ISO date-time).`);
  }
  return s;
}

export function oneOf<T extends string>(v: unknown, allowed: readonly T[], what: string): T | null {
  const s = str(v, 60);
  if (!s) return null;
  if (!(allowed as readonly string[]).includes(s)) throw new Error(`${what} must be one of: ${allowed.join(", ")}.`);
  return s as T;
}

/** Text for a PostgREST or()/ilike filter: drop the characters that have meaning in the filter syntax. */
export function searchTerm(v: unknown): string | null {
  const s = str(v, 120);
  if (!s) return null;
  const clean = s.replace(/[,()*%\\"]/g, " ").replace(/\s+/g, " ").trim();
  return clean || null;
}

export function clip(s: unknown, max: number): string | null {
  if (typeof s !== "string") return null;
  return s.length > max ? `${s.slice(0, max)}… [${s.length - max} more characters]` : s;
}

/** Today's date (YYYY-MM-DD) in a business's time zone. */
export function todayIn(tz: string, offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: tz || "Australia/Sydney", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

/** A plain column name — protects browse_records from anything that isn't one. */
export function ident(v: unknown, what: string): string {
  const s = typeof v === "string" ? v.trim() : "";
  if (!/^[a-z_][a-z0-9_]{0,62}$/.test(s)) throw new Error(`${what} "${String(v)}" isn't a valid column name.`);
  return s;
}

/** A date (YYYY-MM-DD) at 9am in the business's time zone, or an ISO time unchanged. */
export function atNine(d: string, tz: string): string {
  if (d.length !== 10) return d;
  const probe = new Date(`${d}T09:00:00Z`);
  const name = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "longOffset" }).formatToParts(probe).find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  const off = name === "GMT" ? "+00:00" : name.replace("GMT", "");
  return `${d}T09:00:00${off}`;
}
