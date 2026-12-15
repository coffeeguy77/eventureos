import "server-only";
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import { emailConfigured, sendEmail } from "@/lib/email/send";
import { loadTwilio, sendSms, smsNumber } from "@/lib/sms/twilio";
import { cleanGan, ganLooksValid } from "./core";
import { ganHash } from "./square";

/**
 * Signing in to a gift card account page. The person types the card number, their mobile or their email; a 6-digit
 * code goes to the mobile/email the business has on file (never to whatever was typed), so knowing the card number
 * alone isn't enough to see the account — except on a card nobody has put their details on yet: then the card number
 * signs straight in, and the page asks them to add their mobile/email (after which the code step applies). Only hashes are stored; the browser keeps a random session token.
 * Office staff open the page from EventureOS with a signed, short-lived cookie instead.
 */
const CODE_MINUTES = 10;
const SESSION_DAYS = 60;
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const cookieName = (accountId: string) => `eos_gc_${accountId.slice(0, 8)}`;
const staffCookie = (accountId: string) => `eos_gc_staff_${accountId.slice(0, 8)}`;

export interface GcAccount { id: string; organisation_id: string; name: string; slug: string }
export interface GcContact { id: string; account_id: string; name: string; email: string | null; phone: string | null }
const samePhone = (a: string | null, b: string) => !!a && !!smsNumber(a) && smsNumber(a) === smsNumber(b);

export type CodeResult = { ok: true; ticket: string; to: string; direct?: boolean } | { ok: false; error: string };

async function startSession(db: SupabaseClient, account: GcAccount, contactId: string) {
  const token = randomBytes(32).toString("hex");
  await db.from("giftcard_sessions").insert({ organisation_id: account.organisation_id, contact_id: contactId, token_hash: sha(token), expires_at: new Date(Date.now() + SESSION_DAYS * 86400e3).toISOString() });
  await db.from("giftcard_contacts").update({ last_seen_at: new Date().toISOString() }).eq("id", contactId);
  (await cookies()).set(cookieName(account.id), token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_DAYS * 86400 });
}

export async function requestCode(db: SupabaseClient, org: { id: string; name: string }, account: GcAccount, who: string): Promise<CodeResult> {
  const w = who.trim();
  const { data } = await db.from("giftcard_contacts").select("id, account_id, name, email, phone").eq("account_id", account.id).eq("active", true).limit(50);
  const contacts = (data ?? []) as GcContact[];
  let contact: GcContact | null = null;
  let channel: "sms" | "email" = "sms";
  const isEmail = EMAIL.test(w.toLowerCase());
  if (isEmail) { contact = contacts.find((c) => c.email?.toLowerCase() === w.toLowerCase()) ?? null; channel = "email"; }
  else if (ganLooksValid(w) && cleanGan(w).length >= 13) {
    // the card number: only if it's this account's card, and the code goes to the contact on file
    const { data: a } = await db.from("giftcard_accounts").select("id").eq("id", account.id).eq("gan_hash", ganHash(w)).maybeSingle();
    if (!a) return { ok: false, error: "That card number isn't this account's card." };
    const reachable = contacts.filter((c) => (c.phone && smsNumber(c.phone)) || c.email);
    if (!reachable.length) {
      // nobody's details on file yet: the card number is enough; they add their details once in
      let holder = contacts[0] ?? null;
      if (!holder) {
        const { data: made, error: e } = await db.from("giftcard_contacts").insert({ organisation_id: org.id, account_id: account.id, name: "Card holder" }).select("id, account_id, name, email, phone").single();
        if (e || !made) return { ok: false, error: "Sign-in isn't ready yet — please try again soon." };
        holder = made as GcContact;
      }
      await startSession(db, account, holder.id);
      return { ok: true, ticket: "", to: "", direct: true };
    }
    contacts.splice(0, contacts.length, ...reachable);
    if (contacts.length !== 1) return { ok: false, error: contacts.length ? "Enter your mobile number or email address instead." : "No one is set up to sign in yet — ask Bean Culture to add you." };
    contact = contacts[0];
    channel = contact.phone && smsNumber(contact.phone) ? "sms" : "email";
  } else if (smsNumber(w)) { contact = contacts.find((c) => samePhone(c.phone, w)) ?? null; channel = "sms"; }
  else return { ok: false, error: "Enter your card number, mobile number or email address." };

  const masked = (c: GcContact | null) => channel === "email" ? (c?.email ?? w).replace(/^(.).*(@.*)$/, "$1…$2") : `the mobile ending ${String(c?.phone ?? w).replace(/\D/g, "").slice(-3)}`;
  if (!contact) return { ok: true, ticket: randomBytes(16).toString("hex"), to: masked(null) }; // no hint who's listed
  const { count } = await db.from("giftcard_codes").select("id", { count: "exact", head: true }).eq("contact_id", contact.id).gt("created_at", new Date(Date.now() - 15 * 60e3).toISOString());
  if ((count ?? 0) >= 4) return { ok: false, error: "We've sent a few codes already — check your messages, or try again in 15 minutes." };
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const { data: row, error } = await db.from("giftcard_codes").insert({ organisation_id: org.id, contact_id: contact.id, hash: sha(`${contact.id}:${code}`), channel, expires_at: new Date(Date.now() + CODE_MINUTES * 60e3).toISOString() }).select("id").single();
  if (error) return { ok: false, error: "Sign-in isn't ready yet — please try again soon." };
  try {
    if (channel === "email") {
      if (!emailConfigured() || !contact.email) return { ok: false, error: "Email isn't set up — try your mobile number." };
      const text = `Your code to see the ${account.name} card with ${org.name} is ${code}. It expires in ${CODE_MINUTES} minutes.`;
      await sendEmail({ to: contact.email, subject: `${code} is your ${org.name} code`, text, html: `<p>${text}</p>`, fromName: org.name, orgId: org.id });
    } else {
      const tw = await loadTwilio(db, org.id);
      if (!tw || !contact.phone) return { ok: false, error: "Text messages aren't set up — use your email address instead." };
      await sendSms(tw, smsNumber(contact.phone)!, `${code} is your code to see the ${account.name} card with ${org.name}. It expires in ${CODE_MINUTES} minutes.`);
    }
  } catch { return { ok: false, error: "We couldn't send the code just now — please try again." }; }
  return { ok: true, ticket: row.id as string, to: masked(contact) };
}

