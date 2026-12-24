"use server";

import { revalidatePath } from "next/cache";
import { requireOrg, canManage } from "@/lib/context";
import { actorName, logActivity } from "@/lib/activity";
import { errMessage, logIntegration } from "@/lib/integrations/runtime";
import { DETAIL_LABEL, type DetailField, type DetailUpdate } from "@/lib/customers/detail-change";
import { buildContext } from "@/lib/integrations/sync-runner";
import { xeroGet } from "@/lib/integrations/xero";
import { applyContactFill, planContactFill, type ContactNow, type CustomerNow, type XeroContactFull } from "@/lib/integrations/xero-contact-details";

export type FormState = { error?: string } | undefined;

const str = (v: FormDataEntryValue | null) => String(v ?? "").trim() || null;
const list = (v: FormDataEntryValue | null) =>
  [...new Set(String(v ?? "").split(/\n|,/).map((x) => x.trim()).filter(Boolean))];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function refresh(customerId: string) {
  revalidatePath(`/clients/${customerId}`);
  revalidatePath("/clients");
  revalidatePath("/accounts", "layout");
}

type Kind = "text" | "long" | "list" | "kind";
const FIELDS: [col: string, label: string, kind: Kind][] = [
  ["name", "name", "text"], ["company", "company", "text"], ["kind", "type", "kind"], ["email", "email", "text"],
  ["phone", "phone", "text"], ["address", "address", "text"], ["tags", "tags", "list"], ["notes", "notes", "long"],
];

/** Edit a customer's details. Every changed field is written to the audit trail as a before → after diff. */
export async function updateCustomerDetails(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  const { supabase, org, user, profile } = await requireOrg();
  const { data: before, error: e1 } = await supabase.from("customers").select("*").eq("id", id).eq("organisation_id", org.id).maybeSingle();
  if (e1) return { error: `Couldn't load the client: ${e1.message}` };
  if (!before) return { error: "This client no longer exists." };

  const patch: Record<string, unknown> = {};
  const changes: Record<string, [unknown, unknown]> = {};
  for (const [col, label, kind] of FIELDS) {
    if (!form.has(col)) continue;
    const raw = form.get(col);
    let next: unknown = kind === "list" ? list(raw) : str(raw);
    if (col === "email" && next) next = String(next).toLowerCase();
    const prev: unknown = before[col];
    const same = kind === "list" ? JSON.stringify(prev ?? []) === JSON.stringify(next) : String(prev ?? "") === String(next ?? "");
    if (same) continue;
    patch[col] = next;
    const show = (v: unknown) =>
      kind === "list" ? ((v as string[] | null) ?? []).join(", ") || null
        : kind === "long" ? (v ? "updated" : null)
        : kind === "kind" ? (v === "company" ? "Company" : "Individual")
        : v;
    changes[label] = [show(prev), show(next)];
  }
  // ABN (once the column exists — migration 0083)
  if ("abn" in before && form.has("abn")) {
    const abn = String(form.get("abn") ?? "").replace(/\s+/g, "") || null;
    if (abn && !/^\d{11}$/.test(abn)) return { error: "An ABN is 11 digits." };
    if ((before.abn ?? null) !== abn) { patch.abn = abn; changes.ABN = [before.abn ?? null, abn]; }
  }
  // Making a person a company: the company becomes the client's name, and the person stays on as its contact
  const toCompany = patch.kind === "company" && before.kind !== "company";
  const company = String(patch.company ?? before.company ?? "").trim();
  if (toCompany) {
    if (!company) return { error: "Add the company name to make this a company." };
    if (String(patch.name ?? before.name) === String(before.name)) { patch.name = company; changes.name = [before.name, company]; }
  }
  if ("name" in patch && !patch.name) return { error: "A client needs a name." };
  if (patch.kind && !["individual", "company"].includes(String(patch.kind))) return { error: "Choose individual or company." };
  if (patch.email && !EMAIL_RE.test(String(patch.email))) return { error: "That email address doesn't look right." };
  if (Object.keys(patch).length === 0) return undefined;

  const { error } = await supabase.from("customers").update(patch).eq("id", id).eq("organisation_id", org.id);
  if (error) return { error: `Couldn't save: ${error.message}` };

  if (toCompany && before.email) {
    // keep the person: add them as a contact if they aren't one already
    const { data: has } = await supabase.from("contacts").select("id").eq("organisation_id", org.id).eq("customer_id", id).ilike("email", String(before.email)).limit(1);
    if (!has?.length) {
      const [first, ...rest] = String(before.name).trim().split(/\s+/);
      const { count } = await supabase.from("contacts").select("id", { count: "exact", head: true }).eq("organisation_id", org.id).eq("customer_id", id);
      await supabase.from("contacts").insert({ organisation_id: org.id, customer_id: id, first_name: first, last_name: rest.join(" ") || null, email: before.email, phone: before.phone, is_primary: !count, created_by: user.id });
    }
  }

  const summary = Object.entries(changes)
    .map(([k, [a, b]]) => (a === "updated" || b === "updated" ? `updated ${k}` : `changed ${k} ${a ?? "—"} → ${b ?? "—"}`))
    .join(", ");
  await logActivity(supabase, {
    orgId: org.id, actorId: user.id, action: "customer.updated", entityType: "customer", entityId: id, customerId: id,
    summary: `${actorName(profile)} ${summary} on ${String(patch.name ?? before.name)}`, changes,
  });
  refresh(id);

  // Keep the Xero contact in step (name, email, ABN, phone)
  const xeroFields = ["name", "company", "kind", "email", "phone", "abn"];
  if (before.xero_contact_id && xeroFields.some((f) => f in patch)) {
    const after = { ...before, ...patch } as typeof before;
    const r = await syncContactToXero(supabase, org.id, user.id, id, after).catch((e) => ({ ok: false as const, error: errMessage(e) }));
    if (!r.ok) return { error: `Saved here, but Xero didn't take it: ${r.error}` };
  }
  return undefined;
}

