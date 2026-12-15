import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServiceClient } from "@/lib/integrations/runtime";
import { buildContext } from "@/lib/integrations/sync-runner";
import { xeroPut } from "@/lib/integrations/xero";
import { xeroReason } from "@/lib/integrations/xero-recode";
import { appBaseUrl } from "@/lib/integrations/registry";
import { createCheckout, toCents, verifyWebhook, type CheckoutSession } from "./stripe";

export interface StripeSettings { mode?: "live" | "test"; account_name?: string; xero_account?: string | null; connect?: boolean }
/** secretKey + account: with Stripe Connect it's the platform key acting on the connected account (Stripe-Account header). */
export interface StripeConfig { integrationId: string; secretKey: string; account: string | null; webhookSecret: string | null; settings: StripeSettings }

/** EventureOS's own Stripe platform (Connect). Set in Vercel: STRIPE_SECRET_KEY, STRIPE_CONNECT_CLIENT_ID, STRIPE_WEBHOOK_SECRET. */
export function platformStripe() {
  const key = process.env.STRIPE_SECRET_KEY?.trim() || null;
  const clientId = process.env.STRIPE_CONNECT_CLIENT_ID?.trim() || null;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim() || null;
  return { key, clientId, webhookSecret, ready: !!(key && clientId), missing: [!key && "STRIPE_SECRET_KEY", !clientId && "STRIPE_CONNECT_CLIENT_ID", !webhookSecret && "STRIPE_WEBHOOK_SECRET"].filter(Boolean) as string[] };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The organisation's Stripe keys (service role only). Null when Stripe isn't connected. */
export async function loadStripe(db: SupabaseClient, orgId: string): Promise<StripeConfig | null> {
  const { data: integ } = await db.from("integrations").select("id, status, settings, external_account_id").eq("organisation_id", orgId).eq("provider", "stripe").maybeSingle();
  if (!integ || integ.status !== "connected") return null;
  const settings = (integ.settings ?? {}) as StripeSettings;
  if (settings.connect) {
    const p = platformStripe();
    if (!p.key || !integ.external_account_id) return null;
    return { integrationId: integ.id as string, secretKey: p.key, account: integ.external_account_id as string, webhookSecret: p.webhookSecret, settings };
  }
  const { data: tok, error } = await db.rpc("service_get_integration_tokens", { p_integration_id: integ.id });
  if (error) throw new Error(`Couldn't read the Stripe keys: ${error.message}`);
  const row = (Array.isArray(tok) ? tok[0] : tok) as { access_token: string | null; refresh_token: string | null } | undefined;
  if (!row?.access_token) return null;
  return { integrationId: integ.id as string, secretKey: row.access_token, account: null, webhookSecret: row.refresh_token, settings };
}

export interface PayInvoice {
  id: string; number: string | null; kind: string; total: number; amount_paid: number; balance: number; status: string; due_date: string | null; issue_date: string | null;
  currency: string; xero_invoice_id: string | null; organisation_id: string; customer_id: string; event_id: string | null; customer: { name: string; email: string | null } | null;
  event: { name: string; event_date: string | null } | null;
  org: { name: string; slug: string; logo_url: string | null; brand_colour: string | null; contact_email: string | null; contact_phone: string | null };
}

/** Look up an invoice by its pay link token. Only what the payer needs to see. */
export async function invoiceByToken(token: string): Promise<{ inv: PayInvoice; stripeReady: boolean } | null> {
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const db = createServiceClient();
  const { data } = await db.from("invoices")
    .select("id, number, kind, total, amount_paid, balance, status, due_date, issue_date, currency, xero_invoice_id, organisation_id, customer_id, event_id, customer:customers(name, email), event:events(name, event_date), org:organisations(name, slug, logo_url, brand_colour, contact_email, contact_phone)")
    .eq("pay_token", token).maybeSingle();
  if (!data) return null;
  const inv = data as unknown as PayInvoice;
  const { data: integ } = await db.from("integrations").select("status").eq("organisation_id", inv.organisation_id).eq("provider", "stripe").maybeSingle();
  return { inv, stripeReady: integ?.status === "connected" };
}

export const payable = (inv: Pick<PayInvoice, "status" | "balance">) => !["draft", "void", "paid"].includes(inv.status) && Number(inv.balance) > 0;

/** Create a Stripe Checkout for the invoice's balance and return its URL. */
export async function startCheckout(token: string): Promise<string> {
  const found = await invoiceByToken(token);
  if (!found) throw new Error("This payment link isn't valid.");
  const { inv } = found;
  if (!payable(inv)) throw new Error(inv.status === "paid" ? "This invoice is already paid — thank you." : "This invoice can't be paid online.");
  const db = createServiceClient();
  const cfg = await loadStripe(db, inv.organisation_id);
  if (!cfg) throw new Error(`${inv.org.name} hasn't set up card payments yet. Please contact them to pay.`);
  const amount = Number(inv.balance);
  const base = appBaseUrl();
  const name = `${inv.org.name} — invoice ${inv.number ?? ""}`.trim();
  const session = await createCheckout(cfg.secretKey, {
    amountCents: toCents(amount), currency: inv.currency || "AUD", name,
    description: inv.event ? `${inv.event.name}${inv.event.event_date ? ` · ${inv.event.event_date}` : ""}` : undefined,
    email: inv.customer?.email ?? null,
    successUrl: `${base}/pay/${token}?paid=1`, cancelUrl: `${base}/pay/${token}`,
    metadata: { eventureos_invoice_id: inv.id, eventureos_org_id: inv.organisation_id, invoice_number: inv.number ?? "" },
    // Same invoice + same amount within a minute reuses one session (double-clicks)
    idempotencyKey: `inv-${inv.id}-${toCents(amount)}-${Math.floor(Date.now() / 60000)}`,
    account: cfg.account,
  });
  if (!session.url) throw new Error("Stripe didn't return a payment page. Please try again.");
  return session.url;
}

/** Send a card payment to Xero against the organisation's Stripe clearing account. Returns the Xero PaymentID. */
async function pushToXero(db: SupabaseClient, orgId: string, xeroInvoiceId: string, amount: number, date: string, reference: string, account: string) {
  const ctx = await buildContext(db, "service", orgId, "xero", null);
  const acct = UUID.test(account) ? { AccountID: account } : { Code: account };
  // Xero's own reason (e.g. "Payment amount exceeds the amount outstanding"), not the raw JSON — it's shown to you and kept short
  const res = await xeroPut<{ Payments?: { PaymentID: string }[] }>(ctx, "/Payments", {
    Payments: [{ Invoice: { InvoiceID: xeroInvoiceId }, Account: acct, Date: date, Amount: amount, Reference: reference }],
  }).catch((e) => { throw new Error(`Xero: ${xeroReason(e)}`); });
  const id = res.Payments?.[0]?.PaymentID;
  if (!id) throw new Error("Xero didn't return a payment id");
  return id;
}

type StripeEvent = { type: string; account?: string; data: { object: CheckoutSession & { id: string } } };

/** Webhook for an organisation that connected with its own API keys (…/api/stripe/webhook/<org id>). */
export async function handleStripeWebhook(orgId: string, rawBody: string, signature: string | null): Promise<string> {
  if (!UUID.test(orgId)) throw new Error("Unknown organisation");
  const db = createServiceClient();
  const cfg = await loadStripe(db, orgId);
  if (!cfg?.webhookSecret || cfg.settings.connect) throw new Error("Stripe isn't connected for this organisation (or the webhook secret is missing)");
  const event = verifyWebhook<StripeEvent>(rawBody, signature, cfg.webhookSecret);
  return processEvent(db, orgId, cfg, event);
}

/** Platform (Connect) webhook: one endpoint for every connected account (…/api/stripe/webhook). */
export async function handlePlatformWebhook(rawBody: string, signature: string | null): Promise<string> {
  const p = platformStripe();
  if (!p.webhookSecret) throw new Error("STRIPE_WEBHOOK_SECRET isn't set");
  const event = verifyWebhook<StripeEvent>(rawBody, signature, p.webhookSecret);
  if (!event.account) return `ignored ${event.type} (platform account event)`;
  const db = createServiceClient();
  const { data: integ } = await db.from("integrations").select("id, organisation_id, status").eq("provider", "stripe").eq("external_account_id", event.account).eq("settings->>connect", "true").maybeSingle();
  if (!integ) return `ignored ${event.type} (${event.account} isn't connected to an organisation)`;
  if (event.type === "account.application.deauthorized") {
    await db.from("integrations").update({ status: "disconnected", last_error: "Disconnected from the Stripe dashboard" }).eq("id", integ.id);
    await db.from("activity_logs").insert({ organisation_id: integ.organisation_id, actor_type: "system", actor_label: "Stripe", action: "integration.disconnected",
      entity_type: "integration", entity_id: integ.id, summary: "Stripe was disconnected from the Stripe dashboard — card payments are off" });
    return "disconnected";
  }
  const cfg = await loadStripe(db, integ.organisation_id as string);
  if (!cfg) return "organisation's Stripe isn't active";
  return processEvent(db, integ.organisation_id as string, cfg, event);
}

async function processEvent(db: SupabaseClient, orgId: string, cfg: StripeConfig, event: StripeEvent): Promise<string> {
  if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") return `ignored ${event.type}`;
  const s = event.data.object;
  // A card saved for a payment plan that starts later (no payment now)
  if ((s as { mode?: string }).mode === "setup") {
    if (s.metadata?.eventureos_org_id !== orgId || s.metadata?.eventureos_plan !== "1") return "not an EventureOS card setup";
    const { finishPlanCheckout } = await import("./plan-checkout");
    return finishPlanCheckout(db, orgId, cfg, s as CheckoutSession & { id: string; mode?: string; setup_intent?: string | null });
  }
  if (s.payment_status !== "paid") return "not paid yet";
  if (s.metadata?.eventureos_org_id === orgId && s.metadata?.eventureos_giftcard_topup) {
    // A client topping up their Square gift card (lib/giftcards)
    const { settleTopup } = await import("@/lib/giftcards/topup");
    return settleTopup(db, orgId, s.metadata.eventureos_giftcard_topup, s);
  }
  if (s.metadata?.eventureos_org_id === orgId && (s.metadata?.eventureos_booking_id || s.metadata?.eventureos_gift_id)) {
    // Course bookings and gift certificates (lib/bookings)
    const bookings = await import("@/lib/bookings/server");
    const session = s as CheckoutSession & { id: string };
    return s.metadata.eventureos_booking_id
      ? bookings.confirmPaidBooking(db, orgId, s.metadata.eventureos_booking_id, session)
      : bookings.activateGift(db, orgId, s.metadata.eventureos_gift_id, session);
  }
  if (s.metadata?.eventureos_org_id === orgId && s.metadata?.eventureos_shop_checkout) {
    // Coffee shop orders, subscriptions and gift cards (lib/shop)
    const shop = await import("@/lib/shop/server");
    return shop.settleShopCheckout(db, orgId, s.metadata.eventureos_shop_checkout, s as CheckoutSession & { id: string });
  }
  if (s.metadata?.eventureos_org_id === orgId && (s.metadata?.eventureos_learn_access || s.metadata?.eventureos_learn_hire)) {
    // Online course passes and training-room hires (lib/learn)
    const learn = await import("@/lib/learn/server");
    const session = s as CheckoutSession & { id: string };
    return s.metadata.eventureos_learn_access
      ? learn.settleLearnCheckout(db, orgId, s.metadata.eventureos_learn_access, session)
      : learn.settleHire(db, orgId, s.metadata.eventureos_learn_hire, session);
  }
  if (s.metadata?.eventureos_org_id === orgId && s.metadata?.eventureos_wholesale_order) {
    // Wholesale orders placed on a customer's ordering link (lib/wholesale)
    const ws = await import("@/lib/wholesale/orders");
    return ws.settleWholesaleCheckout(db, orgId, s.metadata.eventureos_wholesale_order, s as CheckoutSession & { id: string });
  }
  // Several invoices paid at once (taken over the phone from Accounts)
  if (s.metadata?.eventureos_org_id === orgId && s.metadata?.eventureos_invoice_ids) {
    const ids = s.metadata.eventureos_invoice_ids.split(",").filter((x) => UUID.test(x));
    const cents = (s.metadata.eventureos_alloc ?? "").split(",").map((x) => Number(x));
    const pi = s.payment_intent ?? s.id;
    const out: string[] = [];
    for (const [k, id] of ids.entries()) {
      const amt = (Number.isFinite(cents[k]) ? cents[k] : 0) / 100;
      if (amt <= 0) continue;
      out.push(await recordCardPayment(db, orgId, cfg, { invoiceId: id, amount: amt, createdSec: s.created, key: k ? `${pi}#${k}` : pi, payer: s.customer_details?.name ?? null }));
    }
    if (s.metadata.eventureos_save_card === "1" && s.metadata.eventureos_customer && s.payment_intent) {
      const { saveCardFromPayment } = await import("./phone");
      await saveCardFromPayment(db, orgId, cfg, s.metadata.eventureos_customer, s.payment_intent, s.metadata.eventureos_consent ?? null, s.metadata.eventureos_staff ?? null).catch(() => undefined);
    }
    // the first payment of a payment plan: set up the rest of the plan
    if (s.metadata.eventureos_plan === "1") {
      const { finishPlanCheckout } = await import("./plan-checkout");
      out.push(await finishPlanCheckout(db, orgId, cfg, s as CheckoutSession & { id: string }).catch((e) => `plan not set up: ${e instanceof Error ? e.message : String(e)}`));
    }
    return out.join("; ") || "nothing to record";
  }
  const invoiceId = s.metadata?.eventureos_invoice_id;
  if (!invoiceId || s.metadata?.eventureos_org_id !== orgId) return "not an EventureOS payment";
  const pi = s.payment_intent ?? s.id;
  return recordCardPayment(db, orgId, cfg, { invoiceId, amount: (s.amount_total ?? 0) / 100, createdSec: s.created, key: pi, payer: s.customer_details?.name ?? null });
}

/**
 * Record a card payment on an invoice (once — `key` is the Stripe payment id) and send it to Xero when the invoice
 * is in Xero. Used by Stripe Checkout (webhook) and by charging a card on file from Accounts.
 */
export async function recordCardPayment(db: SupabaseClient, orgId: string, cfg: StripeConfig, p: { invoiceId: string; amount: number; createdSec: number; key: string; payer: string | null }): Promise<string> {
  const pi = p.key;
  const { data: dupe } = await db.from("payments").select("id").eq("organisation_id", orgId).eq("stripe_payment_intent", pi).maybeSingle();
  if (dupe) return "already recorded";
  const { data: inv } = await db.from("invoices").select("id, number, xero_invoice_id, organisation_id").eq("id", p.invoiceId).eq("organisation_id", orgId).maybeSingle();
  if (!inv) throw new Error("Invoice not found");

  const amount = p.amount;
  const { data: org } = await db.from("organisations").select("timezone").eq("id", orgId).single();
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: (org?.timezone as string) || "Australia/Sydney" }).format(new Date(p.createdSec * 1000));
  let xeroId: string | null = null, xeroErr: string | null = null;
  if (inv.xero_invoice_id && cfg.settings.mode === "test") {
    xeroErr = "Stripe is in test mode, so this test payment was not sent to Xero";
  } else if (inv.xero_invoice_id) {
    const account = cfg.settings.xero_account?.trim();
    if (!account) xeroErr = "no Xero account chosen for Stripe payments";
    else {
      try { xeroId = await pushToXero(db, orgId, inv.xero_invoice_id as string, amount, date, `Stripe ${pi.replace(/#\d+$/, "")}`, account); }
      catch (e) { xeroErr = e instanceof Error ? e.message : String(e); }
    }
  }
  const { error } = await db.rpc("record_stripe_payment", {
    p_invoice_id: inv.id, p_amount: amount, p_paid_at: new Date(p.createdSec * 1000).toISOString(), p_payment_intent: pi,
    p_payer: p.payer, p_xero_payment_id: xeroId, p_xero_error: xeroErr,
  });
  if (error) throw new Error(`Couldn't record the payment: ${error.message}`);
  // An online hire held while the customer paid its deposit is now booked
  await db.from("hire_bookings").update({ status: "booked", updated_at: new Date().toISOString() }).eq("organisation_id", orgId).eq("invoice_id", inv.id).eq("status", "reservation")
    .then(() => undefined, () => undefined);
  // a follow-up reminder for this invoice closes itself once it's paid
  try { const { closePaidInvoiceTasks } = await import("@/lib/tasks/auto-close"); await closePaidInvoiceTasks(db, orgId, [inv.id as string]); } catch { /* the next sync does it */ }
  // a suspended hosting site paid by this invoice comes back online now (not at the next daily check)
  try { const { reopenPaidHosting } = await import("@/lib/hosting/server"); await reopenPaidHosting(db, orgId, inv.id as string); } catch { /* the daily hosting check does it */ }
  return `recorded ${amount} on ${inv.number ?? inv.id}${xeroId ? " (Xero)" : xeroErr ? ` (Xero failed: ${xeroErr})` : ""}`;
}

