import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { smallOrderLine, type PackageRules, type SmallOrderRule } from "@/lib/pricing/engine";

/** The quote line that carries a package's small-order rate (see SmallOrderRule). It follows the number of serves. */
export interface SmallOrderDetails { kind: "small_order"; service_id: string }
export const isSmallOrder = (d: unknown): d is SmallOrderDetails => !!d && typeof d === "object" && (d as { kind?: unknown }).kind === "small_order";

/** The small-order rules on this business's packages, by the per-serve service they apply to. */
export async function smallOrderRules(db: SupabaseClient, orgId: string) {
  const { data } = await db.from("service_packages").select("rules").eq("organisation_id", orgId).eq("active", true);
  const out = new Map<string, { rule: SmallOrderRule; label: string }>();
  for (const p of (data ?? []) as { rules: PackageRules | null }[]) {
    const ps = p.rules?.per_serve;
    if (ps?.service_id && ps.small_order && !out.has(ps.service_id)) out.set(ps.service_id, { rule: ps.small_order, label: p.rules?.serves_label ?? "serves" });
  }
  return out;
}

/**
 * Bring the quote's small-order lines in line with its number of serves: added when a small order costs more than
 * the serves at the list price, its amount changed as the number changes, and taken off once the list price
 * reaches the minimum spend. Returns true when anything changed.
 */
export async function syncSmallOrder(db: SupabaseClient, orgId: string, quoteId: string): Promise<boolean> {
  const rules = await smallOrderRules(db, orgId);
  if (!rules.size) return false;
  const { data: rows, error } = await db.from("quote_items").select("id, section_id, position, quantity, unit_price, tax_rate, unit, service_id, details, is_optional")
    .eq("quote_id", quoteId).eq("organisation_id", orgId);
  if (error) throw new Error(`Couldn't check the small-order rate: ${error.message}`);
  type Row = { id: string; section_id: string; position: number; quantity: number; unit_price: number; tax_rate: number; unit: string | null; service_id: string | null; details: unknown; is_optional: boolean };
  const items = (rows ?? []) as Row[];
  let changed = false;
  for (const [serviceId, { rule, label }] of rules) {
    const cups = items.filter((i) => i.service_id === serviceId && !i.is_optional);
    const existing = items.filter((i) => isSmallOrder(i.details) && (i.details as SmallOrderDetails).service_id === serviceId);
    if (!cups.length && !existing.length) continue;
    const serves = cups.reduce((a, i) => a + Number(i.quantity), 0);
    const { data: svc } = await db.from("services").select("unit_price, tax_rate").eq("id", serviceId).eq("organisation_id", orgId).maybeSingle();
    const list = Number(svc?.unit_price ?? cups[0]?.unit_price ?? 0);
    const line = cups.length ? smallOrderLine(serves, rule, list, label) : null;
    if (!line) {
      if (existing.length) {
        const { error: dErr } = await db.from("quote_items").delete().in("id", existing.map((e) => e.id)).eq("organisation_id", orgId);
        if (dErr) throw new Error(`Couldn't update the small-order rate: ${dErr.message}`);
        changed = true;
      }
      continue;
    }
    const [keep, ...extra] = existing;
    if (extra.length) await db.from("quote_items").delete().in("id", extra.map((e) => e.id)).eq("organisation_id", orgId);
    if (keep) {
      if (Number(keep.quantity) !== line.quantity || Math.abs(Number(keep.unit_price) - line.unit_price) > 0.004) {
        const { error: uErr } = await db.from("quote_items").update({ quantity: line.quantity, unit_price: line.unit_price, unit: null, name: line.name, description: line.description }).eq("id", keep.id).eq("organisation_id", orgId);
        if (uErr) throw new Error(`Couldn't update the small-order rate: ${uErr.message}`);
        changed = true;
      }
      continue;
    }
    // New: straight after the drinks line, in its section
    const cup = cups[0];
    const after = items.filter((i) => i.section_id === cup.section_id && i.position > cup.position);
    for (const a of after) await db.from("quote_items").update({ position: a.position + 1 }).eq("id", a.id).eq("organisation_id", orgId);
    const { error: iErr } = await db.from("quote_items").insert({
      organisation_id: orgId, quote_id: quoteId, section_id: cup.section_id, position: cup.position + 1, service_id: null,
      name: line.name, description: line.description, quantity: line.quantity, unit: null, unit_price: line.unit_price,
      tax_rate: Number(svc?.tax_rate ?? cup.tax_rate), details: { kind: "small_order", service_id: serviceId } satisfies SmallOrderDetails,
    });
    if (iErr) throw new Error(`Couldn't add the small-order rate: ${iErr.message}`);
    changed = true;
  }
  return changed;
}