/**
 * Push a customer's details to their Xero contact. If Xero already has a different contact with the new name (e.g.
 * the company is already in Xero), the customer is linked to that contact instead and their unpaid invoices in Xero
 * are re-billed to it.
 */
async function syncContactToXero(supabase: Awaited<ReturnType<typeof requireOrg>>["supabase"], orgId: string, userId: string, id: string,
  c: { name: string; company: string | null; kind: string; email: string | null; phone: string | null; abn?: string | null; xero_contact_id: string }): Promise<{ ok: true } | { ok: false; error: string }> {
  const { updateXeroContact, findXeroContactByName, setXeroInvoiceContact, xeroName } = await import("@/lib/integrations/xero-contacts");
  const ctx = await buildContext(supabase, "user", orgId, "xero", userId);
  const { data: primary } = await supabase.from("contacts").select("first_name, last_name").eq("organisation_id", orgId).eq("customer_id", id).order("is_primary", { ascending: false }).limit(1);
  const fields = { name: c.name, company: c.kind === "company" ? c.company || c.name : c.company, email: c.email, phone: c.phone, abn: c.abn ?? null,
    person: c.kind === "company" && primary?.[0] ? { first: primary[0].first_name as string, last: (primary[0].last_name as string | null) ?? null } : null };
  const other = await findXeroContactByName(ctx, xeroName(fields));
  if (!other || other === c.xero_contact_id) {
    try { await updateXeroContact(ctx, c.xero_contact_id, fields); return { ok: true }; }
    catch (e) { return { ok: false, error: errMessage(e) }; }
  }
  // the name belongs to another Xero contact: use that one, and move this customer's Xero invoices onto it
  await supabase.from("customers").update({ xero_contact_id: other }).eq("id", id).eq("organisation_id", orgId);
  const { data: invs } = await supabase.from("invoices").select("number, xero_invoice_id").eq("organisation_id", orgId).eq("customer_id", id).not("xero_invoice_id", "is", null);
  const refused: string[] = [];
  for (const i of (invs ?? []) as { number: string; xero_invoice_id: string }[]) {
    try { await setXeroInvoiceContact(ctx, i.xero_invoice_id, other); } catch (e) { refused.push(`${i.number} (${errMessage(e)})`); }
  }
  await logIntegration(ctx, { action: "customer.xero_contact_relinked", entityType: "customer", entityId: id, customerId: id, summary: `Linked to the existing Xero contact “${xeroName(fields)}”${invs?.length ? ` and moved ${invs.length - refused.length} invoice(s) onto it` : ""}` });
  return refused.length ? { ok: false, error: `linked to the existing Xero contact “${xeroName(fields)}”, but Xero wouldn't move ${refused.join("; ")}` } : { ok: true };
}

