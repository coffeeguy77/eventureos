"use server";

import { revalidatePath } from "next/cache";
import { canManage, requireOrg } from "@/lib/context";
import { actorName, logActivity } from "@/lib/activity";
import { cleanHireRates } from "@/lib/wholesale/hire";

/** Venues and equipment hire for wholesale customers (office). */
type R<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
const UUID = /^[0-9a-f-]{36}$/i;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const err = (e: unknown) => (e instanceof Error ? e.message : String(e));
const MISSING = (m: string) => (/wholesale_venues|wholesale_hires|does not exist/i.test(m) ? "Run the database update 0130_wholesale_portal_v2.sql first." : m);
const txt = (v: unknown, max: number) => { const s = String(v ?? "").trim().slice(0, max); return s || null; };
async function manager() {
  const ctx = await requireOrg();
  if (!canManage(ctx.role)) throw new Error("Only owners and managers can change this.");
  return ctx;
}
async function ownCustomer(supabase: Awaited<ReturnType<typeof manager>>["supabase"], orgId: string, id: string) {
  if (!UUID.test(id)) throw new Error("Refresh and try again.");
  const { data } = await supabase.from("wholesale_customers").select("id, name").eq("id", id).eq("organisation_id", orgId).maybeSingle();
  if (!data) throw new Error("That customer wasn't found.");
  return data as { id: string; name: string };
}
const done = (customerId: string) => revalidatePath(`/wholesale/customers/${customerId}`);

export interface VenueInput { id?: string | null; customer_id: string; name: string; address1?: string; address2?: string; suburb?: string; state?: string; postcode?: string; delivery_instructions?: string; deliver_to?: string | null; active: boolean }

