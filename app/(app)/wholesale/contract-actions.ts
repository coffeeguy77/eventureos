"use server";

import { revalidatePath } from "next/cache";
import { canManage, requireOrg } from "@/lib/context";
import { actorName, logActivity } from "@/lib/activity";
import { headers } from "next/headers";
import { addMonths, cleanEquipment, isIsoDate, type ContractRow } from "@/lib/wholesale/contracts";
import { cleanSchedule, cleanSignatureInput, missingForSigning, readAgreementTemplate, DEFAULT_ROW_LABELS } from "@/lib/wholesale/agreement";
import { SIGN_COLS, agreementText, fullySigned } from "@/lib/wholesale/agreement-server";
import { todayIn } from "@/lib/wholesale/orders";

/** Supply agreements for wholesale customers — the office side. The customer sees them in their ordering portal. */
type R<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
const UUID = /^[0-9a-f-]{36}$/i;
const err = (e: unknown) => (e instanceof Error ? e.message : String(e));
const MISSING = (m: string) => (/schedule|signature|agreement_md|sent_at|guarantor/i.test(m) ? "Run the database update 0129_wholesale_contract_signing.sql first." : /wholesale_contracts|does not exist/i.test(m) ? "Run the database update 0127_wholesale_contracts.sql first." : m);
const txt = (v: unknown, max: number) => { const s = String(v ?? "").trim().slice(0, max); return s || null; };
const num = (v: unknown) => { if (v === null || v === undefined || String(v).trim() === "") return null; const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null; };

async function manager() {
  const ctx = await requireOrg();
  if (!canManage(ctx.role)) throw new Error("Only owners and managers can change contracts.");
  return ctx;
}
const done = (customerId?: string) => { revalidatePath("/wholesale/contracts"); if (customerId) revalidatePath(`/wholesale/customers/${customerId}`); };

export interface ContractInput {
  id?: string | null; customer_id: string; title: string; status: "draft" | "sent" | "active" | "ended";
  start_date?: string | null; end_date?: string | null; term_months: number; auto_renew: boolean; notice_days: number;
  contact_name?: string | null; contact_email?: string | null; signed: boolean; signed_on?: string | null; signed_by?: string | null;
  price_per_kg?: number | string | null; price_note?: string | null; minimum_kg_month?: number | string | null;
  equipment: unknown; visible_to_customer: boolean; notes?: string | null;
  schedule?: unknown; guarantor_required?: boolean;
}

