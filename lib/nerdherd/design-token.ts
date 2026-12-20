import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * The address a site downloads its design from carries a short-lived token signed with that site's own connection key,
 * so only the site it was made for (during an install) can fetch the package.
 */
const sign = (key: string, body: string) => createHmac("sha256", key).update(body).digest("hex");
export function designToken(designId: string, version: number, key: string, ttlSeconds = 900) {
  const body = `${designId}.${version}.${Math.floor(Date.now() / 1000) + ttlSeconds}`;
  return `${body}.${sign(key, body)}`;
}
export function readDesignToken(token: string): { designId: string; version: number; exp: number; sig: string; body: string } | null {
  const m = /^([0-9a-f-]{36})\.(\d{1,9})\.(\d{9,11})\.([0-9a-f]{64})$/i.exec(token);
  return m ? { designId: m[1], version: Number(m[2]), exp: Number(m[3]), sig: m[4], body: `${m[1]}.${m[2]}.${m[3]}` } : null;
}
export function designTokenValid(t: NonNullable<ReturnType<typeof readDesignToken>>, key: string) {
  if (t.exp < Math.floor(Date.now() / 1000)) return false;
  const a = Buffer.from(t.sig, "hex"), b = Buffer.from(sign(key, t.body), "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
