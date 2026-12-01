/**
 * 3D models in the browser (pure): read STL (binary or text) and 3MF files into one triangle list, and measure them.
 * 3MF is a zip; its entries are unpacked with the browser's own DecompressionStream (no extra libraries).
 */
export interface Mesh { positions: Float32Array; triangles: number; min: [number, number, number]; max: [number, number, number]; volumeMm3: number; colours: number }

function finish(pos: number[], colours = 1): Mesh {
  const positions = new Float32Array(pos);
  const min: [number, number, number] = [Infinity, Infinity, Infinity], max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) { const v = positions[i + k]; if (v < min[k]) min[k] = v; if (v > max[k]) max[k] = v; }
  let vol = 0;   // signed volume of the closed mesh (divergence theorem)
  for (let i = 0; i < positions.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = positions.subarray(i, i + 9);
    vol += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6;
  }
  return { positions, triangles: positions.length / 9, min, max, volumeMm3: Math.abs(vol), colours };
}

export function parseStl(buf: ArrayBuffer): Mesh {
  const dv = new DataView(buf);
  if (buf.byteLength >= 84) {
    const n = dv.getUint32(80, true);
    if (84 + n * 50 === buf.byteLength) {
      const pos: number[] = new Array(n * 9);
      for (let t = 0; t < n; t++) { const o = 84 + t * 50 + 12; for (let k = 0; k < 9; k++) pos[t * 9 + k] = dv.getFloat32(o + k * 4, true); }
      return finish(pos);
    }
  }
  const text = new TextDecoder().decode(buf);
  if (!/^\s*solid/i.test(text) || !/vertex/i.test(text)) throw new Error("That doesn't look like an STL file.");
  const pos: number[] = [];
  const re = /vertex\s+([-+\d.eE]+)\s+([-+\d.eE]+)\s+([-+\d.eE]+)/g;
  for (let m; (m = re.exec(text)); ) pos.push(Number(m[1]), Number(m[2]), Number(m[3]));
  if (!pos.length || pos.length % 9) throw new Error("That STL file looks damaged.");
  return finish(pos);
}

/** The files inside a zip (stored or deflated entries). */
export async function unzip(buf: ArrayBuffer): Promise<Map<string, Uint8Array>> {
  const dv = new DataView(buf), u8 = new Uint8Array(buf), out = new Map<string, Uint8Array>();
  let eocd = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error("That 3MF file looks damaged.");
  let p = dv.getUint32(eocd + 16, true);
  const count = dv.getUint16(eocd + 10, true);
  for (let e = 0; e < count; e++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), local = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nlen));
    const lstart = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
    const data = u8.subarray(lstart, lstart + csize);
    if (method === 0) out.set(name, data);
    else if (method === 8) out.set(name, new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer()));
    p += 46 + nlen + xlen + clen;
  }
  return out;
}

export async function parse3mf(buf: ArrayBuffer): Promise<Mesh> {
  const files = await unzip(buf);
  const pos: number[] = [];
  const colourSet = new Set<string>();
  for (const [name, data] of files) {
    if (!/\.model$/i.test(name)) continue;
    const xml = new TextDecoder().decode(data);
    for (const obj of xml.split(/<object\b/).slice(1)) {
      const verts: number[] = [];
      for (const m of obj.matchAll(/<vertex\b[^>]*\bx="([-+\d.eE]+)"[^>]*\by="([-+\d.eE]+)"[^>]*\bz="([-+\d.eE]+)"/g)) verts.push(Number(m[1]), Number(m[2]), Number(m[3]));
      for (const m of obj.matchAll(/<triangle\b([^>]*)\/?>/g)) {
        const a = /\bv1="(\d+)"/.exec(m[1]), b = /\bv2="(\d+)"/.exec(m[1]), c = /\bv3="(\d+)"/.exec(m[1]);
        if (!a || !b || !c) continue;
        for (const v of [a, b, c]) { const k = Number(v[1]) * 3; pos.push(verts[k], verts[k + 1], verts[k + 2]); }
        const paint = /\b(?:paint_color|pid|slic3rpe:mmu_segmentation)="([^"]+)"/.exec(m[1]); if (paint) colourSet.add(paint[1]);
      }
    }
    for (const m of xml.matchAll(/<(?:m:)?(?:base|color)\b[^>]*\b(?:displaycolor|color)="(#[0-9a-fA-F]{6,8})"/g)) colourSet.add(m[1].toLowerCase());
  }
  if (!pos.length) throw new Error("No model found in that 3MF file.");
  return finish(pos, Math.max(1, Math.min(colourSet.size || 1, 16)));
}

export async function readModel(f: File): Promise<Mesh> {
  const buf = await f.arrayBuffer();
  if (/\.stl$/i.test(f.name)) return parseStl(buf);
  if (/\.3mf$/i.test(f.name)) return parse3mf(buf);
  throw new Error("Please upload an STL or 3MF file.");
}

export const sizeOf = (m: Mesh) => ({ x: +(m.max[0] - m.min[0]).toFixed(1), y: +(m.max[1] - m.min[1]).toFixed(1), z: +(m.max[2] - m.min[2]).toFixed(1) });
export const fitsBed = (m: Mesh, bed: [number, number, number]) => { const s = sizeOf(m); const a = [s.x, s.y].sort((p, q) => p - q), b = [bed[0], bed[1]].sort((p, q) => p - q); return a[0] <= b[0] && a[1] <= b[1] && s.z <= bed[2]; };

export async function sha256(f: File): Promise<string> {
  const h = await crypto.subtle.digest("SHA-256", await f.arrayBuffer());
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
