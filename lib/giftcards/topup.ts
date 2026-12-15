import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadStripe } from "@/lib/payments/service";
import { chargeSavedCard, createCheckout, getCheckoutSession, getPaymentIntent, type CheckoutSession } from "@/lib/payments/stripe";
import { needsAutoTopup } from "./core";
import { loadCard, syncAccount } from "./square";

/**
 * Topping up a client's Square gift card: they pay by card through the business's Stripe, then the amount is loaded
 * onto the Square card. Optionally the card is kept for automatic top-ups when the balance runs low.
 */
export const TOPUP_MIN = 20, TOPUP_MAX = 2000;

export async function startTopup(db: SupabaseClient, org: { id: string; name: string; currency: string }, acct: { id: string; name: string; slug: string; stripe_customer_id: string | null },
  o: { cents: number; saveCard: boolean; byName: string; email: string | null; baseUrl: string }): Promise<string> {
  const dollars = o.cents / 100;
  if (!Number.isFinite(dollars) || dollars < TOPUP_MIN || dollars > TOPUP_MAX) throw new Error(`Top up between $${TOPUP_MIN} and $${TOPUP_MAX}.`);
  const cfg = await loadStripe(db, org.id);
  if (!cfg) throw new Error("Card payments aren't set up yet — please contact us to top up.");
  const { data: t, error } = await db.from("giftcard_topups").insert({ organisation_id: org.id, account_id: acct.id, amount_cents: o.cents, by_name: o.byName.slice(0, 80) }).select("id").single();
  if (error) throw new Error(error.message);
  const s = await createCheckout(cfg.secretKey, {
    amountCents: o.cents, currency: org.currency || "AUD", name: `${acct.name} — gift card top-up`, description: `Added to your ${org.name} gift card`, email: o.email,
    successUrl: `${o.baseUrl}/giftcard/${acct.slug}?topup={CHECKOUT_SESSION_ID}`, cancelUrl: `${o.baseUrl}/giftcard/${acct.slug}`,
    metadata: { eventureos_org_id: org.id, eventureos_giftcard_topup: t.id as string, eventureos_save_card: o.saveCard ? "1" : "0" },
    idempotencyKey: `gc-topup-${t.id}`, account: cfg.account, saveCard: o.saveCard ? { customerId: acct.stripe_customer_id } : null,
  });
  await db.from("giftcard_topups").update({ stripe_session_id: s.id }).eq("id", t.id);
  if (!s.url) throw new Error("Couldn't start the payment.");
  return s.url;
}

/** After payment (webhook, or the client landing back first): load the card once. Safe to call twice. */
export async function settleTopup(db: SupabaseClient, orgId: string, topupId: string, s: CheckoutSession): Promise<string> {
  if (s.payment_status !== "paid" || !s.payment_intent) return "not paid yet";
  const { data: t } = await db.from("giftcard_topups").select("id, account_id, amount_cents, status").eq("id", topupId).eq("organisation_id", orgId).maybeSingle();
  if (!t) return "no such top-up";
  if (t.status === "loaded") return "already loaded";
  const { data: claimed } = await db.from("giftcard_topups").update({ status: "paid", stripe_payment_intent: s.payment_intent }).eq("id", t.id).in("status", ["pending", "failed"]).select("id");
  if (!claimed?.length && t.status !== "paid") return "already handled";
  const { data: a } = await db.from("giftcard_accounts").select("id, name, square_gift_card_id").eq("id", t.account_id).single();
  // keep the card for automatic top-ups
  if (s.metadata?.eventureos_save_card === "1") {
    const cfg = await loadStripe(db, orgId);
    if (cfg) {
      const pi = await getPaymentIntent(cfg.secretKey, s.payment_intent, cfg.account).catch(() => null);
      const pm = pi && typeof pi.payment_method === "object" ? pi.payment_method : null;
      if (pi?.customer && pm?.id) await db.from("giftcard_accounts").update({ stripe_customer_id: pi.customer, card_payment_method: pm.id, card_brand: pm.card?.brand ?? null, card_last4: pm.card?.last4 ?? null }).eq("id", t.account_id);
    }
  }
  return loadPaid(db, orgId, { id: t.id as string, amount_cents: Number(t.amount_cents), account_id: t.account_id as string }, a?.square_gift_card_id as string, s.payment_intent, a?.name as string);
}