export async function saveContract(i: ContractInput): Promise<R<{ id: string }>> {
  try {
    const { supabase, org, user, profile } = await manager();
    if (!UUID.test(i.customer_id)) throw new Error("Pick a customer.");
    const { data: cust } = await supabase.from("wholesale_customers").select("id, name").eq("id", i.customer_id).eq("organisation_id", org.id).maybeSingle();
    if (!cust) throw new Error("That customer wasn't found.");
    const start = i.start_date && isIsoDate(i.start_date) ? i.start_date : null;
    const termMonths = Math.min(120, Math.max(1, Math.round(Number(i.term_months) || 24)));
    // a new term's end follows from its start when it isn't typed
    const end = i.end_date && isIsoDate(i.end_date) ? i.end_date : start ? addMonths(start, termMonths) : null;
    if (start && end && end <= start) throw new Error("The end date must be after the start date.");
    const email = txt(i.contact_email, 200)?.toLowerCase() ?? null;
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("The contact email doesn't look right.");
    const row = {
      organisation_id: org.id, customer_id: i.customer_id, title: txt(i.title, 160) ?? "Wholesale Coffee Supply Agreement",
      status: ["draft", "sent", "active", "ended"].includes(i.status) ? i.status : "active",
      start_date: start, end_date: end,
      term_months: termMonths, auto_renew: !!i.auto_renew,
      notice_days: Math.min(365, Math.max(0, Math.round(Number(i.notice_days) || 0))),
      contact_name: txt(i.contact_name, 120), contact_email: email,
      signed: !!i.signed, signed_on: i.signed && i.signed_on && isIsoDate(i.signed_on) ? i.signed_on : null, signed_by: i.signed ? txt(i.signed_by, 120) : null,
      price_per_kg: num(i.price_per_kg), price_note: txt(i.price_note, 1000), minimum_kg_month: num(i.minimum_kg_month),
      equipment: cleanEquipment(i.equipment), visible_to_customer: !!i.visible_to_customer, notes: txt(i.notes, 4000),
      updated_at: new Date().toISOString(),
      ...(i.schedule !== undefined ? { schedule: cleanSchedule(i.schedule), guarantor_required: !!i.guarantor_required } : {}),
    };
    let id = i.id ?? null;
    if (id) {
      if (!UUID.test(id)) throw new Error("Refresh and try again.");
      const { data: cur } = await supabase.from("wholesale_contracts").select("agreement_md, status").eq("id", id).eq("organisation_id", org.id).maybeSingle();
      if (!cur) throw new Error("That contract wasn't found.");
      // Once anyone has signed, the agreement itself is locked — only notes, visibility and Active/Ended can change.
      const patch = cur.agreement_md
        ? { notes: row.notes, visible_to_customer: row.visible_to_customer, updated_at: row.updated_at, ...(["active", "ended"].includes(row.status) && cur.status !== "sent" ? { status: row.status } : {}) }
        : { ...row, status: cur.status === "sent" && row.status !== "draft" && row.status !== "ended" ? "sent" : row.status };
      const { error } = await supabase.from("wholesale_contracts").update(patch).eq("id", id).eq("organisation_id", org.id);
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


/* ---------------- Digital signing ---------------- */

async function loadForSigning(supabase: Awaited<ReturnType<typeof manager>>["supabase"], orgId: string, id: string) {
  if (!UUID.test(id)) throw new Error("Refresh and try again.");
  const { data, error } = await supabase.from("wholesale_contracts").select(SIGN_COLS).eq("id", id).eq("organisation_id", orgId).maybeSingle();
  if (error) throw new Error(MISSING(error.message));
  if (!data) throw new Error("That contract wasn't found.");
  return data as unknown as ContractRow;
}
async function requestMeta() {
  const h = await headers();
  return { ip: (h.get("x-forwarded-for") ?? "").split(",")[0].trim().slice(0, 64) || null, ua: (h.get("user-agent") ?? "").slice(0, 300) || null };
}

/** Check the Schedule is complete, then share it with the customer to sign in their portal. */
export async function sendForSigning(id: string): Promise<R> {
  try {
    const { supabase, org, user, profile } = await manager();
    const c = await loadForSigning(supabase, org.id, id);
    if (c.customer_signature) throw new Error("The customer has already signed this agreement.");
    if (c.status === "ended") throw new Error("This agreement has ended.");
    const t = readAgreementTemplate(org.settings);
    const miss = missingForSigning({ title: c.title, start_date: c.start_date, term_months: c.term_months, auto_renew: c.auto_renew, notice_days: c.notice_days, schedule: cleanSchedule(c.schedule), equipment: Array.isArray(c.equipment) ? c.equipment : [], guarantor_required: !!c.guarantor_required }, t);
    if (miss.length) throw new Error(`Fill these in first: ${miss.join("; ")}.`);
    const { error } = await supabase.from("wholesale_contracts").update({ status: "sent", visible_to_customer: true, sent_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", id).eq("organisation_id", org.id);
    if (error) throw new Error(MISSING(error.message));
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "wholesale.contract_sent", entityType: "wholesale_customer", entityId: c.customer_id, summary: `${actorName(profile)} shared "${c.title}" with the customer to sign` });
    done(c.customer_id); revalidatePath(`/wholesale/contracts/${id}`); return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Take it back to a draft (only before the customer signs). Clears your signature and unlocks the wording. */
export async function withdrawSigning(id: string): Promise<R> {
  try {
    const { supabase, org } = await manager();
    const c = await loadForSigning(supabase, org.id, id);
    if (c.customer_signature) throw new Error("The customer has signed — it can't be taken back now.");
    const { error } = await supabase.from("wholesale_contracts").update({ status: "draft", sent_at: null, supplier_signature: null, guarantor_signature: null, agreement_md: null, agreement_hash: null, updated_at: new Date().toISOString() }).eq("id", id).eq("organisation_id", org.id);
    if (error) throw new Error(MISSING(error.message));
    done(c.customer_id); revalidatePath(`/wholesale/contracts/${id}`); return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** The business signs (countersigns) — drawn or typed. `hash` is the text the signer was shown. */
export async function signAsSupplier(id: string, input: unknown, hash: string): Promise<R> {
  try {
    const { supabase, org, user, profile } = await manager();
    const c = await loadForSigning(supabase, org.id, id);
    if (c.supplier_signature) throw new Error("This has already been signed for the business.");
    if (c.status === "ended") throw new Error("This agreement has ended.");
    const sig = cleanSignatureInput(input);
    if (typeof sig === "string") throw new Error(sig);
    const a = agreementText(c, org.settings, org.name);
    if (a.hash !== hash) throw new Error("The agreement changed while you were reading it — refresh and check it again before signing.");
    const signature = { ...sig, at: new Date().toISOString(), ...(await requestMeta()), hash: a.hash };
    const next = { ...c, supplier_signature: signature };
    const finished = fullySigned(next);
    const today = todayIn(org.timezone);
    const { error } = await supabase.from("wholesale_contracts").update({
      supplier_signature: signature, agreement_md: a.md, agreement_hash: a.hash, updated_at: new Date().toISOString(),
      ...(finished ? { status: "active", signed: true, signed_on: today, signed_by: c.customer_signature!.name } : {}),
    }).eq("id", id).eq("organisation_id", org.id);
    if (error) throw new Error(MISSING(error.message));
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "wholesale.contract_signed", entityType: "wholesale_customer", entityId: c.customer_id, summary: `${actorName(profile)} signed "${c.title}" for ${org.name} (as ${sig.name})${finished ? " — now fully signed" : ""}` });
    done(c.customer_id); revalidatePath(`/wholesale/contracts/${id}`); return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Remove the business's signature (only before the customer signs). */
export async function clearSupplierSignature(id: string): Promise<R> {
  try {
    const { supabase, org } = await manager();
    const c = await loadForSigning(supabase, org.id, id);
    if (c.customer_signature) throw new Error("The customer has signed — signatures can't be changed now.");
    const unfreeze = !c.guarantor_signature;
    const { error } = await supabase.from("wholesale_contracts").update({ supplier_signature: null, ...(unfreeze ? { agreement_md: null, agreement_hash: null } : {}), updated_at: new Date().toISOString() }).eq("id", id).eq("organisation_id", org.id);
    if (error) throw new Error(MISSING(error.message));
    done(c.customer_id); revalidatePath(`/wholesale/contracts/${id}`); return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** The business's standard agreement wording (Wholesale → Settings). */
export async function saveAgreementTemplate(input: { intro_md: string; terms_md: string; row_labels: string }): Promise<R> {
  try {
    const { supabase, org, user, profile } = await manager();
    const { data: o } = await supabase.from("organisations").select("settings").eq("id", org.id).single();
    const settings = (o?.settings ?? {}) as Record<string, unknown>;
    const prev = (settings.wholesale ?? {}) as Record<string, unknown>;
    const labels = String(input.row_labels ?? "").split("\n").map((x) => x.trim().slice(0, 120)).filter(Boolean).slice(0, 40);
    const agreement = { intro_md: String(input.intro_md ?? "").replace(/\r\n?/g, "\n").slice(0, 4000), terms_md: String(input.terms_md ?? "").replace(/\r\n?/g, "\n").slice(0, 80000), row_labels: labels.length ? labels : DEFAULT_ROW_LABELS };
    const { error } = await supabase.from("organisations").update({ settings: { ...settings, wholesale: { ...prev, agreement } } }).eq("id", org.id);
    if (error) throw new Error(error.message);
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "settings.updated", entityType: "organisation", entityId: org.id, summary: `${actorName(profile)} updated the standard supply agreement wording` });
    revalidatePath("/wholesale/settings"); return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}
