import { deflateRawSync } from "node:zlib";

/**
 * A site design as files: checks on paths and the Joomla manifest, and a small ZIP writer so the site can download the
 * design as one package. Pure (no network, no database).
 */
export const TEXT_EXT = ["php", "xml", "css", "js", "svg", "html", "ini", "json", "txt", "md"] as const;
export const IMAGE_MIME: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/svg+xml": "svg", "font/woff2": "woff2", "font/woff": "woff", "image/x-icon": "ico" };
export const MAX_TEXT_FILE = 400_000;
export const MAX_ASSET = 4_000_000;
export const MAX_TOTAL = 30_000_000;

/** A safe path inside the design: forward slashes, no dots-only parts, simple names. */
export function cleanPath(p: unknown): string {
  const s = String(p ?? "").trim().replace(/\\/g, "/").replace(/^\/+/, "");
  if (!s || s.length > 160 || !/^[A-Za-z0-9._\/-]+$/.test(s)) throw new Error(`"${String(p).slice(0, 80)}" is not a usable file path. Use letters, numbers, dots, dashes and slashes.`);
  const parts = s.split("/");
  if (parts.some((x) => !x || x === "." || x === ".." || x.startsWith("."))) throw new Error(`"${s}" is not a usable file path.`);
  return s;
}
export const extOf = (p: string) => (p.includes(".") ? p.slice(p.lastIndexOf(".") + 1).toLowerCase() : "");
export const isTextPath = (p: string) => (TEXT_EXT as readonly string[]).includes(extOf(p));

/** What's wrong with a Joomla site design, in plain words. Empty when it can be installed. */
export function joomlaDesignProblems(name: string, paths: string[], manifest: string | undefined): string[] {
  const out: string[] = [];
  if (!manifest) return ["templateDetails.xml is missing. Every Joomla design needs it at the top level."];
  if (!/<extension[^>]*type="template"[^>]*client="site"/.test(manifest)) out.push('templateDetails.xml must open with <extension type="template" client="site" method="upgrade">.');
  const n = manifest.match(/<name>([^<]*)<\/name>/)?.[1]?.trim();
  if (n !== name) out.push(`<name> in templateDetails.xml must be exactly "${name}" (it is "${n ?? ""}").`);
  if (!paths.includes("index.php")) out.push("index.php is missing.");
  const listed = new Set<string>();
  for (const m of manifest.matchAll(/<(filename|folder)>([^<]+)<\/\1>/g)) listed.add(m[2].trim().replace(/\/+$/, ""));
  const tops = new Set(paths.map((p) => p.split("/")[0]));
  const missing = [...tops].filter((t) => !listed.has(t));
  if (missing.length) out.push(`templateDetails.xml doesn't list ${missing.join(", ")} in <files>. Joomla only copies what is listed, so add a <filename> or <folder> line for each.`);
  return out;
}

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** A ZIP file of the given entries (text is compressed; images and fonts are stored as they are). */
export function makeZip(entries: { path: string; data: Buffer }[]): Buffer {
  const local: Buffer[] = [], central: Buffer[] = [];
  let offset = 0;
  for (const e of entries) {
    const name = Buffer.from(e.path, "utf8");
    const packed = /\.(jpe?g|png|webp|gif|woff2?|ico)$/i.test(e.path) ? null : deflateRawSync(e.data, { level: 9 });
    const body = packed && packed.length < e.data.length ? packed : e.data;
    const method = body === e.data ? 0 : 8;
    const crc = crc32(e.data);
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(method, 8); h.writeUInt16LE(0, 10); h.writeUInt16LE(0x21, 12);
    h.writeUInt32LE(crc, 14); h.writeUInt32LE(body.length, 18); h.writeUInt32LE(e.data.length, 22); h.writeUInt16LE(name.length, 26); h.writeUInt16LE(0, 28);
    local.push(h, name, body);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(method, 10); c.writeUInt16LE(0, 12); c.writeUInt16LE(0x21, 14);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(body.length, 20); c.writeUInt32LE(e.data.length, 24); c.writeUInt16LE(name.length, 28);
    c.writeUInt32LE(0, 30); c.writeUInt32LE(0, 34); c.writeUInt32LE(0, 38); c.writeUInt32LE(offset, 42);
    central.push(c, name);
    offset += 30 + name.length + body.length;
  }
  const cd = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, cd, end]);
}