const CONTACT_FIELDS: [col: string, label: string][] = [
  ["first_name", "first name"], ["last_name", "last name"], ["email", "email"], ["phone", "phone"], ["position", "position"],
];
const contactName = (c: { first_name: string; last_name: string | null }) => `${c.first_name} ${c.last_name ?? ""}`.trim();

/**
 * The client's own details follow their main contact (invoices and emails go to the client's email):
 *  - email, and phone when the contact has them
 *  - the name too when the client is a person: an individual, or a client whose name was the previous main contact's
 * Returns what changed (for the activity log).
 */
async function clientFollowsContact(supabase: Awaited<ReturnType<typeof requireOrg>>["supabase"], orgId: string, customerId: string,
  contact: { first_name: string; last_name: string | null; email?: string | null; phone?: string | null }, previousName: string | null): Promise<Record<string, [unknown, unknown]> | { error: string }> {
  const { data: cust } = await supabase.from("customers").select("name, kind, email, phone").eq("id", customerId).eq("organisation_id", orgId).maybeSingle();
  if (!cust) return {};
  const full = contactName(contact);
  const patch: Record<string, string> = {};
  const email = contact.email?.trim().toLowerCase();
  const phone = contact.phone?.trim();
  if (email && email !== (cust.email ?? "").toLowerCase()) patch.email = email;
  if (phone && phone !== cust.phone) patch.phone = phone;
  const wasPerson = cust.kind === "individual" || (!!previousName && cust.name.trim().toLowerCase() === previousName.trim().toLowerCase());
  if (wasPerson && full && full !== cust.name) patch.name = full;
  if (!Object.keys(patch).length) return {};
  const { error } = await supabase.from("customers").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", customerId).eq("organisation_id", orgId);
  if (error) return { error: `the client's details couldn't be updated: ${error.message}` };
  return Object.fromEntries(Object.entries(patch).map(([k, v]) => [`client ${k}`, [(cust as Record<string, unknown>)[k] ?? null, v] as [unknown, unknown]]));
}

