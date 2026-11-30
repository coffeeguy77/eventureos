"use server";

import { revalidatePath } from "next/cache";
import { canManage, requireOrg } from "@/lib/context";
import { actorName, logActivity } from "@/lib/activity";
import { cleanEquipment, isIsoDate } from "@/lib/wholesale/contracts";

/** Supply agreements for wholesale customers — the office side. The customer sees them in their ordering portal. */
type R<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
const UUID = /^[0-9a-f-]{36}$/i;
const err = (e: unknown) => (e instanceof Error ? e.message : String(e));
const MISSING = (m: string) => (/wholesale_contracts|does not exist/i.test(m) ? "Run the database update 0127_wholesale_contracts.sql first." : m);
const txt = (v: unknown, max: number) => { const s = String(v ?? "").trim().slice(0, max); return s || null; };
const num = (v: unknown) => { if (v === null || v === undefined || String(v).trim() === "") return null; const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null; };

async function manager() {
  const ctx = await requireOrg();
  if (!canManage(ctx.role)) throw new Error("Only owners and managers can change contracts.");
  return ctx;
}
const done = (customerId?: string) => { revalidatePath("/wholesale/contracts"); if (customerId) revalidatePath(`/wholesale/customers/${customerId}`); };

export interface ContractInput {
  id?: string | null; customer_id: string; title: string; status: "draft" | "active" | "ended";
  start_date?: string | null; end_date?: string | null; term_months: number; auto_renew: boolean; notice_days: number;
  contact_name?: string | null; contact_email?: string | null; signed: boolean; signed_on?: string | null; signed_by?: string | null;
  price_per_kg?: number | string | null; price_note?: string | null; minimum_kg_month?: number | string | null;
  equipment: unknown; visible_to_customer: boolean; notes?: string | null;
}

export async function saveContract(i: ContractInput): Promise<R<{ id: string }>> {
  try {
    const { supabase, org, user, profile } = await manager();
    if (!UUID.test(i.customer_id)) throw new Error("Pick a customer.");
    const { data: cust } = await supabase.from("wholesale_customers").select("id, name").eq("id", i.customer_id).eq("organisation_id", org.id).maybeSingle();
    if (!cust) throw new Error("That customer wasn't found.");
    const start = i.start_date && isIsoDate(i.start_date) ? i.start_date : null;
    const end = i.end_date && isIsoDate(i.end_date) ? i.end_date : null;
    if (start && end && end <= start) throw new Error("The end date must be after the start date.");
    const email = txt(i.contact_email, 200)?.toLowerCase() ?? null;
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("The contact email doesn't look right.");
    const row = {
      organisation_id: org.id, customer_id: i.customer_id, title: txt(i.title, 160) ?? "Wholesale Coffee Supply Agreement",
      status: ["draft", "active", "ended"].includes(i.status) ? i.status : "active",
      start_date: start, end_date: end,
      term_months: Math.min(120, Math.max(1, Math.round(Number(i.term_months) || 24))), auto_renew: !!i.auto_renew,
      notice_days: Math.min(365, Math.max(0, Math.round(Number(i.notice_days) || 0))),
      contact_name: txt(i.contact_name, 120), contact_email: email,
      signed: !!i.signed, signed_on: i.signed && i.signed_on && isIsoDate(i.signed_on) ? i.signed_on : null, signed_by: i.signed ? txt(i.signed_by, 120) : null,
      price_per_kg: num(i.price_per_kg), price_note: txt(i.price_note, 1000), minimum_kg_month: num(i.minimum_kg_month),
      equipment: cleanEquipment(i.equipment), visible_to_customer: !!i.visible_to_customer, notes: txt(i.notes, 4000),
      updated_at: new Date().toISOString(),
    };
    let id = i.id ?? null;
    if (id) {
      if (!UUID.test(id)) throw new Error("Refresh and try again.");
      const { error } = await supabase.from("wholesale_contracts").update(row).eq("id", id).eq("organisation_id", org.id);
      if (error) throw new Error(MISSING(error.message));
    } else {
      const { data, error } = await supabase.from("wholesale_contracts").insert(row).select("id").single();
      if (error) throw new Error(MISSING(error.message));
      id = data.id as string;
      await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "wholesale.contract_added", entityType: "wholesale_customer", entityId: i.customer_id, summary: `${actorName(profile)} added a supply agreement for ${cust.name}` });
    }
    done(i.customer_id); return { ok: true, data: { id: id! } };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** After the browser has uploaded the file to documents/<org>/contracts/… — record it on the contract. */
export async function setContractDocument(id: string, path: string | null, name: string | null): Promise<R> {
  try {
    const { supabase, org } = await manager();
    if (!UUID.test(id)) throw new Error("Refresh and try again.");
    if (path && !path.startsWith(`${org.id}/contracts/`)) throw new Error("That file isn't in this business's contracts folder.");
    const { data: old } = await supabase.from("wholesale_contracts").select("customer_id, document_path").eq("id", id).eq("organisation_id", org.id).maybeSingle();
    if (!old) throw new Error("That contract wasn't found.");
    const { error } = await supabase.from("wholesale_contracts").update({ document_path: path, document_name: path ? txt(name, 200) : null, updated_at: new Date().toISOString() }).eq("id", id).eq("organisation_id", org.id);
    if (error) throw new Error(MISSING(error.message));
    if (old.document_path && old.document_path !== path) await supabase.storage.from("documents").remove([old.document_path]).catch(() => null);
    done(old.customer_id as string); return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}

export async function deleteContract(id: string): Promise<R> {
  try {
    const { supabase, org } = await manager();
    if (!UUID.test(id)) throw new Error("Refresh and try again.");
    const { data: old } = await supabase.from("wholesale_contracts").select("customer_id, document_path").eq("id", id).eq("organisation_id", org.id).maybeSingle();
    if (!old) throw new Error("That contract wasn't found.");
    const { error } = await supabase.from("wholesale_contracts").delete().eq("id", id).eq("organisation_id", org.id);
    if (error) throw new Error(MISSING(error.message));
    if (old.document_path) await supabase.storage.from("documents").remove([old.document_path as string]).catch(() => null);
    done(old.customer_id as string); return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Open the agreement file (office). */
export async function contractFileUrl(id: string): Promise<R<string>> {
  try {
    const { supabase, org } = await requireOrg();
    if (!UUID.test(id)) throw new Error("Refresh and try again.");
    const { data: c } = await supabase.from("wholesale_contracts").select("document_path, document_name").eq("id", id).eq("organisation_id", org.id).maybeSingle();
    if (!c?.document_path) throw new Error("No file attached.");
    const { data, error } = await supabase.storage.from("documents").createSignedUrl(c.document_path as string, 300, { download: (c.document_name as string) || undefined });
    if (error || !data) throw new Error("Couldn't open the file — try again.");
    return { ok: true, data: data.signedUrl };
  } catch (e) { return { ok: false, error: err(e) }; }
}