async function loadPaid(db: SupabaseClient, orgId: string, t: { id: string; amount_cents: number; account_id: string }, giftCardId: string, paymentId: string, name: string): Promise<string> {
  try {
    const act = await loadCard(db, orgId, giftCardId, t.amount_cents, { paymentId, reference: `Top-up ${name}` });
    await db.from("giftcard_topups").update({ status: "loaded", square_activity_id: act, loaded_at: new Date().toISOString(), error: null }).eq("id", t.id);
    await syncAccount(db, orgId, t.account_id, { deadlineMs: 15_000 }).catch(() => null);
    return "loaded";
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await db.from("giftcard_topups").update({ status: "failed", error: msg.slice(0, 300) }).eq("id", t.id);
    return `paid but not loaded: ${msg}`;
  }
}

/** Client landed back from Stripe: confirm without waiting for the webhook. */
export async function confirmTopupReturn(db: SupabaseClient, orgId: string, sessionId: string): Promise<string | null> {
  if (!/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return null;
  const cfg = await loadStripe(db, orgId);
  if (!cfg) return null;
  const s = await getCheckoutSession(cfg.secretKey, sessionId, cfg.account).catch(() => null);
  const id = s?.metadata?.eventureos_giftcard_topup;
  if (!s || !id || s.metadata?.eventureos_org_id !== orgId) return null;
  return settleTopup(db, orgId, id, s);
}

/** Automatic top-ups: any account below its threshold with a saved card gets charged and loaded. */
export async function runAutoTopups(db: SupabaseClient, orgId: string): Promise<string[]> {
  const out: string[] = [];
  const { data } = await db.from("giftcard_accounts").select("id, name, square_gift_card_id, auto_topup, auto_threshold_cents, auto_amount_cents, balance_cents, card_payment_method, stripe_customer_id").eq("organisation_id", orgId).eq("active", true).eq("auto_topup", true);
  const cfg = await loadStripe(db, orgId);
  for (const a of (data ?? []) as { id: string; name: string; square_gift_card_id: string; auto_topup: boolean; auto_threshold_cents: number | null; auto_amount_cents: number | null; balance_cents: number | null; card_payment_method: string | null; stripe_customer_id: string | null }[]) {
    if (!needsAutoTopup(a) || !cfg || !a.stripe_customer_id) continue;
    // never twice in a day
    const { count } = await db.from("giftcard_topups").select("id", { count: "exact", head: true }).eq("account_id", a.id).eq("auto", true).gt("created_at", new Date(Date.now() - 20 * 3600e3).toISOString());
    if ((count ?? 0) > 0) continue;
    const { data: t } = await db.from("giftcard_topups").insert({ organisation_id: orgId, account_id: a.id, amount_cents: a.auto_amount_cents, auto: true, by_name: "Automatic top-up" }).select("id").single();
    if (!t) continue;
    try {
      const pi = await chargeSavedCard(cfg.secretKey, { amountCents: a.auto_amount_cents!, currency: "AUD", customer: a.stripe_customer_id, paymentMethod: a.card_payment_method!, description: `${a.name} — automatic gift card top-up`,
        metadata: { eventureos_org_id: orgId, eventureos_giftcard_topup: t.id as string }, idempotencyKey: `gc-auto-${t.id}`, account: cfg.account });
      if (pi.status !== "succeeded") throw new Error(pi.last_payment_error?.message ?? `payment ${pi.status}`);
      await db.from("giftcard_topups").update({ status: "paid", stripe_payment_intent: pi.id }).eq("id", t.id);
      out.push(`${a.name}: ${await loadPaid(db, orgId, { id: t.id as string, amount_cents: a.auto_amount_cents!, account_id: a.id }, a.square_gift_card_id, pi.id, a.name)}`);
    } catch (e) {
      await db.from("giftcard_topups").update({ status: "failed", error: (e instanceof Error ? e.message : String(e)).slice(0, 300) }).eq("id", t.id);
      out.push(`${a.name}: automatic top-up failed`);
    }
  }
  return out;
}