/** Add a contact (contactId = null) or edit an existing one. */
export async function saveContact(customerId: string, contactId: string | null, _prev: FormState, form: FormData): Promise<FormState> {
  const { supabase, org, user, profile } = await requireOrg();
  const values: Record<string, string | null> = {};
  for (const [col] of CONTACT_FIELDS) values[col] = str(form.get(col));
  if (values.email) values.email = values.email.toLowerCase();
  if (!values.first_name) return { error: "A contact needs at least a first name." };
  if (values.email && !EMAIL_RE.test(values.email)) return { error: "That email address doesn't look right." };

  const { data: cust, error: cErr } = await supabase.from("customers").select("id, name").eq("id", customerId).eq("organisation_id", org.id).maybeSingle();
  if (cErr || !cust) return { error: "This client no longer exists." };

  if (!contactId) {
    const { count } = await supabase.from("contacts").select("id", { count: "exact", head: true }).eq("organisation_id", org.id).eq("customer_id", customerId);
    const makePrimary = form.get("is_primary") === "on" || !count;
    if (makePrimary) {
      const { error: unErr } = await supabase.from("contacts").update({ is_primary: false }).eq("organisation_id", org.id).eq("customer_id", customerId).eq("is_primary", true);
      if (unErr) return { error: `Couldn't update the primary contact: ${unErr.message}` };
    }
    const { data, error } = await supabase.from("contacts").insert({
      organisation_id: org.id, customer_id: customerId, ...values, is_primary: makePrimary, created_by: user.id,
    }).select("id").single();
    if (error) return { error: `Couldn't add the contact: ${error.message}` };
    if (makePrimary) {
      const r = await clientFollowsContact(supabase, org.id, customerId, values as { first_name: string; last_name: string | null; email: string | null; phone: string | null }, null);
      if ("error" in r) return { error: `Contact added, but ${r.error}` };
    }
    await logActivity(supabase, {
      orgId: org.id, actorId: user.id, action: "contact.created", entityType: "contact", entityId: data.id, customerId,
      summary: `${actorName(profile)} added contact ${contactName(values as { first_name: string; last_name: string | null })} to ${cust.name}${makePrimary ? " as primary" : ""}`,
    });
    refresh(customerId);
    return undefined;
  }

  const { data: before, error: bErr } = await supabase.from("contacts").select("*").eq("id", contactId).eq("organisation_id", org.id).eq("customer_id", customerId).maybeSingle();
  if (bErr || !before) return { error: "That contact no longer exists." };
  const patch: Record<string, unknown> = {};
  const changes: Record<string, [unknown, unknown]> = {};
  for (const [col, label] of CONTACT_FIELDS) {
    if (String(before[col] ?? "") === String(values[col] ?? "")) continue;
    patch[col] = values[col];
    changes[label] = [before[col] ?? null, values[col]];
  }
  if (Object.keys(patch).length === 0) return undefined;
  const { error } = await supabase.from("contacts").update(patch).eq("id", contactId).eq("organisation_id", org.id);
  if (error) return { error: `Couldn't save the contact: ${error.message}` };
  if (before.is_primary) {
    const r = await clientFollowsContact(supabase, org.id, customerId, { ...before, ...patch } as { first_name: string; last_name: string | null; email: string | null; phone: string | null }, contactName(before as { first_name: string; last_name: string | null }));
    if ("error" in r) return { error: `Contact saved, but ${r.error}` };
    Object.assign(changes, r);
  }
  await logActivity(supabase, {
    orgId: org.id, actorId: user.id, action: "contact.updated", entityType: "contact", entityId: contactId, customerId,
    summary: `${actorName(profile)} updated contact ${contactName({ ...before, ...patch } as { first_name: string; last_name: string | null })}`, changes,
  });
  refresh(customerId);
  revalidatePath(`/accounts/${customerId}`);
  return undefined;
}

export async function setPrimaryContact(customerId: string, contactId: string): Promise<FormState> {
  const { supabase, org, user, profile } = await requireOrg();
  const { data: rows, error } = await supabase.from("contacts").select("id, first_name, last_name, email, phone, is_primary")
    .eq("organisation_id", org.id).eq("customer_id", customerId);
  if (error) return { error: `Couldn't load contacts: ${error.message}` };
  const target = rows?.find((r) => r.id === contactId);
  if (!target) return { error: "That contact no longer exists." };
  if (target.is_primary) return undefined;
  const prev = rows?.find((r) => r.is_primary);
  const { error: e1 } = await supabase.from("contacts").update({ is_primary: false }).eq("organisation_id", org.id).eq("customer_id", customerId).neq("id", contactId);
  if (e1) return { error: `Couldn't change the primary contact: ${e1.message}` };
  const { error: e2 } = await supabase.from("contacts").update({ is_primary: true }).eq("organisation_id", org.id).eq("id", contactId);
  if (e2) return { error: `Couldn't change the primary contact: ${e2.message}` };
  const detailChanges = await clientFollowsContact(supabase, org.id, customerId, target, prev ? contactName(prev) : null);
  if ("error" in detailChanges) return { error: `${contactName(target)} is the main contact now, but ${detailChanges.error}` };
  await logActivity(supabase, {
    orgId: org.id, actorId: user.id, action: "contact.primary_changed", entityType: "contact", entityId: contactId, customerId,
    summary: `${actorName(profile)} made ${contactName(target)} the primary contact`,
    changes: { "primary contact": [prev ? contactName(prev) : null, contactName(target)], ...detailChanges },
  });
  refresh(customerId);
  revalidatePath(`/accounts/${customerId}`);
  return undefined;
}

