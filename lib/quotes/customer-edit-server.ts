import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CATERING_LOCK_HOURS, cateringLocked, changeText, cleanChange, customerCanChange, customerCanRemove, customerCatalogue, hireDescription, isCatering, isEquipment, isSupplies, isUpsell, servesDescription, staffChangeLine, hireAndTravel,
  type EditLine, type EditService, type StaffEdit } from "./customer-edit";
import { isDaily, type PackageRules } from "@/lib/pricing/engine";
import { baseSuburb, setupTime, shiftDays, travelLine, type StaffDetails, type TravelDetails } from "./line-helpers";

/** Everything the quote link needs to let the customer change their quote — or why they can't. */
export interface CustomerEditData {
  quoteId: string; quoteNumber: number; orgId: string; customerId: string; eventId: string | null;
  /** editable: quantity can change and it can come off; removable: an add-on (e.g. cart wrap & signage) that can only come off */
  lines: (EditLine & { description: string | null; editable: boolean; removable: boolean; section: string;
    /** The small-order rate line: its amount follows the drinks lines named here (SmallOrderRule, at this list price) */
    smallOrder?: { unit_price: number; min_spend: number; list: number; serves: string[] } })[];
  catalogue: EditService[];
  perServe: string[];
  /** The business has unsent changes of its own — changes from the link wait until they're sent */
  busy: boolean;
  /** Within 48 hours of the event: catering can't be changed from the link (only by the business) */
  cateringLocked: boolean;
  /** One-day job with barista hours: the customer can change the hours and add a second cart (null = they can't) */
  staffEdit: StaffEdit | null;
  /** Add-ons offered, e.g. a fully branded cart (not already on the quote) */
  upsells: EditService[];
}

export const CATERING_LOCKED_MESSAGE = `Catering can't be changed online within ${CATERING_LOCK_HOURS} hours of the event — please contact us and we'll see what we can do.`;