/** Retry Stripe payments that didn't reach Xero (called from the Xero sync). */
export async function retryStripePaymentsToXero(db: SupabaseClient, orgId: string): Promise<number> {
  const cfg = await loadStripe(db, orgId);
  const account = cfg?.settings.xero_account?.trim();
  if (!cfg || !account || cfg.settings.mode === "test") return 0;
  const { data: raw, error } = await db.from("payments").select("id, amount, paid_at, stripe_payment_intent, xero_push_error, invoice:invoices!inner(xero_invoice_id)")
    .eq("organisation_id", orgId).not("stripe_payment_intent", "is", null).is("xero_payment_id", null).not("invoice.xero_invoice_id", "is", null).limit(50);
  if (error) throw new Error(`couldn't load card payments waiting for Xero: ${error.message}`);
  // test-mode payments never go to Xero
  const data = ((raw ?? []) as { xero_push_error: string | null }[]).filter((p) => !/^Stripe is in test mode/i.test(p.xero_push_error ?? "")).slice(0, 20);
  const { data: org } = await db.from("organisations").select("timezone").eq("id", orgId).single();
  let n = 0;
  for (const p of (data ?? []) as unknown as { id: string; amount: number; paid_at: string; stripe_payment_intent: string; invoice: { xero_invoice_id: string } }[]) {
    const date = new Intl.DateTimeFormat("en-CA", { timeZone: (org?.timezone as string) || "Australia/Sydney" }).format(new Date(p.paid_at));
    try {
      const id = await pushToXero(db, orgId, p.invoice.xero_invoice_id, Number(p.amount), date, `Stripe ${p.stripe_payment_intent}`, account);
      await db.from("payments").update({ xero_payment_id: id, xero_push_error: null }).eq("id", p.id);
      n++;
    } catch (e) {
      await db.from("payments").update({ xero_push_error: (e instanceof Error ? e.message : String(e)).slice(0, 300) }).eq("id", p.id);
    }
  }
  return n;
}