/** Managers only. Refuses (with a reason) when the contact is still linked to events or enquiries. */
export async function removeContact(customerId: string, contactId: string): Promise<FormState> {
  const { supabase, org, user, profile, role } = await requireOrg();
  if (!canManage(role)) return { error: "Only owners, admins and managers can remove contacts." };
  const { data: c, error } = await supabase.from("contacts").select("id, first_name, last_name, is_primary, portal_user_id")
    .eq("id", contactId).eq("organisation_id", org.id).eq("customer_id", customerId).maybeSingle();
  if (error || !c) return { error: "That contact no longer exists." };
  const [ev, enq] = await Promise.all([
    supabase.from("events").select("id", { count: "exact", head: true }).eq("organisation_id", org.id).eq("primary_contact_id", contactId),
    supabase.from("enquiries").select("id", { count: "exact", head: true }).eq("organisation_id", org.id).eq("contact_id", contactId),
  ]);
  if ((ev.count ?? 0) > 0) return { error: `${contactName(c)} is the primary contact on ${ev.count} event${ev.count === 1 ? "" : "s"}. Change the event contact first.` };
  if ((enq.count ?? 0) > 0) return { error: `${contactName(c)} is linked to ${enq.count} enquir${enq.count === 1 ? "y" : "ies"}, so they can't be removed.` };

  const { error: dErr } = await supabase.from("contacts").delete().eq("id", contactId).eq("organisation_id", org.id);
  if (dErr) return { error: `Couldn't remove the contact: ${dErr.message}` };
  if (c.is_primary) {
    // Promote the longest-standing remaining contact so the client always has a primary
    const { data: next } = await supabase.from("contacts").select("id").eq("organisation_id", org.id).eq("customer_id", customerId).order("created_at").limit(1).maybeSingle();
    if (next) await supabase.from("contacts").update({ is_primary: true }).eq("id", next.id).eq("organisation_id", org.id);
  }
  await logActivity(supabase, {
    orgId: org.id, actorId: user.id, action: "contact.removed", entityType: "contact", entityId: contactId, customerId,
    summary: `${actorName(profile)} removed contact ${contactName(c)}${c.portal_user_id ? " (their portal access ends)" : ""}`,
  });
  refresh(customerId);
  return undefined;
}

// ------------------------------------------------------------------------------------------------
// Customer pricing: special terms on chosen price-list items (applied to new quote lines automatically)

export type PriceResult = { ok: true } | { ok: false; error: string };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function saveCustomerPrice(customerId: string, input: { serviceId: string; kind: "percent" | "price"; value: number; note: string | null }): Promise<PriceResult> {
  try {
    const { supabase, org, role, user, profile } = await requireOrg();
    if (!canManage(role)) return { ok: false, error: "Only owners, admins and managers can set customer pricing." };
    if (!UUID.test(customerId) || !UUID.test(input.serviceId)) return { ok: false, error: "Choose an item from your price list." };
    const kind = input.kind === "price" ? "price" : "percent";
    const value = Math.round(Number(input.value) * 100) / 100;
    if (!Number.isFinite(value) || value < 0) return { ok: false, error: "Enter a number." };
    if (kind === "percent" && (value <= 0 || value > 100)) return { ok: false, error: "A discount must be between 0 and 100%." };
    const { data: svc } = await supabase.from("services").select("name, unit_price").eq("id", input.serviceId).eq("organisation_id", org.id).maybeSingle();
    if (!svc) return { ok: false, error: "That item is no longer on your price list." };
    if (kind === "price" && value >= Number(svc.unit_price)) return { ok: false, error: `Their price needs to be less than the normal ${Number(svc.unit_price).toFixed(2)}.` };
    const note = String(input.note ?? "").trim().slice(0, 120) || null;
    const { error } = await supabase.from("customer_prices").upsert(
      { organisation_id: org.id, customer_id: customerId, service_id: input.serviceId, kind, value, note },
      { onConflict: "customer_id,service_id" });
    if (error) return { ok: false, error: error.message.includes("does not exist") ? "Customer pricing needs its database update first." : error.message };
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "customer.pricing", entityType: "customer", entityId: customerId, customerId,
      summary: `${actorName(profile)} set ${kind === "percent" ? `${value}% off` : `a special price of $${value.toFixed(2)}`} on ${svc.name}` });
    refresh(customerId);
    return { ok: true };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Couldn't save." }; }
}

