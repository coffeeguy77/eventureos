"use server";

import { revalidatePath } from "next/cache";
import { canManage, requireOrg } from "@/lib/context";
import { actorName, logActivity } from "@/lib/activity";

/** 3D printers (office): slicer profiles, materials, qualities, build size; checking slicer results against real prints. */
type R<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
const UUID = /^[0-9a-f-]{36}$/i;
const err = (e: unknown) => (e instanceof Error ? e.message : String(e));
async function manager() {
  const ctx = await requireOrg();
  if (!canManage(ctx.role)) throw new Error("Only owners, admins and managers can change 3D printers.");
  return ctx;
}
const SLUG = /^[a-z0-9][a-z0-9-]{0,39}$/;

export interface MachineInput {
  name: string; printer_profile: string; colours: number; bed_x_mm: number; bed_y_mm: number; bed_z_mm: number; visible: boolean;
  materials: { slug: string; name: string; filament_profile?: string; visible?: boolean }[];
  qualities: { slug: string; name: string; process_profile?: string; layer_mm?: number }[];
}

export async function saveMachine(id: string, i: MachineInput): Promise<R> {
  try {
    const { supabase, org, user, profile } = await manager();
    if (!UUID.test(id)) throw new Error("Refresh and try again.");
    const name = String(i.name ?? "").trim().slice(0, 80), prof = String(i.printer_profile ?? "").trim().slice(0, 160);
    if (name.length < 2) throw new Error("Give the printer a name.");
    if (!prof) throw new Error("Enter the slicer's printer profile name.");
    const n = (v: unknown, lo: number, hi: number) => { const x = Math.round(Number(v)); if (!(x >= lo && x <= hi)) throw new Error(`Enter a number from ${lo} to ${hi}.`); return x; };
    const materials = (Array.isArray(i.materials) ? i.materials : []).slice(0, 20).map((m) => {
      const slug = String(m.slug ?? "").trim().toLowerCase(); if (!SLUG.test(slug)) throw new Error(`"${m.slug}" — use lowercase letters for material codes, e.g. petg`);
      return { slug, name: String(m.name ?? slug).trim().slice(0, 60) || slug, filament_profile: String(m.filament_profile ?? "").trim().slice(0, 160) || undefined, visible: m.visible !== false };
    });
    const qualities = (Array.isArray(i.qualities) ? i.qualities : []).slice(0, 10).map((q) => {
      const slug = String(q.slug ?? "").trim().toLowerCase(); if (!SLUG.test(slug)) throw new Error(`"${q.slug}" — use lowercase letters for quality codes, e.g. fine`);
      const layer = Number(q.layer_mm); return { slug, name: String(q.name ?? slug).trim().slice(0, 60) || slug, process_profile: String(q.process_profile ?? "").trim().slice(0, 160) || undefined, ...(layer > 0 && layer < 1 ? { layer_mm: layer } : {}) };
    });
    if (!materials.length || !qualities.length) throw new Error("Add at least one material and one quality.");
    const { error } = await supabase.from("sg_machines").update({ name, printer_profile: prof, colours: n(i.colours, 1, 16), bed_x_mm: n(i.bed_x_mm, 50, 2000), bed_y_mm: n(i.bed_y_mm, 50, 2000), bed_z_mm: n(i.bed_z_mm, 50, 2000),
      visible: i.visible !== false, materials, qualities, updated_at: new Date().toISOString() }).eq("id", id).eq("organisation_id", org.id);
    if (error) throw new Error(error.message);
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "signage.machine_changed", entityType: "sg_machines", entityId: id, summary: `${actorName(profile)} updated 3D printer ${name}` });
    revalidatePath("/printing/machines");
    return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Record what a real print took, to check the slicer against reality. */
export async function recordActual(sliceId: string, hours: string, grams: string): Promise<R> {
  try {
    const { supabase, org } = await manager();
    if (!UUID.test(sliceId)) throw new Error("Refresh and try again.");
    const h = Number(hours), g = Number(grams);
    if (!(h > 0 && h < 1000) || !(g > 0 && g < 100000)) throw new Error("Enter the real print time in hours and the filament used in grams.");
    const { error } = await supabase.from("sg_slices").update({ actual_seconds: Math.round(h * 3600), actual_grams: g }).eq("id", sliceId).eq("organisation_id", org.id);
    if (error) throw new Error(error.message);
    revalidatePath("/printing/machines");
    return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Mark a printer's slicer results as checked against real prints (its quotes stop being estimates). */
export async function setValidated(id: string, validated: boolean): Promise<R> {
  try {
    const { supabase, org, user, profile } = await manager();
    if (!UUID.test(id)) throw new Error("Refresh and try again.");
    const { data: m } = await supabase.from("sg_machines").select("slug, name").eq("id", id).eq("organisation_id", org.id).maybeSingle();
    if (!m) throw new Error("That printer wasn't found.");
    if (validated) {
      const { count } = await supabase.from("sg_slices").select("id", { count: "exact", head: true }).eq("organisation_id", org.id).eq("machine_slug", m.slug).not("actual_seconds", "is", null);
      if ((count ?? 0) < 3) throw new Error("Record at least three real prints for this printer first, so the slicer can be checked against them.");
    }
    const { error } = await supabase.from("sg_machines").update({ validated, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) throw new Error(error.message);
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "signage.machine_validated", entityType: "sg_machines", entityId: id, summary: `${actorName(profile)} marked ${m.name}'s slicer results as ${validated ? "checked" : "not checked"}` });
    revalidatePath("/printing/machines");
    return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}