export async function loadCustomerEdit(db: SupabaseClient, token: string): Promise<{ ok: true; data: CustomerEditData } | { ok: false; reason: string }> {
  if (!/^[0-9a-f]{64}$/.test(token)) return { ok: false, reason: "This link isn't valid." };
  const { data: r } = await db.from("email_send_recipients").select("quote_id, role").eq("token", token).maybeSingle();
  if (!r?.quote_id) return { ok: false, reason: "This link isn't valid." };
  if (r.role !== "to") return { ok: false, reason: "This is the sender's copy — only the customer can change the quote from their own link." };
  const { data: q } = await db.from("quotes").select("id, number, status, expiry_date, organisation_id, customer_id, event_id, current_version_id, has_unpublished_changes, organisation:organisations(settings, timezone, address)")
    .eq("id", r.quote_id).maybeSingle();
  if (!q) return { ok: false, reason: "This quote isn't available." };
  const o = q.organisation as unknown as { settings: Record<string, unknown> | null; timezone: string | null; address?: string | null } | null;
  const settings = (o?.settings ?? {}) as Record<string, unknown>;
  if (settings.quote_customer_edit === false) return { ok: false, reason: "off" };
  if (!["sent", "viewed"].includes(q.status as string)) return { ok: false, reason: "This quote can't be changed now." };
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: o?.timezone || "Australia/Sydney" }).format(new Date());
  if (q.expiry_date && q.expiry_date < today) return { ok: false, reason: "This quote has expired." };

  const [{ data: items }, { data: svc }, { data: pkgs }] = await Promise.all([
    db.from("quote_items").select("id, name, description, quantity, unit, unit_price, tax_rate, service_id, details, is_optional, section_id, position, section:quote_sections(title, position), service:services(category)")
      .eq("quote_id", q.id),
    db.from("services").select("id, name, description, unit, unit_price, tax_rate, category").eq("organisation_id", q.organisation_id).eq("active", true).order("category").order("position"),
    db.from("service_packages").select("rules").eq("organisation_id", q.organisation_id).eq("active", true),
  ]);
  const perServe = ((pkgs ?? []) as { rules: { per_serve?: { service_id?: string } | null } | null }[]).map((p) => p.rules?.per_serve?.service_id).filter((x): x is string => !!x);
  const ps = new Set(perServe);
  type Row = { id: string; name: string; description: string | null; quantity: number; unit: string | null; unit_price: number; tax_rate: number; service_id: string | null; details: { kind?: string } | null;
    is_optional: boolean; section_id: string; position: number; section: { title: string; position: number } | null; service: { category: string | null } | null };
  const lines: CustomerEditData["lines"] = ((items ?? []) as unknown as Row[])
    .sort((a, b) => (a.section?.position ?? 0) - (b.section?.position ?? 0) || a.position - b.position)
    .map((i) => {
      const l: EditLine = { id: i.id, name: i.name, quantity: Number(i.quantity), unit: i.unit, unit_price: Number(i.unit_price), tax_rate: Number(i.tax_rate), service_id: i.service_id,
        details: i.details, is_optional: i.is_optional, section_id: i.section_id, category: i.service?.category ?? null };
      const editable = customerCanChange(l, ps);
      return { ...l, description: i.description, editable, removable: !editable && customerCanRemove(l, ps), section: i.section?.title ?? "" };
    });
  // The small-order rate line follows the number of drinks (shown live as they change it)
  for (const l of lines) {
    const sid = (l.details as { kind?: string; service_id?: string } | null)?.kind === "small_order" ? (l.details as { service_id?: string }).service_id : null;
    const rule = sid ? ((pkgs ?? []) as { rules: PackageRules | null }[]).map((p) => p.rules?.per_serve).find((x) => x?.service_id === sid)?.small_order : null;
    const list = sid ? Number((svc ?? []).find((x: { id: string }) => x.id === sid)?.unit_price ?? lines.find((x) => x.service_id === sid)?.unit_price ?? 0) : 0;
    if (sid && rule) l.smallOrder = { unit_price: Number(rule.unit_price), min_spend: Number(rule.min_spend), list, serves: lines.filter((x) => x.service_id === sid && !x.is_optional).map((x) => x.id) };
  }
  const services = ((svc ?? []) as EditService[]).map((s) => ({ ...s, unit_price: Number(s.unit_price), tax_rate: Number(s.tax_rate) }));
  let catalogue = customerCatalogue(services, { supplies: lines.some((l) => isEquipment(l.category)) });
  // 48-hour lock: from 48 hours before the event the customer can't change, take off or add catering
  let locked = false;
  let eventDate: string | null = null;
  if (q.event_id) {
    const { data: ev } = await db.from("events").select("event_date, start_time").eq("id", q.event_id).eq("organisation_id", q.organisation_id).maybeSingle();
    eventDate = (ev?.event_date as string | null) ?? null;
    locked = cateringLocked(eventDate, (ev?.start_time as string | null) ?? null, o?.timezone || "Australia/Sydney");
  }
  // Barista hours and a second cart: one-day jobs only, and not inside the last 48 hours (the roster is set by then)
  const staffEdit = locked ? null : findStaffEdit(lines, (pkgs ?? []) as { rules: PackageRules | null }[], services, eventDate, baseSuburb(o?.address));
  if (staffEdit) for (const l of lines) if (l.id === staffEdit.lineId) l.editable = false; // changed in its own panel
  // An add-on that names what it's for ("Coffee cart wrap") only shows when that's what's being hired
  const hireWords = hireUnitWords((pkgs ?? []) as { rules: PackageRules | null }[], services, lines);
  const upsells = locked ? [] : services.filter((s) => isUpsell(s) && !lines.some((l) => l.service_id === s.id) && upsellFits(s.name, hireWords)).slice(0, 4);
  const hadCatering = lines.some((l) => l.editable && isCatering(l.category)) || catalogue.some((s) => isCatering(s.category));
  if (locked) {
    for (const l of lines) { if (isCatering(l.category)) l.editable = false; l.removable = false; }  // add-ons are made by then too
    catalogue = catalogue.filter((s) => !isCatering(s.category));
  }
  if (!lines.some((l) => l.editable || l.removable) && !catalogue.length && !staffEdit && !upsells.length) return { ok: false, reason: locked && hadCatering ? "locked" : "nothing" };
  return { ok: true, data: { quoteId: q.id, quoteNumber: q.number as number, orgId: q.organisation_id as string, customerId: q.customer_id as string, eventId: q.event_id as string | null,
    lines, catalogue, perServe, busy: !!q.has_unpublished_changes, cateringLocked: locked && hadCatering, staffEdit, upsells } };
}