export async function removeCustomerPrice(customerId: string, id: string): Promise<PriceResult> {
  try {
    const { supabase, org, role, user, profile } = await requireOrg();
    if (!canManage(role)) return { ok: false, error: "Only owners, admins and managers can change customer pricing." };
    if (!UUID.test(id)) return { ok: false, error: "Refresh and try again." };
    const { data } = await supabase.from("customer_prices").delete().eq("id", id).eq("organisation_id", org.id).eq("customer_id", customerId)
      .select("service:services(name)").maybeSingle();
    if (data) await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "customer.pricing", entityType: "customer", entityId: customerId, customerId,
      summary: `${actorName(profile)} removed the special pricing on ${(data as unknown as { service: { name: string } | null }).service?.name ?? "an item"}` });
    refresh(customerId);
    return { ok: true };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Couldn't remove." }; }
}


/** Fill this client's blank address / phone / email and add missing people from their Xero contact. Never overwrites. */
export async function fillFromXero(customerId: string): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  try {
    const { supabase, org, user } = await requireOrg();
    const { data: c } = await supabase.from("customers").select("id, email, phone, address, xero_contact_id").eq("id", customerId).eq("organisation_id", org.id).maybeSingle();
    if (!c) return { ok: false, error: "This client no longer exists." };
    if (!c.xero_contact_id) return { ok: false, error: "This client isn't linked to a Xero contact." };
    const ctx = await buildContext(supabase, "user", org.id, "xero", user.id);
    const r = await xeroGet<{ Contacts?: XeroContactFull[] }>(ctx, `/Contacts/${encodeURIComponent(c.xero_contact_id)}`, {});
    const x = r.Contacts?.[0];
    if (!x) return { ok: false, error: "Xero didn't return that contact — it may have been deleted or merged." };
    const { data: people } = await supabase.from("contacts").select("id, first_name, last_name, email, phone, is_primary").eq("organisation_id", org.id).eq("customer_id", customerId);
    const plan = planContactFill(c as CustomerNow, (people ?? []) as ContactNow[], x);
    if (!plan.changes.length && !plan.contactPhones.length) return { ok: true, message: "Nothing missing that Xero has." };
    await applyContactFill(supabase, org.id, customerId, plan, user.id);
    if (plan.changes.length) await logIntegration(ctx, { action: "customer.details_from_xero", entityType: "customer", entityId: customerId, customerId, summary: `Added ${plan.changes.join(", ")} from Xero contact “${x.Name}”` });
    refresh(customerId);
    return { ok: true, message: plan.changes.length ? `Added ${plan.changes.join(", ")} from Xero.` : "Added the phone number to the main contact." };
  } catch (e) {
    return { ok: false, error: errMessage(e) };
  }
}

/** Apply (some of) the details change a client asked for by email. */
export async function applyDetailUpdate(threadId: string, fields: string[]): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const { supabase, org, user, profile } = await requireOrg();
    const { data: t } = await supabase.from("email_threads").select("id, customer_id, extracted").eq("id", threadId).eq("organisation_id", org.id).maybeSingle();
    const ex = (t?.extracted ?? {}) as Record<string, unknown>;
    const upd = ex.detail_update as DetailUpdate | undefined;
    if (!t?.customer_id || !upd) return { ok: false, error: "That suggestion has already been dealt with." };
    const chosen = (Object.keys(upd.fields) as DetailField[]).filter((f) => fields.includes(f));
    if (!chosen.length) return { ok: false, error: "Tick at least one change to apply." };
    const { data: before } = await supabase.from("customers").select("name, email, phone, address, company").eq("id", t.customer_id).eq("organisation_id", org.id).maybeSingle();
    if (!before) return { ok: false, error: "This client no longer exists." };
    const patch = Object.fromEntries(chosen.map((f) => [f, upd.fields[f]!]));
    const { error } = await supabase.from("customers").update(patch).eq("id", t.customer_id).eq("organisation_id", org.id);
    if (error) return { ok: false, error: `Couldn't save: ${error.message}` };
    await supabase.from("email_threads").update({ extracted: { ...ex, detail_update: null, detail_dismissed: [...((ex.detail_dismissed as string[]) ?? []), upd.message_id].slice(-20) } }).eq("id", t.id);
    await logActivity(supabase, {
      orgId: org.id, actorId: user.id, action: "customer.updated", entityType: "customer", entityId: t.customer_id, customerId: t.customer_id,
      summary: `${actorName(profile)} updated ${before.name}'s ${chosen.map((f) => DETAIL_LABEL[f].toLowerCase()).join(", ")} from ${upd.from}'s email`,
      metadata: { changes: chosen.map((f) => ({ field: f, from: (before as Record<string, unknown>)[f] ?? null, to: upd.fields[f] })), email_thread_id: t.id },
    });
    refresh(t.customer_id);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMessage(e) };
  }
}

