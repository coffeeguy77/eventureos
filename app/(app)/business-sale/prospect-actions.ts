"use server";

import { revalidatePath } from "next/cache";
import { canManage, canUseSales, requireOrg } from "@/lib/context";
import { CLASSIFICATIONS, RATIONALE, STATUSES, dedupeKey, readCalc } from "@/lib/sales/prospects";

type R<T> = { ok: true; data: T } | { ok: false; error: string };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const run = async <T,>(fn: () => Promise<T>): Promise<R<T>> => {
  try { return { ok: true, data: await fn() }; } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Something went wrong." }; }
};
const txt = (v: unknown, max: number) => { const s = String(v ?? "").trim().slice(0, max); return s || null; };
const MISSING = (m: string) => /sale_prospect|sale_campaign|sale_research/.test(m) ? "Run the database update 0125_sale_prospects.sql first." : m;

async function managers() {
  const ctx = await requireOrg();
  if (!canUseSales(ctx.role, ctx.access)) throw new Error("Only owners, admins, managers and advisors with Business Sales can work on Business Sales.");
  return ctx;
}
const done = () => revalidatePath("/business-sale/prospects");

/** Free-text details kept on the roaster / café side of a record. */
const ROASTER_KEYS = ["facilities", "retail_locations", "wholesale", "equipment", "capacity", "contract_roasting", "private_label", "markets"] as const;
const CAFE_KEYS = ["brands", "locations_au", "locations_nsw", "locations_act", "model", "coffee_supplier", "coffee_brand", "roasting", "private_label", "purchasing", "procurement_contact", "bd_contact", "expansion"] as const;
function pick(v: unknown, keys: readonly string[]) {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const out: Record<string, string> = {};
  for (const k of keys) { const s = txt(o[k], 1000); if (s) out[k] = s; }
  return out;
}

export interface ProspectInput {
  id?: string | null; name: string; legal_name?: string | null; abn?: string | null; parent_company?: string | null; website?: string | null; email?: string | null; phone?: string | null;
  head_office?: string | null; state?: string | null; region?: string | null; in_roaster_pass: boolean; in_cafe_pass: boolean; kind?: string | null;
  classifications: string[]; rationale: string[]; roaster?: Record<string, unknown>; cafe?: Record<string, unknown>; estimate?: Record<string, unknown>;
  suitability?: number | null; high_priority: boolean; confidence: string; needs_research: boolean; status: string; sources: string; notes?: string | null;
}

export async function saveProspect(i: ProspectInput): Promise<R<{ id: string }>> {
  return run(async () => {
    const { supabase, org } = await managers();
    const name = txt(i.name, 200);
    if (!name) throw new Error("Give the business a name.");
    if (!i.in_roaster_pass && !i.in_cafe_pass) throw new Error("Tick at least one research pass (roasters or café & hospitality).");
    const sources = String(i.sources ?? "").split(/\s+/).map((s) => s.trim()).filter((s) => /^https?:\/\/\S+$/i.test(s)).slice(0, 30).map((url) => ({ url }));
    const row = {
      organisation_id: org.id, name, dedupe_key: dedupeKey(i.website, name),
      legal_name: txt(i.legal_name, 200), abn: txt(i.abn, 20), parent_company: txt(i.parent_company, 200), website: txt(i.website, 300), email: txt(i.email, 200), phone: txt(i.phone, 50),
      head_office: txt(i.head_office, 300), state: txt(i.state, 10)?.toUpperCase() ?? null, region: txt(i.region, 100),
      in_roaster_pass: !!i.in_roaster_pass, in_cafe_pass: !!i.in_cafe_pass, kind: txt(i.kind, 80),
      classifications: (i.classifications ?? []).filter((c) => (CLASSIFICATIONS as readonly string[]).includes(c)),
      rationale: (i.rationale ?? []).filter((c) => (RATIONALE as readonly string[]).includes(c)),
      roaster: pick(i.roaster, ROASTER_KEYS), cafe: pick(i.cafe, CAFE_KEYS),
      // only the estimate inputs typed for this business — blanks fall back to the calculator's assumptions
      estimate: Object.fromEntries(Object.entries(i.estimate ?? {}).filter(([k, v]) => ["locations", "coffeesPerDay", "gramsPerCoffee", "wholesalePerKg"].includes(k) && String(v ?? "").trim() !== "" && Number.isFinite(Number(v))).map(([k, v]) => [k, Number(v)])),
      suitability: i.suitability == null || !Number.isFinite(Number(i.suitability)) ? null : Math.min(5, Math.max(1, Math.round(Number(i.suitability)))),
      high_priority: !!i.high_priority, confidence: ["high", "medium", "low"].includes(i.confidence) ? i.confidence : "medium",
      needs_research: !!i.needs_research, status: (STATUSES as readonly string[]).includes(i.status) ? i.status : "researched",
      sources, notes: txt(i.notes, 4000), updated_at: new Date().toISOString(),
    };
    if (i.id) {
      if (!UUID.test(i.id)) throw new Error("That record isn't valid.");
      const { error } = await supabase.from("sale_prospects").update(row).eq("id", i.id).eq("organisation_id", org.id);
      if (error) throw new Error(/dedupe/.test(error.message) ? "Another record already has that website or name — open that one instead." : MISSING(error.message));
      done(); return { id: i.id };
    }
    const { data, error } = await supabase.from("sale_prospects").insert({ ...row, researched_at: new Date().toISOString() }).select("id").single();
    if (error) throw new Error(/dedupe/.test(error.message) ? "That business is already in the database (same website or name)." : MISSING(error.message));
    done(); return { id: data.id as string };
  });
}