/** What can be hired ("cart", "van", "equipment") and which of those this quote hires. */
function hireUnitWords(pkgs: { rules: PackageRules | null }[], services: EditService[], lines: EditLine[]) {
  const word = (r: PackageRules) => ((r.calendar_label ?? "").trim().split(/\s+/).pop() ?? "").toLowerCase();
  const all = new Set<string>(), onQuote = new Set<string>();
  for (const r of pkgs.map((p) => p.rules).filter((r): r is PackageRules => !!r?.hire)) {
    const w = word(r);
    if (!w || w === "hire") continue;
    all.add(w);
    if (lines.some((l) => !l.is_optional && l.service_id === r.hire!.service_id)) onQuote.add(w);
  }
  void services;
  return { all, onQuote };
}
/** An add-on naming a hire ("cart") needs that hire on the quote; one naming none fits any quote. */
function upsellFits(name: string, w: { all: Set<string>; onQuote: Set<string> }) {
  const named = [...w.all].filter((x) => new RegExp(`\\b${x}s?\\b`, "i").test(name));
  return !named.length || named.some((x) => w.onQuote.has(x));
}

/**
 * The quote's one staff line (with times on every day), the package it was priced from (for its minimum hours and
 * setup), the hire line whose days follow it, and the travel line whose trips follow it. Another cart is only
 * offered without travel (a van driving out is priced by the business).
 */
function findStaffEdit(lines: (EditLine & { description: string | null })[], pkgs: { rules: PackageRules | null }[], services: EditService[], eventDate: string | null, base: string | null = null): StaffEdit | null {
  const staffLines = lines.filter((l) => !l.is_optional && l.details?.kind === "staff");
  if (staffLines.length !== 1) return null;
  const st = staffLines[0];
  const det = st.details as unknown as StaffDetails;
  const days = shiftDays(det);
  if (!days.length || days.some((d) => !d.start || !d.end)) return null;
  const carts = Math.max(1, Math.floor(days[0].units || 1));
  if (days.some((d) => Math.max(1, Math.floor(d.units || 1)) !== carts)) return null; // set up specially by the business
  const fits = pkgs.map((p) => p.rules).filter((r): r is PackageRules => !!r?.staff && r.staff.service_id === st.service_id);
  const rules = fits.find((r) => r.hire && lines.some((l) => !l.is_optional && l.service_id === r.hire!.service_id)) ?? fits[0];
  if (!rules?.staff) return null;
  const travelLines = lines.filter((l) => !l.is_optional && l.details?.kind === "travel");
  const tl = travelLines.length === 1 ? travelLines[0] : null;
  const td = tl ? (tl.details as unknown as TravelDetails) : null;
  const hireSvc = rules.hire ? services.find((s) => s.id === rules.hire!.service_id) : undefined;
  const hire = rules.hire && !isDaily(hireSvc?.unit) ? lines.find((l) => !l.is_optional && l.service_id === rules.hire!.service_id) ?? null : null;
  const hasTravel = !!tl || (det.travel_minutes ?? 0) > 0;
  const unitWord = (det.unit_label?.trim() || (rules.calendar_label ?? "").trim().split(/\s+/).pop() || "cart").toLowerCase();
  const single = days.length === 1;
  return {
    lineId: st.id, hireLineId: hire?.id ?? null, hirePrice: hire?.unit_price ?? 0, hireTax: hire?.tax_rate ?? 0, staffPrice: st.unit_price, staffTax: st.tax_rate,
    hirePerDay: !!hire && Number(hire.quantity) === days.length * carts,
    canAddCart: !!hire && !hasTravel,
    travel: tl && td && td.mode !== "hours" && td.trips % days.length === 0
      ? { lineId: tl.id, price: tl.unit_price, tax: tl.tax_rate, km: td.km, tripsPerDay: td.trips / days.length, from: base ?? ((tl.description ?? "").split("\n")[0].split(" → ")[0] || null), details: td } : null,
    days: days.map((d) => ({ date: d.date ?? (single ? eventDate : null), start: d.start!.slice(0, 5), end: d.end!.slice(0, 5), setup_minutes: d.setup_minutes ?? 0,
      team: Math.max(1, Math.floor(d.units || 1)) * Math.max(1, Math.floor(d.per_unit || 1)), extra: (d.extra ?? []).map((x) => ({ start: x.start.slice(0, 5), end: x.end.slice(0, 5) })) })),
    carts, rule: rules.staff, label: rules.staff.label?.trim() || "staff", unitWord, details: det,
    maxDays: 7,
  };
}