export async function verifyCode(db: SupabaseClient, account: GcAccount, ticket: string, code: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const bad = { ok: false as const, error: "That code isn't right — check it, or ask for a new one." };
  if (!/^[0-9a-f-]{32,36}$/i.test(ticket) || !/^\d{6}$/.test(code.trim())) return bad;
  const { data: row } = await db.from("giftcard_codes").select("id, contact_id, hash, attempts, expires_at, used_at").eq("id", ticket).eq("organisation_id", account.organisation_id).maybeSingle().then((r) => r, () => ({ data: null }));
  if (!row || row.used_at) return bad;
  if (Date.parse(row.expires_at as string) < Date.now()) return { ok: false, error: "That code has expired — ask for a new one." };
  if (Number(row.attempts) >= 5) return { ok: false, error: "Too many tries — ask for a new code." };
  const { data: c } = await db.from("giftcard_contacts").select("id, account_id, active").eq("id", row.contact_id).maybeSingle();
  if (!c || c.account_id !== account.id || !c.active) return bad;
  const want = Buffer.from(row.hash as string), got = Buffer.from(sha(`${row.contact_id}:${code.trim()}`));
  if (want.length !== got.length || !timingSafeEqual(want, got)) { await db.from("giftcard_codes").update({ attempts: Number(row.attempts) + 1 }).eq("id", row.id); return bad; }
  const { data: claimed } = await db.from("giftcard_codes").update({ used_at: new Date().toISOString() }).eq("id", row.id).is("used_at", null).select("id");
  if (!claimed?.length) return bad;
  await startSession(db, account, row.contact_id as string);
  return { ok: true };
}

export async function signOut(db: SupabaseClient, account: GcAccount) {
  const jar = await cookies();
  const t = jar.get(cookieName(account.id))?.value;
  if (t) await db.from("giftcard_sessions").delete().eq("token_hash", sha(t));
  jar.delete(cookieName(account.id)); jar.delete(staffCookie(account.id));
}

/* office staff: "See what they see" */
const secret = () => process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.CRON_SECRET ?? "eventureos-gc";
const sign = (accountId: string, body: string) => createHmac("sha256", secret()).update(`gc.${accountId}.${body}`).digest("base64url");
export async function startStaffView(accountId: string, staffName: string, hours = 8) {
  const body = Buffer.from(JSON.stringify({ n: staffName.slice(0, 80), e: Date.now() + hours * 3600e3 })).toString("base64url");
  (await cookies()).set(staffCookie(accountId), `${body}.${sign(accountId, body)}`, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: hours * 3600 });
}

export interface GcViewer { contactId: string | null; name: string; staff: boolean; needsDetails?: boolean }
export async function currentViewer(db: SupabaseClient, account: GcAccount): Promise<GcViewer | null> {
  const jar = await cookies();
  const raw = jar.get(staffCookie(account.id))?.value;
  if (raw) {
    const [body, sig] = raw.split(".");
    const want = Buffer.from(sign(account.id, body ?? "")), got = Buffer.from(sig ?? "");
    if (body && sig && want.length === got.length && timingSafeEqual(want, got)) {
      try { const o = JSON.parse(Buffer.from(body, "base64url").toString()) as { n?: string; e?: number }; if (o.e && o.e > Date.now() && o.n) return { contactId: null, name: o.n, staff: true }; } catch { /* ignore */ }
    }
  }
  const t = jar.get(cookieName(account.id))?.value;
  if (!t || !/^[0-9a-f]{64}$/.test(t)) return null;
  const { data: s } = await db.from("giftcard_sessions").select("contact_id, expires_at").eq("token_hash", sha(t)).eq("organisation_id", account.organisation_id).maybeSingle();
  if (!s || Date.parse(s.expires_at as string) < Date.now()) return null;
  const { data: c } = await db.from("giftcard_contacts").select("id, account_id, name, active, phone, email").eq("id", s.contact_id).maybeSingle();
  if (!c || c.account_id !== account.id || !c.active) return null;
  return { contactId: c.id as string, name: c.name as string, staff: false, needsDetails: !c.phone && !c.email };
}
