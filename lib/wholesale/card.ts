import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSetupCheckout, createStripeCustomer, getCheckoutSession, getSetupIntent } from "@/lib/payments/stripe";
import { loadStripe } from "@/lib/payments/service";
import { orderLink, type WsCustomer, type WsOrg } from "./orders";

/**
 * Card on file for wholesale card customers: saved through Stripe's own card page (setup mode — no payment), kept on
 * the business's Stripe as a customer + payment method, and charged on each order (lib/wholesale/orders.ts).
 * We only store Stripe's ids and the brand, last 4 digits and expiry — never the card number.
 */
export async function startCardSetup(db: SupabaseClient, token: string, c: WsCustomer, org: WsOrg): Promise<string> {
  const cfg = await loadStripe(db, org.id);
  if (!cfg) throw new Error(`Card payments aren't set up yet — please contact ${org.name}.`);
  const { data: k } = await db.from("wholesale_customers").select("stripe_customer_id").eq("id", c.id).single();
  let customer = k?.stripe_customer_id as string | null;
  if (!customer) {
    const sc = await createStripeCustomer(cfg.secretKey, { name: c.name, email: c.billing_email || c.email, metadata: { eventureos_wholesale_customer: c.id, eventureos_org_id: org.id }, idempotencyKey: `wholesale-customer-${c.id}`, account: cfg.account });
    customer = sc.id;
    await db.from("wholesale_customers").update({ stripe_customer_id: customer }).eq("id", c.id);
  }
  const back = `${orderLink(token)}/account`;
  const cs = await createSetupCheckout(cfg.secretKey, {
    customer, currency: org.currency, successUrl: `${back}?card={CHECKOUT_SESSION_ID}`, cancelUrl: `${back}?card=cancelled`,
    metadata: { eventureos_wholesale_customer: c.id, eventureos_org_id: org.id }, idempotencyKey: `wholesale-card-${c.id}-${Date.now()}`, account: cfg.account,
  });
  if (!cs.url) throw new Error("Stripe didn't return the card page — please try again.");
  return cs.url;
}

/** Back from Stripe's card page: remember the new card (safe to call twice). */
export async function finishCardSetup(db: SupabaseClient, c: WsCustomer, org: WsOrg, sessionId: string): Promise<{ ok: boolean; message: string }> {
  if (!/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return { ok: false, message: "That card link isn't valid." };
  const cfg = await loadStripe(db, org.id);
  if (!cfg) return { ok: false, message: "Card payments aren't set up." };
  const s = await getCheckoutSession(cfg.secretKey, sessionId, cfg.account) as unknown as { setup_intent?: string | null; customer?: string | null; metadata?: Record<string, string> };
  if (s.metadata?.eventureos_wholesale_customer !== c.id || !s.setup_intent) return { ok: false, message: "That card wasn't saved — please try again." };
  const si = await getSetupIntent(cfg.secretKey, s.setup_intent, cfg.account);
  const pm = typeof si.payment_method === "string" ? { id: si.payment_method, card: null } : si.payment_method;
  if (si.status !== "succeeded" || !pm?.id) return { ok: false, message: "The card wasn't confirmed — please try again." };
  const card = pm.card ?? null;
  await db.from("wholesale_customers").update({
    card_payment_method: pm.id, card_brand: card?.brand ?? null, card_last4: card?.last4 ?? null,
    card_exp: card?.exp_month && card?.exp_year ? `${String(card.exp_month).padStart(2, "0")}/${String(card.exp_year).slice(-2)}` : null,
    card_saved_at: new Date().toISOString(), ...(si.customer ? { stripe_customer_id: si.customer } : {}),
  }).eq("id", c.id);
  return { ok: true, message: `Card ending ${card?.last4 ?? "…"} saved — it's charged when you place each order.` };
}