export async function saveVenue(v: VenueInput): Promise<R> {
  try {
    const { supabase, org } = await manager();
    await ownCustomer(supabase, org.id, v.customer_id);
    const name = txt(v.name, 120);
    if (!name) throw new Error("Give the venue a name.");
    let deliverTo = v.deliver_to && UUID.test(v.deliver_to) ? v.deliver_to : null;
    if (deliverTo && deliverTo === v.id) deliverTo = null;
    if (deliverTo) {
      const { data: d } = await supabase.from("wholesale_venues").select("id, deliver_to").eq("id", deliverTo).eq("customer_id", v.customer_id).maybeSingle();
      if (!d) throw new Error("The delivery venue wasn't found.");
      if (d.deliver_to) throw new Error("Pick a venue that receives its own deliveries.");
    }
    const row = { organisation_id: org.id, customer_id: v.customer_id, name, address1: txt(v.address1, 160), address2: txt(v.address2, 160), suburb: txt(v.suburb, 80), state: txt(v.state, 20), postcode: txt(v.postcode, 10), delivery_instructions: txt(v.delivery_instructions, 500), deliver_to: deliverTo, active: !!v.active, updated_at: new Date().toISOString() };
    const { error } = v.id && UUID.test(v.id)
      ? await supabase.from("wholesale_venues").update(row).eq("id", v.id).eq("organisation_id", org.id)
      : await supabase.from("wholesale_venues").insert(row);
    if (error) throw new Error(MISSING(error.message));
    done(v.customer_id); return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}

export async function deleteVenue(id: string, customerId: string): Promise<R> {
  try {
    const { supabase, org } = await manager();
    if (!UUID.test(id)) throw new Error("Refresh and try again.");
    const { error } = await supabase.from("wholesale_venues").delete().eq("id", id).eq("organisation_id", org.id);
    if (error) throw new Error(MISSING(error.message));
    done(customerId); return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}

export interface HireInput { id?: string | null; customer_id: string; venue_id?: string | null; item: string; serial?: string; weekly_rate: number | string; start_date: string; notes?: string }

export async function saveHire(h: HireInput): Promise<R> {
  try {
    const { supabase, org, user, profile } = await manager();
    const c = await ownCustomer(supabase, org.id, h.customer_id);
    const item = txt(h.item, 160);
    if (!item) throw new Error("Say what's on hire.");
    const rate = Number(h.weekly_rate);
    if (!Number.isFinite(rate) || rate < 0 || rate > 100000) throw new Error("Enter the weekly rate (before GST).");
    if (!ISO.test(h.start_date)) throw new Error("Enter the start date.");
    const venue = h.venue_id && UUID.test(h.venue_id) ? h.venue_id : null;
    const row = { organisation_id: org.id, customer_id: c.id, venue_id: venue, item, serial: txt(h.serial, 120), weekly_rate: Math.round(rate * 100) / 100, start_date: h.start_date, notes: txt(h.notes, 1000), updated_at: new Date().toISOString() };
    if (h.id && UUID.test(h.id)) {
      const { data: cur } = await supabase.from("wholesale_hires").select("billed_through").eq("id", h.id).eq("organisation_id", org.id).maybeSingle();
      if (!cur) throw new Error("That hire wasn't found.");
      // once invoiced, the start date and rate are fixed (later weeks use the new rate if it's changed)
      const { error } = await supabase.from("wholesale_hires").update(cur.billed_through ? { ...row, start_date: undefined } : row).eq("id", h.id).eq("organisation_id", org.id);
      if (error) throw new Error(MISSING(error.message));
    } else {
      const { error } = await supabase.from("wholesale_hires").insert(row);
      if (error) throw new Error(MISSING(error.message));
      await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "wholesale.hire_started", entityType: "wholesale_customer", entityId: c.id, summary: `${actorName(profile)} put ${item} on hire to ${c.name} from ${h.start_date} at $${rate.toFixed(2)} a week + GST` });
    }
    done(c.id); return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Equipment came back — hire stops (weeks that had already begun are still charged). */
export async function returnHire(id: string, customerId: string, returnedOn: string | null): Promise<R> {
  try {
    const { supabase, org, user, profile } = await manager();
    if (!UUID.test(id)) throw new Error("Refresh and try again.");
    if (returnedOn && !ISO.test(returnedOn)) throw new Error("Enter the return date.");
    const { data: h } = await supabase.from("wholesale_hires").select("item, start_date").eq("id", id).eq("organisation_id", org.id).maybeSingle();
    if (!h) throw new Error("That hire wasn't found.");
    if (returnedOn && returnedOn < (h.start_date as string)) throw new Error("The return date is before the hire started.");
    const { error } = await supabase.from("wholesale_hires").update({ returned_on: returnedOn, updated_at: new Date().toISOString() }).eq("id", id).eq("organisation_id", org.id);
    if (error) throw new Error(MISSING(error.message));
    await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "wholesale.hire_returned", entityType: "wholesale_customer", entityId: customerId, summary: returnedOn ? `${actorName(profile)} marked ${h.item} returned on ${returnedOn}` : `${actorName(profile)} put ${h.item} back on hire` });
    done(customerId); return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}

export async function deleteHire(id: string, customerId: string): Promise<R> {
  try {
    const { supabase, org } = await manager();
    if (!UUID.test(id)) throw new Error("Refresh and try again.");
    const { data: h } = await supabase.from("wholesale_hires").select("billed_through").eq("id", id).eq("organisation_id", org.id).maybeSingle();
    if (h?.billed_through) throw new Error("This hire has been invoiced — mark it returned instead.");
    const { error } = await supabase.from("wholesale_hires").delete().eq("id", id).eq("organisation_id", org.id);
    if (error) throw new Error(MISSING(error.message));
    done(customerId); return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** Invoice this customer's hire weeks now (otherwise it happens on Monday). */
export async function billHireNow(customerId: string): Promise<R<string>> {
  try {
    const { org } = await manager();
    const { createServiceClient } = await import("@/lib/integrations/runtime");
    const { billHires } = await import("@/lib/wholesale/hire-billing");
    const r = await billHires(createServiceClient(), { orgId: org.id, customerId });
    if (r.errors.length) throw new Error(r.errors[0]);
    done(customerId); revalidatePath("/wholesale/orders");
    return { ok: true, data: r.invoices ? `Hire invoice made (${r.lines} week${r.lines === 1 ? "" : "s"}).` : "Nothing to invoice yet — every hire week that has begun is already invoiced." };
  } catch (e) { return { ok: false, error: err(e) }; }
}

/** The hire price list (Wholesale → Settings), ex GST per week. */
export async function saveHireRates(rates: unknown): Promise<R> {
  try {
    const { supabase, org } = await manager();
    const { data: o } = await supabase.from("organisations").select("settings").eq("id", org.id).single();
    const settings = (o?.settings ?? {}) as Record<string, unknown>;
    const prev = (settings.wholesale ?? {}) as Record<string, unknown>;
    const { error } = await supabase.from("organisations").update({ settings: { ...settings, wholesale: { ...prev, hire_rates: cleanHireRates(rates) } } }).eq("id", org.id);
    if (error) throw new Error(error.message);
    revalidatePath("/wholesale/settings"); return { ok: true, data: undefined };
  } catch (e) { return { ok: false, error: err(e) }; }
}