export async function deleteProspect(id: string): Promise<R<null>> {
  return run(async () => {
    const { supabase, org } = await managers();
    if (!UUID.test(id)) throw new Error("That record isn't valid.");
    const { error } = await supabase.from("sale_prospects").delete().eq("id", id).eq("organisation_id", org.id);
    if (error) throw new Error(MISSING(error.message));
    done(); return null;
  });
}

export async function setProspectStatus(id: string, status: string): Promise<R<null>> {
  return run(async () => {
    const { supabase, org } = await managers();
    if (!UUID.test(id) || !(STATUSES as readonly string[]).includes(status)) throw new Error("That change isn't valid.");
    const { error } = await supabase.from("sale_prospects").update({ status, updated_at: new Date().toISOString() }).eq("id", id).eq("organisation_id", org.id);
    if (error) throw new Error(MISSING(error.message));
    done(); return null;
  });
}

export async function saveContact(i: { id?: string | null; prospect_id: string; name?: string | null; role?: string | null; email?: string | null; phone?: string | null; source_url?: string | null; verified: boolean; basis: string; notes?: string | null }): Promise<R<{ id: string }>> {
  return run(async () => {
    const { supabase, org } = await managers();
    if (!UUID.test(i.prospect_id)) throw new Error("That record isn't valid.");
    const email = txt(i.email, 200)?.toLowerCase() ?? null;
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("That email address doesn't look right.");
    const src = txt(i.source_url, 500);
    if (src && !/^https?:\/\//i.test(src)) throw new Error("Where it's published should be a web address (https://…).");
    const row = {
      organisation_id: org.id, prospect_id: i.prospect_id, name: txt(i.name, 120), role: txt(i.role, 120), email, phone: txt(i.phone, 50),
      source_url: src, verified: !!i.verified && !!src, basis: ["published", "consented", "other"].includes(i.basis) ? i.basis : "published", notes: txt(i.notes, 1000),
    };
    if (i.id) {
      if (!UUID.test(i.id)) throw new Error("That contact isn't valid.");
      const { error } = await supabase.from("sale_prospect_contacts").update(row).eq("id", i.id).eq("organisation_id", org.id);
      if (error) throw new Error(MISSING(error.message));
      done(); return { id: i.id };
    }
    const { data, error } = await supabase.from("sale_prospect_contacts").insert(row).select("id").single();
    if (error) throw new Error(MISSING(error.message));
    done(); return { id: data.id as string };
  });
}

export async function deleteContact(id: string): Promise<R<null>> {
  return run(async () => {
    const { supabase, org } = await managers();
    if (!UUID.test(id)) throw new Error("That contact isn't valid.");
    const { error } = await supabase.from("sale_prospect_contacts").delete().eq("id", id).eq("organisation_id", org.id);
    if (error) throw new Error(MISSING(error.message));
    done(); return null;
  });
}

export async function saveResearchSettings(i: { states: string[]; calculator: Record<string, unknown> }): Promise<R<null>> {
  return run(async () => {
    const { supabase, org } = await managers();
    const ALL = ["NSW", "ACT", "VIC", "QLD", "SA", "WA", "TAS", "NT"];
    const states = (i.states ?? []).map((s) => s.toUpperCase()).filter((s) => ALL.includes(s));
    const { error } = await supabase.from("sale_research_settings").upsert({ organisation_id: org.id, states: states.length ? states : ["NSW", "ACT"], calculator: readCalc(i.calculator ?? {}), updated_at: new Date().toISOString() });
    if (error) throw new Error(MISSING(error.message));
    done(); return null;
  });
}

export async function saveCampaign(i: { key: string; subject: string; body: string; sender_name?: string | null; sender_details?: string | null; listing_id?: string | null }): Promise<R<null>> {
  return run(async () => {
    const { supabase, org } = await managers();
    if (!["A", "B"].includes(i.key)) throw new Error("That campaign isn't valid.");
    const subject = txt(i.subject, 200), body = txt(i.body, 20000);
    if (!subject || !body) throw new Error("A campaign needs a subject and a message.");
    if (!/\{unsubscribe\}/.test(body)) throw new Error("Keep the {unsubscribe} link in the message — every email must let people opt out.");
    const { error } = await supabase.from("sale_campaigns").upsert({
      organisation_id: org.id, key: i.key, name: i.key === "A" ? "Campaign A – Existing coffee roasters" : "Campaign B – Café chains & hospitality groups",
      audience: i.key === "A" ? "roaster" : "cafe", subject, body, sender_name: txt(i.sender_name, 120), sender_details: txt(i.sender_details, 1000),
      listing_id: i.listing_id && UUID.test(i.listing_id) ? i.listing_id : null, status: "draft", updated_at: new Date().toISOString(),
    }, { onConflict: "organisation_id,key" });
    if (error) throw new Error(MISSING(error.message));
    done(); return null;
  });
}