export async function dismissDetailUpdate(threadId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const { supabase, org } = await requireOrg();
  const { data: t } = await supabase.from("email_threads").select("id, customer_id, extracted").eq("id", threadId).eq("organisation_id", org.id).maybeSingle();
  const ex = (t?.extracted ?? {}) as Record<string, unknown>;
  const upd = ex.detail_update as DetailUpdate | undefined;
  if (!t || !upd) return { ok: true };
  const { error } = await supabase.from("email_threads").update({ extracted: { ...ex, detail_update: null, detail_dismissed: [...((ex.detail_dismissed as string[]) ?? []), upd.message_id].slice(-20) } }).eq("id", t.id);
  if (error) return { ok: false, error: `Couldn't dismiss: ${error.message}` };
  if (t.customer_id) refresh(t.customer_id);
  return { ok: true };
}

/** This client's own payment terms (null = the business default). Used for invoices raised when they accept a quote. */
export async function setCustomerTerms(customerId: string, days: number | null): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const { supabase, org, role, user, profile } = await requireOrg();
    if (!["owner", "admin", "manager"].includes(role)) return { ok: false, error: "Only owners, admins and managers can change payment terms." };
    if (days != null && (!Number.isInteger(days) || days < 0 || days > 120)) return { ok: false, error: "Payment terms must be 0–120 days." };
    const { data: c, error } = await supabase.from("customers").update({ payment_terms_days: days }).eq("id", customerId).eq("organisation_id", org.id).select("name").single();
    if (error) return { ok: false, error: /payment_terms_days/.test(error.message) ? "Run the 0059 database update in Supabase first." : error.message };
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "customer.updated", entityType: "customer", entityId: customerId, customerId,
      summary: `${actorName(profile)} set ${c.name}'s payment terms to ${days == null ? "the business default" : days === 0 ? "due on receipt" : `${days} days`}` });
    revalidatePath(`/clients/${customerId}`);
    return { ok: true };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : String(e) }; }
}

/** How this client's accounts team needs invoices: plain black-and-white PDF, the mailbox they go to, who to mark them for. */
export async function setCustomerInvoicePrefs(customerId: string, input: { plain: boolean; apEmail: string; attention: string }): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const { supabase, org, role, user, profile } = await requireOrg();
    if (!["owner", "admin", "manager"].includes(role)) return { ok: false, error: "Only owners, admins and managers can change how a client is invoiced." };
    const { cleanInvoicePrefs } = await import("@/lib/customers/invoice-prefs");
    const prefs = cleanInvoicePrefs(input);
    const { data: c, error } = await supabase.from("customers").update({ invoice_prefs: prefs }).eq("id", customerId).eq("organisation_id", org.id).select("name").single();
    if (error) return { ok: false, error: /invoice_prefs/.test(error.message) ? "Run the 0165 database update in Supabase first." : error.message };
    const bits = [prefs.plain ? "plain black-and-white PDF" : "standard PDF", prefs.ap_email ? `sent to ${prefs.ap_email}` : null, prefs.attention ? `marked Attention: ${prefs.attention}` : null].filter(Boolean).join(", ");
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "customer.updated", entityType: "customer", entityId: customerId, customerId,
      summary: `${actorName(profile)} set how ${c.name} is invoiced: ${bits}` });
    revalidatePath(`/clients/${customerId}`);
    return { ok: true };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : String(e) }; }
}
