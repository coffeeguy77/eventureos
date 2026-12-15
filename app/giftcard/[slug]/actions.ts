"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/integrations/runtime";
import { appBaseUrl } from "@/lib/integrations/registry";
import { currentViewer, requestCode, signOut, verifyCode, type GcAccount } from "@/lib/giftcards/auth";

type R<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) });
const SLUG = /^[0-9a-f]{32}$/;

async function accountBySlug(slug: string) {
  if (!SLUG.test(slug)) throw new Error("This page doesn't exist.");
  const db = createServiceClient();
  const { data: a } = await db.from("giftcard_accounts").select("id, organisation_id, name, slug, stripe_customer_id, active").eq("slug", slug).maybeSingle();
  if (!a || !a.active) throw new Error("This page doesn't exist.");
  const { data: org } = await db.from("organisations").select("id, name, currency").eq("id", a.organisation_id).single();
  return { db, account: a as GcAccount & { stripe_customer_id: string | null }, org: org as { id: string; name: string; currency: string } };
}
async function signedIn(slug: string) {
  const c = await accountBySlug(slug);
  const viewer = await currentViewer(c.db, c.account);
  if (!viewer) throw new Error("Please sign in again.");
  return { ...c, viewer };
}

export async function askForCode(slug: string, who: string): Promise<R<{ ticket: string; to: string; direct: boolean }>> {
  try {
    const { db, account, org } = await accountBySlug(slug);
    const r = await requestCode(db, org, account, String(who ?? "").slice(0, 120));
    if (!r.ok) return r;
    if (r.direct) revalidatePath(`/giftcard/${slug}`);
    return { ok: true, data: { ticket: r.ticket, to: r.to, direct: !!r.direct } };
  } catch (e) { return fail(e); }
}

/** The person signed in with the card number alone adds their own name, mobile and email; from then on a code goes to those. */
export async function saveMyDetails(slug: string, input: { name: string; phone: string; email: string }): Promise<R> {
  try {
    const { db, account, viewer } = await signedIn(slug);
    if (!viewer.contactId) throw new Error("Staff can add people from EventureOS.");
    const { smsNumber } = await import("@/lib/sms/twilio");
    const name = String(input.name ?? "").trim().slice(0, 80), phone = String(input.phone ?? "").trim().slice(0, 30), email = String(input.email ?? "").trim().toLowerCase().slice(0, 120);
    if (!name) throw new Error("Add your name.");
    if (!phone && !email) throw new Error("Add your mobile or email so you can sign in next time.");
    if (phone && !smsNumber(phone)) throw new Error("That mobile number doesn't look right.");
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new Error("That email address doesn't look right.");
    const { error } = await db.from("giftcard_contacts").update({ name, phone: phone || null, email: email || null }).eq("id", viewer.contactId).eq("account_id", account.id);
    if (error) throw new Error(error.message);
    revalidatePath(`/giftcard/${slug}`); return { ok: true, data: undefined };
  } catch (e) { return fail(e); }
}
export async function checkCode(slug: string, ticket: string, code: string): Promise<R> {
  try { const { db, account } = await accountBySlug(slug); const r = await verifyCode(db, account, ticket, code); if (!r.ok) return r; revalidatePath(`/giftcard/${slug}`); return { ok: true, data: undefined }; } catch (e) { return fail(e); }
}
export async function leave(slug: string) {
  const { db, account } = await accountBySlug(slug).catch(() => ({ db: null, account: null }));
  if (db && account) await signOut(db, account);
  redirect(`/giftcard/${slug}`);
}

/** "Counts as": a name as it appears on orders → the person it is ('' = ignore it). */
export async function setNameMap(slug: string, raw: string, person: string): Promise<R> {
  try {
    const { db, account } = await signedIn(slug);
    const k = String(raw ?? "").trim().toLowerCase().slice(0, 60), p = String(person ?? "").trim().slice(0, 60);
    if (!k) throw new Error("Choose a name.");
    if (p && p.toLowerCase() === k) await db.from("giftcard_names").delete().eq("account_id", account.id).eq("raw", k);
    else await db.from("giftcard_names").upsert({ account_id: account.id, organisation_id: account.organisation_id, raw: k, person: p }, { onConflict: "account_id,raw" });
    revalidatePath(`/giftcard/${slug}`); return { ok: true, data: undefined };
  } catch (e) { return fail(e); }
}

/** Put a name on one use (confirm a likely match, or correct it). Empty clears it. */
export async function assignUse(slug: string, useId: string, person: string): Promise<R> {
  try {
    const { db, account } = await signedIn(slug);
    const p = String(person ?? "").trim().slice(0, 60) || null;
    const { error } = await db.from("giftcard_uses").update({ assigned_name: p }).eq("id", String(useId).slice(0, 80)).eq("account_id", account.id);
    if (error) throw new Error(error.message);
    revalidatePath(`/giftcard/${slug}`); return { ok: true, data: undefined };
  } catch (e) { return fail(e); }
}

export async function topUp(slug: string, dollars: number, saveCard: boolean): Promise<R<string>> {
  try {
    const { db, account, org, viewer } = await signedIn(slug);
    let email: string | null = null;
    if (viewer.contactId) { const { data: c } = await db.from("giftcard_contacts").select("email").eq("id", viewer.contactId).maybeSingle(); email = (c?.email as string | null) ?? null; }
    const { startTopup } = await import("@/lib/giftcards/topup");
    const url = await startTopup(db, org, account, { cents: Math.round(Number(dollars) * 100), saveCard: !!saveCard, byName: viewer.name, email, baseUrl: appBaseUrl() });
    return { ok: true, data: url };
  } catch (e) { return fail(e); }
}

export async function saveAutoTopup(slug: string, o: { enabled: boolean; below: number; add: number }): Promise<R> {
  try {
    const { db, account } = await signedIn(slug);
    const below = Math.round(Number(o.below) * 100), add = Math.round(Number(o.add) * 100);
    if (o.enabled) {
      const { data: a } = await db.from("giftcard_accounts").select("card_payment_method").eq("id", account.id).single();
      if (!a?.card_payment_method) throw new Error("Top up once and tick “Keep this card for automatic top-ups” first.");
      if (!(below >= 0 && below <= 200000)) throw new Error("Choose when to top up (the balance it drops below).");
      if (!(add >= 2000 && add <= 200000)) throw new Error("Choose how much to add — between $20 and $2,000.");
    }
    await db.from("giftcard_accounts").update({ auto_topup: !!o.enabled, auto_threshold_cents: below || null, auto_amount_cents: add || null, updated_at: new Date().toISOString() }).eq("id", account.id);
    revalidatePath(`/giftcard/${slug}`); return { ok: true, data: undefined };
  } catch (e) { return fail(e); }
}

export async function forgetCard(slug: string): Promise<R> {
  try {
    const { db, account } = await signedIn(slug);
    await db.from("giftcard_accounts").update({ card_payment_method: null, card_brand: null, card_last4: null, auto_topup: false }).eq("id", account.id);
    revalidatePath(`/giftcard/${slug}`); return { ok: true, data: undefined };
  } catch (e) { return fail(e); }
}

export async function setMonthlyEmail(slug: string, on: boolean): Promise<R> {
  try { const { db, account } = await signedIn(slug); await db.from("giftcard_accounts").update({ monthly_email: !!on }).eq("id", account.id); revalidatePath(`/giftcard/${slug}`); return { ok: true, data: undefined }; } catch (e) { return fail(e); }
}
