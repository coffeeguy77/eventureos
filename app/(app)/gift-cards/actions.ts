"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { canManage, requireOrg } from "@/lib/context";
import { createServiceClient } from "@/lib/integrations/runtime";
import { cleanGan, ganLooksValid } from "@/lib/giftcards/core";
import { smsNumber } from "@/lib/sms/twilio";

type R<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
async function manager() {
  const ctx = await requireOrg();
  if (!canManage(ctx.role)) throw new Error("Only owners, admins and managers can manage gift card accounts.");
  return { ...ctx, db: createServiceClient() };
}

/** Add a client's card: look it up in Square by its number, then copy its history. */
export async function addGiftAccount(input: { name: string; gan: string; contactName: string; phone: string; email: string }): Promise<R<string>> {
  try {
    const { org, db } = await manager();
    const name = String(input.name ?? "").trim().slice(0, 80);
    if (!name) throw new Error("Give the account a name (e.g. the company).");
    if (!ganLooksValid(input.gan)) throw new Error("Enter the gift card number (the long number on the card).");
    const phone = String(input.phone ?? "").trim(), email = String(input.email ?? "").trim().toLowerCase();
    if (!phone && !email) throw new Error("Add a mobile or email for the person who'll sign in.");
    if (phone && !smsNumber(phone)) throw new Error("That mobile number doesn't look right.");
    if (email && !EMAIL.test(email)) throw new Error("That email address doesn't look right.");
    const { squareFor, cardByGan, ganHash, syncAccount } = await import("@/lib/giftcards/square");
    const cfg = await squareFor(db, org.id);
    const card = await cardByGan(cfg.token, input.gan);
    const gan = cleanGan(input.gan);
    const { data: a, error } = await db.from("giftcard_accounts").insert({ organisation_id: org.id, name, square_gift_card_id: card.id, gan_last4: gan.slice(-4), gan_hash: ganHash(gan), balance_cents: card.balance_cents, balance_at: new Date().toISOString() }).select("id").single();
    if (error) throw new Error(/duplicate/i.test(error.message) ? "That card is already set up." : error.message);
    await db.from("giftcard_contacts").insert({ organisation_id: org.id, account_id: a.id, name: String(input.contactName ?? "").trim().slice(0, 80) || name, phone: phone || null, email: email || null });
    await syncAccount(db, org.id, a.id as string, { deadlineMs: 25_000 }).catch(async (e) => { await db.from("giftcard_accounts").update({ sync_error: (e instanceof Error ? e.message : String(e)).slice(0, 300) }).eq("id", a.id); });
    revalidatePath("/gift-cards");
    return { ok: true, data: a.id as string };
  } catch (e) { return fail(e); }
}

export async function addGiftContact(accountId: string, input: { name: string; phone: string; email: string }): Promise<R> {
  try {
    const { org, db } = await manager();
    if (!UUID.test(accountId)) throw new Error("Unknown account.");
    const phone = String(input.phone ?? "").trim(), email = String(input.email ?? "").trim().toLowerCase();
    if (!String(input.name ?? "").trim()) throw new Error("Add their name.");
    if (!phone && !email) throw new Error("Add a mobile or email.");
    if (phone && !smsNumber(phone)) throw new Error("That mobile number doesn't look right.");
    if (email && !EMAIL.test(email)) throw new Error("That email address doesn't look right.");
    const { data: a } = await db.from("giftcard_accounts").select("id").eq("id", accountId).eq("organisation_id", org.id).maybeSingle();
    if (!a) throw new Error("Unknown account.");
    await db.from("giftcard_contacts").insert({ organisation_id: org.id, account_id: accountId, name: String(input.name).trim().slice(0, 80), phone: phone || null, email: email || null });
    revalidatePath(`/gift-cards/${accountId}`); return { ok: true, data: undefined };
  } catch (e) { return fail(e); }
}

export async function removeGiftContact(accountId: string, contactId: string): Promise<R> {
  try {
    const { org, db } = await manager();
    await db.from("giftcard_contacts").update({ active: false }).eq("id", contactId).eq("account_id", accountId).eq("organisation_id", org.id);
    await db.from("giftcard_sessions").delete().eq("contact_id", contactId);
    revalidatePath(`/gift-cards/${accountId}`); return { ok: true, data: undefined };
  } catch (e) { return fail(e); }
}

export async function syncGiftAccount(accountId: string): Promise<R<string>> {
  try {
    const { org, db } = await manager();
    const { syncAccount } = await import("@/lib/giftcards/square");
    const r = await syncAccount(db, org.id, accountId, { deadlineMs: 45_000 });
    revalidatePath(`/gift-cards/${accountId}`); revalidatePath("/gift-cards");
    return { ok: true, data: `${r.added} new use${r.added === 1 ? "" : "s"}, ${r.lookedUp} order${r.lookedUp === 1 ? "" : "s"} looked up${r.more ? " — more next time" : ""}.` };
  } catch (e) { return fail(e); }
}

export async function updateGiftAccount(accountId: string, input: { name: string; active: boolean; monthly_email: boolean; notes: string }): Promise<R> {
  try {
    const { org, db } = await manager();
    const name = String(input.name ?? "").trim().slice(0, 80);
    if (!name) throw new Error("Give the account a name.");
    await db.from("giftcard_accounts").update({ name, active: !!input.active, monthly_email: !!input.monthly_email, notes: String(input.notes ?? "").slice(0, 1000) || null, updated_at: new Date().toISOString() }).eq("id", accountId).eq("organisation_id", org.id);
    revalidatePath(`/gift-cards/${accountId}`); revalidatePath("/gift-cards"); return { ok: true, data: undefined };
  } catch (e) { return fail(e); }
}

/** "See what they see": open the client's page as them, from the office (no code needed, 8 hours). */
export async function openGiftPortal(accountId: string) {
  const { org, db, profile, user } = await manager();
  const { data: a } = await db.from("giftcard_accounts").select("id, slug").eq("id", accountId).eq("organisation_id", org.id).single();
  const { startStaffView } = await import("@/lib/giftcards/auth");
  await startStaffView(a!.id as string, (profile as { full_name?: string | null } | null)?.full_name || user.email || "Staff");
  redirect(`/giftcard/${a!.slug}`);
}