/**
 * Apply the customer's change and publish it as the next version (the same link shows it, ready to accept).
 * Refused while the business has unsent changes of its own on the quote, so nothing half-finished goes out.
 */
export async function applyCustomerChange(db: SupabaseClient, token: string, raw: unknown, who: string) {
  const loaded = await loadCustomerEdit(db, token);
  if (!loaded.ok) throw new Error(loaded.reason === "locked" ? CATERING_LOCKED_MESSAGE : loaded.reason === "off" || loaded.reason === "nothing" ? "Changes can't be made online for this quote — please contact us." : loaded.reason);
  const d = loaded.data;
  const { data: q } = await db.from("quotes").select("has_unpublished_changes").eq("id", d.quoteId).single();
  if (q?.has_unpublished_changes) throw new Error("We're updating this quote right now — please contact us, or try again shortly.");
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Australia/Sydney" });
  const change = cleanChange(raw, d.lines, [...d.catalogue, ...d.upsells], new Set(d.perServe), d.staffEdit, today);
  const byId = new Map(d.lines.map((l) => [l.id, l]));
  // only what the page offered: e.g. inside the last 48 hours catering and add-ons are fixed
  for (const s of change.set) if (!byId.get(s.id)?.editable) throw new Error("That line can't be changed now — contact us and we'll update it.");
  for (const id of change.remove) { const l = byId.get(id); if (!l?.editable && !l?.removable) throw new Error("That line can't be taken off now — contact us and we'll update it."); }

  // Barista days, hours and carts — the hire, travel and the job's dates follow them
  if (change.staff && d.staffEdit) {
    const e = d.staffEdit, c = change.staff;
    const next = staffChangeLine(e, c);
    const { error } = await db.from("quote_items").update({ quantity: next.quantity, details: next.details, description: next.description }).eq("id", e.lineId).eq("quote_id", d.quoteId);
    if (error) throw new Error(`Couldn't save the change: ${error.message}`);
    const hire = e.hireLineId ? byId.get(e.hireLineId) : null;
    const ht = hireAndTravel(e, c, Number(hire?.quantity ?? 1));
    const dates = c.days.map((x) => x.date).filter((x): x is string => !!x);
    if (hire) {
      const { error: hErr } = await db.from("quote_items").update({ quantity: ht.hire, description: hireDescription(hire.description ?? null, c.carts > 1, e.unitWord, dates.length === c.days.length ? dates : []) }).eq("id", hire.id).eq("quote_id", d.quoteId);
      if (hErr) throw new Error(`Couldn't save the change: ${hErr.message}`);
    }
    if (e.travel && c.days.length !== e.days.length) {
      const td = { ...e.travel.details, trips: ht.trips };
      const tl = travelLine(td, e.travel.from, c.days.length);
      const { error: tErr } = await db.from("quote_items").update({ quantity: tl.quantity, details: td, description: tl.description }).eq("id", e.travel.lineId).eq("quote_id", d.quoteId);
      if (tErr) throw new Error(`Couldn't save the change: ${tErr.message}`);
    }
    // The job's own dates and times follow (one day: the event date and times; several: its days)
    if (d.eventId && dates.length === c.days.length) {
      const evDays = c.days.map((x, i) => ({ date: x.date!, setup: setupTime({ start: x.start, setup_minutes: e.days[Math.min(i, e.days.length - 1)].setup_minutes }), start: x.start, finish: x.end }));
      const one = evDays.length === 1;
      await db.from("events").update({ event_date: evDays[0].date, days: one ? [] : evDays, ...(one ? { start_time: evDays[0].start, finish_time: evDays[0].finish, setup_time: evDays[0].setup } : {}) })
        .eq("id", d.eventId).eq("organisation_id", d.orgId);
    }
  }
  for (const s of change.set) {
    const l = byId.get(s.id)!;
    const patch: Record<string, unknown> = { quantity: s.quantity };
    if (l.details?.kind === "serves") {
      const cold = s.cold !== undefined ? s.cold : Math.min(s.quantity, Math.max(0, Number((l.details as { cold?: number }).cold ?? 0)));
      patch.details = { kind: "serves", hot: s.quantity - cold, cold };
      patch.description = servesDescription(l.description, s.quantity - cold, cold);
    }
    const { error } = await db.from("quote_items").update(patch).eq("id", s.id).eq("quote_id", d.quoteId);
    if (error) throw new Error(`Couldn't save the change: ${error.message}`);
  }
  if (change.remove.length) {
    const { error } = await db.from("quote_items").delete().eq("quote_id", d.quoteId).in("id", change.remove);
    if (error) throw new Error(`Couldn't save the change: ${error.message}`);
  }
  // Add-ons (a branded cart) go in with the hire
  const upsellAdds = change.add.filter((a) => d.upsells.some((u) => u.id === a.service_id));
  change.add = change.add.filter((a) => !upsellAdds.includes(a));
  if (upsellAdds.length) {
    const hireSection = (d.staffEdit?.hireLineId ? byId.get(d.staffEdit.hireLineId)?.section_id : null) ?? byId.get(d.staffEdit?.lineId ?? "")?.section_id ?? d.lines[0]?.section_id;
    if (!hireSection) throw new Error("Couldn't add that — contact us and we'll add it.");
    const { data: last } = await db.from("quote_items").select("position").eq("section_id", hireSection).order("position", { ascending: false }).limit(1).maybeSingle();
    let pos = (last?.position ?? -1) + 1;
    const { error } = await db.from("quote_items").insert(upsellAdds.map((a) => {
      const s = d.upsells.find((x) => x.id === a.service_id)!;
      return { organisation_id: d.orgId, quote_id: d.quoteId, section_id: hireSection, service_id: s.id, name: s.name, description: s.description, quantity: 1, unit: s.unit, unit_price: s.unit_price, tax_rate: s.tax_rate, position: pos++ };
    }));
    if (error) throw new Error(`Couldn't save the change: ${error.message}`);
  }
  // Supplies go in with the equipment hire
  const supplyAdds = change.add.filter((a) => isSupplies(d.catalogue.find((x) => x.id === a.service_id)?.category));
  const equipSection = d.lines.find((l) => isEquipment(l.category) && !change.remove.includes(l.id))?.section_id ?? null;
  const otherAdds = supplyAdds.length && equipSection ? change.add.filter((a) => !supplyAdds.includes(a)) : change.add;
  if (supplyAdds.length && equipSection) {
    const { data: last } = await db.from("quote_items").select("position").eq("section_id", equipSection).order("position", { ascending: false }).limit(1).maybeSingle();
    let pos = (last?.position ?? -1) + 1;
    const rows = supplyAdds.map((a) => {
      const s = d.catalogue.find((x) => x.id === a.service_id)!;
      return { organisation_id: d.orgId, quote_id: d.quoteId, section_id: equipSection, service_id: s.id, name: s.name, description: s.description, quantity: a.quantity,
        unit: s.unit, unit_price: s.unit_price, tax_rate: s.tax_rate, position: pos++ };
    });
    const { error } = await db.from("quote_items").insert(rows);
    if (error) throw new Error(`Couldn't save the change: ${error.message}`);
  }
  if (otherAdds.length) {
    // Into the section that already has the catering, else a new "Catering" section at the end
    let sectionId = d.lines.find((l) => /^catering\b/i.test(l.category ?? "") && !change.remove.includes(l.id))?.section_id ?? null;
    if (!sectionId) {
      const { data: secs } = await db.from("quote_sections").select("id, title, position").eq("quote_id", d.quoteId).order("position", { ascending: false });
      sectionId = ((secs ?? []) as { id: string; title: string }[]).find((x) => /catering/i.test(x.title))?.id ?? null;
      if (!sectionId) {
        const pos = ((secs ?? [])[0]?.position ?? -1) + 1;
        const { data: sec, error } = await db.from("quote_sections").insert({ organisation_id: d.orgId, quote_id: d.quoteId, title: "Catering", position: pos }).select("id").single();
        if (error) throw new Error(`Couldn't save the change: ${error.message}`);
        sectionId = sec.id as string;
      }
    }
    const { data: last } = await db.from("quote_items").select("position").eq("section_id", sectionId).order("position", { ascending: false }).limit(1).maybeSingle();
    let pos = (last?.position ?? -1) + 1;
    const rows = otherAdds.map((a) => {
      const s = d.catalogue.find((x) => x.id === a.service_id)!;
      return { organisation_id: d.orgId, quote_id: d.quoteId, section_id: sectionId, service_id: s.id, name: s.name, description: s.description, quantity: a.quantity,
        unit: s.unit, unit_price: s.unit_price, tax_rate: s.tax_rate, position: pos++ };
    });
    const { error } = await db.from("quote_items").insert(rows);
    if (error) throw new Error(`Couldn't save the change: ${error.message}`);
  }

  // The small-order rate follows the new number of drinks
  const { syncSmallOrder } = await import("./small-order");
  await syncSmallOrder(db, d.orgId, d.quoteId);

  const { data: vid, error: pErr } = await db.rpc("publish_quote", { p_quote_id: d.quoteId });
  if (pErr) throw new Error(`Couldn't update the quote: ${pErr.message}`);
  const { data: v } = await db.from("quote_versions").select("version_number, total").eq("id", vid as string).single();
  const what = changeText({ ...change, add: [...upsellAdds, ...change.add] }, d.lines, [...d.catalogue, ...d.upsells], d.staffEdit);
  const total = Number(v?.total ?? 0).toLocaleString("en-AU", { style: "currency", currency: "AUD" });
  const summary = `${who} changed Quote Q-${d.quoteNumber} on their quote link — ${what}. Now version ${v?.version_number} (${total}), waiting for them to accept.`;
  // publish_quote logged "Someone sent …" — say who and what instead
  const { data: log } = await db.from("activity_logs").select("id").eq("entity_id", d.quoteId).eq("action", "quote.sent").order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (log) await db.from("activity_logs").update({ action: "quote.customer_changed", actor_type: "customer", actor_label: who, summary: summary.slice(0, 1000) }).eq("id", log.id);
  await db.from("notifications").insert({ organisation_id: d.orgId, type: "quote.customer_changed", title: `${who} changed Q-${d.quoteNumber}`.slice(0, 200),
    body: what.slice(0, 500), link: `/quotes/${d.quoteId}`, entity_type: "quote", entity_id: d.quoteId });
  return { version: v?.version_number as number, total: Number(v?.total ?? 0), what };
}
