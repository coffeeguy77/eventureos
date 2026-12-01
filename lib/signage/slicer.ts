import "server-only";
import { createServiceClient } from "@/lib/integrations/runtime";
import { signageOrg, loadMachines } from "./server";

/**
 * 3D printing (server): model uploads and slicing. Models are stored once per business by their SHA-256 fingerprint
 * (print-artwork/<org>/models/<hash>.<ext>). Slicing runs on the slicing service (Railway) — PrusaSlicer for the Prusa
 * MK4, OrcaSlicer with the Bambu Lab X1 Carbon profiles for the four-colour printer — and every result is kept, so the
 * same model and settings are never sliced twice and a quote can always be traced back to its slice.
 */
const HASH = /^[0-9a-f]{64}$/;
const slicerEnv = () => ({ url: process.env.SIGNAGE_SLICER_URL?.trim().replace(/\/+$/, "") ?? "", key: process.env.SIGNAGE_SLICER_KEY?.trim() ?? "" });
export const slicerConfigured = () => { const e = slicerEnv(); return !!(e.url && e.key); };

export async function modelUpload(slug: string, i: { name?: unknown; size?: unknown; hash?: unknown; ext?: unknown; preview?: unknown }) {
  const so = await signageOrg(slug, i.preview === true);
  if (!so) throw new Error("Online quotes aren't available right now.");
  const hash = String(i.hash ?? ""), ext = String(i.ext ?? "").toLowerCase();
  if (!HASH.test(hash) || !["stl", "3mf"].includes(ext)) throw new Error("Please upload an STL or 3MF file.");
  if (!(Number(i.size) > 0) || Number(i.size) > 100 * 1024 * 1024) throw new Error("That model is over 100 MB — please send a smaller file.");
  const db = createServiceClient();
  const path = `${so.org.id}/models/${hash}.${ext}`;
  const { data: listed } = await db.storage.from("print-artwork").list(`${so.org.id}/models`, { search: `${hash}.${ext}`, limit: 1 });
  if (listed?.some((o) => o.name === `${hash}.${ext}`)) return { ok: true as const, path, token: null };
  const { data: s, error } = await db.storage.from("print-artwork").createSignedUploadUrl(path);
  if (error || !s) throw new Error("Couldn't get the upload ready — please try again.");
  return { ok: true as const, path, token: s.token };
}

export async function sliceModel(slug: string, i: Record<string, unknown>) {
  const so = await signageOrg(slug, i.preview === true);
  if (!so) throw new Error("Online quotes aren't available right now.");
  const hash = String(i.hash ?? ""), ext = String(i.ext ?? "").toLowerCase();
  if (!HASH.test(hash) || !["stl", "3mf"].includes(ext)) throw new Error("Please upload an STL or 3MF file.");
  const db = createServiceClient();
  const machines = await loadMachines(so.org.id, db);
  const m = machines.find((x) => x.slug === String(i.machine) && x.visible);
  if (!m) throw new Error("Choose a printer.");
  const mat = m.materials.find((x) => x.slug === String(i.material) && x.visible !== false);
  const q = m.qualities.find((x) => x.slug === String(i.quality));
  if (!mat || !q) throw new Error("Choose the material and quality.");
  const infill = Math.round(Number(i.infill));
  if (![10, 15, 20, 30, 50, 100].includes(infill)) throw new Error("Choose the infill.");
  const colours = Math.min(m.colours, Math.max(1, Math.round(Number(i.colours) || 1)));
  const path = `${so.org.id}/models/${hash}.${ext}`;
  const key = { organisation_id: so.org.id, file_hash: hash, machine_slug: m.slug, material: mat.slug, quality: q.slug, infill_pct: infill, colours };
  const { data: have } = await db.from("sg_slices").select("id, status, print_seconds, grams, size_mm, error").match(key).maybeSingle();
  if (have?.status === "done") return { ok: true as const, sliceId: have.id as string, print_seconds: have.print_seconds as number, grams: Number(have.grams), size_mm: have.size_mm };
  if (!slicerConfigured()) return { ok: false as const, error: "We'll work out the price from your model and confirm it (instant 3D pricing is being set up)." };
  const { data: signed } = await db.storage.from("print-artwork").createSignedUrl(path, 600);
  if (!signed?.signedUrl) throw new Error("We couldn't find your uploaded model — please upload it again.");
  const env = slicerEnv();
  let res: { ok?: boolean; print_seconds?: number; grams?: number; size_mm?: { x: number; y: number; z: number }; error?: string };
  try {
    const r = await fetch(`${env.url}/slice`, {
      method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${env.key}` }, signal: AbortSignal.timeout(110_000),
      body: JSON.stringify({ model_url: signed.signedUrl, ext, slicer: m.slicer, printer_profile: m.printer_profile, filament_profile: mat.filament_profile ?? null, material: mat.slug,
        process_profile: q.process_profile ?? null, layer_mm: q.layer_mm ?? null, infill_pct: infill, colours }),
    });
    res = await r.json();
  } catch { return { ok: false as const, error: "The slicer is busy — we'll confirm the price from your model." }; }
  if (!res.ok || !(Number(res.print_seconds) > 0) || !(Number(res.grams) > 0)) {
    await db.from("sg_slices").upsert({ ...key, file_path: path, status: "failed", error: String(res.error ?? "No result").slice(0, 500) }, { onConflict: "organisation_id,file_hash,machine_slug,material,quality,infill_pct,colours" });
    return { ok: false as const, error: res.error ? `The slicer couldn't price this model (${String(res.error).slice(0, 120)}) — we'll check it and confirm.` : "We'll check your model and confirm the price." };
  }
  const { data: row, error } = await db.from("sg_slices").upsert({ ...key, file_path: path, status: "done", print_seconds: Math.round(Number(res.print_seconds)), grams: Number(res.grams), size_mm: res.size_mm ?? null, error: null },
    { onConflict: "organisation_id,file_hash,machine_slug,material,quality,infill_pct,colours" }).select("id").single();
  if (error) throw new Error(error.message);
  return { ok: true as const, sliceId: row.id as string, print_seconds: Math.round(Number(res.print_seconds)), grams: Number(res.grams), size_mm: res.size_mm ?? null };
}
