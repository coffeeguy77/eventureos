import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { buildContext, runProviderSync, type SyncOutcome } from "@/lib/integrations/sync-runner";
import { createServiceClient, serviceRoleConfigured } from "@/lib/integrations/runtime";
import type { LiveProviderId } from "@/lib/integrations/registry";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Background sync for Gmail, Google Calendar, Xero and Square sales (Business Sales) — Vercel Cron (vercel.json — daily at 17:00 UTC on the Hobby plan; more often on Pro).
 * Vercel sends `Authorization: Bearer ${CRON_SECRET}` when CRON_SECRET is set on the project.
 * Database-only automations (quote follow-ups, overdue invoices, expiry) already run in pg_cron — not here.
 */
function authorised(req: NextRequest) {
  // CRON_SECRET: Vercel Cron (daily). SYNC_TRIGGER_SECRET: Supabase pg_cron, every few minutes (see migration 0029).
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  for (const secret of [process.env.CRON_SECRET?.trim(), process.env.SYNC_TRIGGER_SECRET?.trim()]) {
    if (!secret) continue;
    const expected = Buffer.from(`Bearer ${secret}`);
    if (given.length === expected.length && timingSafeEqual(given, expected)) return true;
  }
  return false;
}

const PROVIDERS: LiveProviderId[] = ["gmail", "gmail2", "google_calendar", "xero", "square"];

export async function GET(req: NextRequest) {
  const t0 = Date.now();
  if (!process.env.CRON_SECRET?.trim() && !process.env.SYNC_TRIGGER_SECRET?.trim()) {
    return NextResponse.json({ ok: false, error: "CRON_SECRET is not set — background sync is disabled." }, { status: 503 });
  }
  if (!authorised(req)) return NextResponse.json({ ok: false, error: "Unauthorised" }, { status: 401 });

  if (!serviceRoleConfigured()) {
    return NextResponse.json({
      ok: true, ran: 0,
      note: "Background sync needs SUPABASE_SERVICE_ROLE_KEY. Until it is set, managers can use “Sync now” in Settings → Integrations.",
    });
  }

  // ?providers=gmail,google_calendar limits a run (the frequent email sync); no parameter = everything
  const only = (req.nextUrl.searchParams.get("providers") ?? "").split(",").map((x) => x.trim()).filter((x): x is LiveProviderId => PROVIDERS.includes(x as LiveProviderId));
  // the second Gmail account's rules run with the frequent Gmail sync
  const providers: LiveProviderId[] = only.length ? (only.includes("gmail") && !only.includes("gmail2") ? [...only, "gmail2"] : only) : PROVIDERS;

  let db;
  try { db = createServiceClient(); } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[cron/sync] service client:", msg);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
  // Email: forwarding addresses (Resend receiving + webhook) and businesses' own sending domains waiting for DNS
  let emailSetup: unknown = null;
  try {
    const { ensureInboundSetup } = await import("@/lib/email/inbound");
    const { checkPendingDomains } = await import("@/lib/email/domains");
    emailSetup = { inbound: await ensureInboundSetup(db), domains: await checkPendingDomains(db) };
  } catch (e) { emailSetup = { error: e instanceof Error ? e.message : String(e) }; }
  if (req.nextUrl.searchParams.get("providers") === "email_setup") return NextResponse.json({ ok: true, emailSetup });
  // Regular staff shifts: keep them filled 8 weeks ahead (and on the staff member's calendar)
  try {
    const { fillSeries } = await import("@/lib/crew/custom-shifts");
    const { data: ser } = await db.from("staff_shift_series").select("organisation_id, org:organisations(timezone)").eq("active", true);
    const orgs = new Map(((ser ?? []) as unknown as { organisation_id: string; org: { timezone: string } | null }[]).map((r) => [r.organisation_id, r.org?.timezone ?? "Australia/Sydney"]));
    for (const [orgId, tz] of orgs) await fillSeries(db, orgId, tz).catch((e) => console.error("[cron/sync] regular shifts:", e));
  } catch (e) { console.error("[cron/sync] regular shifts:", e); }

  // Café roster payslips from Xero Payroll (daily full run only)
  if (!only.length) try {
    const { data: xs } = await db.from("integrations").select("organisation_id, scopes").eq("provider", "xero").in("status", ["connected", "syncing", "error"]);
    const { syncPayslips } = await import("@/lib/roster/payslips");
    for (const x of (xs ?? []) as { organisation_id: string; scopes: string[] | null }[]) {
      if (!(x.scopes ?? []).includes("payroll.payslip.read")) continue;
      const ctx = await buildContext(db, "service", x.organisation_id, "xero", null).catch(() => null);
      if (ctx) await syncPayslips(db, ctx, x.organisation_id).catch((e) => console.error("[cron/sync] payslips:", e));
    }
  } catch (e) { console.error("[cron/sync] payslips:", e); }

  // Gift card accounts: copy each card's activity from Square, run automatic top-ups, send last month's summaries
  let giftcards: unknown = null;
  if (!only.length) try {
    const { data: accts } = await db.from("giftcard_accounts").select("id, organisation_id").eq("active", true).not("square_gift_card_id", "is", null);
    const byOrg = new Map<string, string[]>();
    for (const a of (accts ?? []) as { id: string; organisation_id: string }[]) byOrg.set(a.organisation_id, [...(byOrg.get(a.organisation_id) ?? []), a.id]);
    const out: Record<string, unknown> = {};
    if (byOrg.size) {
      const { syncAccount } = await import("@/lib/giftcards/square");
      const { runAutoTopups } = await import("@/lib/giftcards/topup");
      const { sendMonthlySummaries } = await import("@/lib/giftcards/summary");
      for (const [orgId, ids] of byOrg) {
        const r: Record<string, unknown> = {};
        for (const id of ids) r[id] = await syncAccount(db, orgId, id, { deadlineMs: 40_000 }).catch(async (e) => { const m = e instanceof Error ? e.message : String(e); await db.from("giftcard_accounts").update({ sync_error: m.slice(0, 300) }).eq("id", id); return { error: m }; });
        r.auto = await runAutoTopups(db, orgId).catch((e) => String(e));
        const { data: o } = await db.from("organisations").select("id, name, timezone, brand_colour, logo_url").eq("id", orgId).single();
        if (o) {
          const today = new Intl.DateTimeFormat("en-CA", { timeZone: (o.timezone as string) || "Australia/Sydney", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
          r.summaries = await sendMonthlySummaries(db, o as { id: string; name: string; timezone: string | null; brand_colour: string | null; logo_url: string | null }, today).catch((e) => String(e));
        }
        out[orgId] = r;
      }
    }
    giftcards = out;
  } catch (e) { giftcards = { error: e instanceof Error ? e.message : String(e) }; }

  // Business Sales: refresh the last 3 months of Xero supplier spend and income every night, so listings
  // and divisions don't go stale between manual refreshes (daily full run only; orgs with Business Sales units).
  let salesXero: unknown = null;
  if (!only.length) try {
    const { data: units } = await db.from("sale_units").select("organisation_id");
    const orgIds = new Set(((units ?? []) as { organisation_id: string }[]).map((u) => u.organisation_id));
    const out: Record<string, unknown> = {};
    if (orgIds.size) {
      const { syncXeroSpend } = await import("@/lib/sales/xero-spend");
      const { syncXeroIncome } = await import("@/lib/sales/xero-income");
      for (const orgId of orgIds) {
        const ctx = await buildContext(db, "service", orgId, "xero", null).catch(() => null);
        if (!ctx) continue;
        try {
          const sp = await syncXeroSpend(ctx, 3);
          const inc = await syncXeroIncome(ctx, 3).catch((e) => ({ error: e instanceof Error ? e.message : String(e) }));
          out[orgId] = { suppliers: sp.suppliers, income: inc };
        } catch (e) { out[orgId] = { error: e instanceof Error ? e.message : String(e) }; }
      }
    }
    salesXero = out;
  } catch (e) { salesXero = { error: e instanceof Error ? e.message : String(e) }; }

  // Café roster: "running late?" texts and shift reminders (quietly nothing before the 0087 update)
  let rosterJobs: unknown = null;
  try {
    const { runRosterJobs } = await import("@/lib/roster/jobs");
    rosterJobs = await runRosterJobs(db);
  } catch (e) { rosterJobs = { error: e instanceof Error ? e.message : String(e) }; }

  // Cart Club: follow-ups for quotes not booked a week out, and month-end invoices (quietly nothing before the 0101 update)
  let clubJobs: unknown = null;
  try {
    const { runClubJobs } = await import("@/lib/club/server");
    clubJobs = await runClubJobs(db);
  } catch (e) { clubJobs = { error: e instanceof Error ? e.message : String(e) }; }

  // Test & Tag: a daily note of what needs retagging (quietly nothing before the 0102 update)
  let testTag: unknown = null;
  try { const { runTestTagJobs } = await import("@/lib/testtag/server"); testTag = await runTestTagJobs(db); } catch (e) { testTag = { error: e instanceof Error ? e.message : String(e) }; }

  // The morning email: enquiries and customers waiting on a reply (daily full run only, once a day)
  let unanswered: unknown = null;
  if (!only.length) try { const { runUnansweredDigest } = await import("@/lib/enquiries/digest"); unanswered = await runUnansweredDigest(db); } catch (e) { unanswered = { error: e instanceof Error ? e.message : String(e) }; }

  // Upcoming jobs not paid yet: tell the office a week out and 2 days out
  let unpaidJobs: unknown = null;
  try { const { runUnpaidJobAlerts } = await import("@/lib/invoices/unpaid-jobs"); unpaidJobs = await runUnpaidJobAlerts(db); } catch (e) { unpaidJobs = { error: e instanceof Error ? e.message : String(e) }; }

  // Course bookings: reminders, thank-yous, scheduled gift certificates, unpaid seat holds (quietly nothing before the 0049 update)
  let bookingJobs: unknown = null;
  try {
    const { runBookingJobs } = await import("@/lib/bookings/server");
    bookingJobs = await runBookingJobs(db);
  } catch (e) { bookingJobs = { error: e instanceof Error ? e.message : String(e) }; }

  // Barista job board: welcome letters (in small batches) and closing jobs whose dates have passed
  let jobBoard: unknown = null;
  try {
    const { runJobBoardJobs } = await import("@/lib/jobs/server");
    jobBoard = await runJobBoardJobs(db);
  } catch (e) { jobBoard = { error: e instanceof Error ? e.message : String(e) }; }

  // Coffee shop: subscription deliveries due (card charged / prepaid used), pauses ending, unfinished checkouts, scheduled gift cards.
  // Subscriptions still billed by WooCommerce are never charged here.
  let shopJobs: unknown = null;
  if (!only.length) try {
    const { runShopJobs } = await import("@/lib/shop/server");
    shopJobs = await runShopJobs(db);
  } catch (e) { shopJobs = { error: e instanceof Error ? e.message : String(e) }; }

  // Pricing: new supplier invoices from Gmail (businesses with suppliers set up; quietly nothing before the 0070 update)
  let pricingJobs: unknown = null;
  if (!only.length) try {
    const { data: ps, error: psErr } = await db.from("price_suppliers").select("organisation_id").eq("active", true);
    if (!psErr) {
      const { syncSupplierInvoices } = await import("@/lib/pricing/sync");
      const { orgAiKey } = await import("@/lib/ai/key");
      const out: Record<string, unknown> = {};
      for (const orgId of new Set(((ps ?? []) as { organisation_id: string }[]).map((r) => r.organisation_id))) {
        for (const mailbox of ["gmail", "gmail2"] as const) {
          try {
            const ctx = await buildContext(db, "service", orgId, mailbox, null);
            const r = await syncSupplierInvoices(ctx, { aiKey: await orgAiKey(orgId) });
            out[`${orgId}:${mailbox}`] = { imported: r.imported, failed: r.failed, more: r.more };
          } catch (e) { out[`${orgId}:${mailbox}`] = { error: e instanceof Error ? e.message : String(e) }; }
        }
      }
      pricingJobs = out;
    }
  } catch (e) { pricingJobs = { error: e instanceof Error ? e.message : String(e) }; }

  // Online course (Learn): end passes that have run out, renew monthly plans (only while the business has it switched on)
  let learn: unknown = null;
  try {
    const { runLearnJobs } = await import("@/lib/learn/server");
    learn = await runLearnJobs(db);
  } catch (e) { learn = { error: e instanceof Error ? e.message : String(e) }; }

  // Website "come back and finish" reminders — only for businesses that switched them on (off by default)
  let reminders: unknown = null;
  if (!only.length) try {
    const { runReminders } = await import("@/lib/reminders/server");
    reminders = await runReminders(db);
  } catch (e) { reminders = { error: e instanceof Error ? e.message : String(e) }; }

  // Payment reminders (before the event / overdue) — only businesses that switched them on; sends 9am–5pm their time
  let paymentReminders: unknown = null;
  try {
    const { runPaymentReminders } = await import("@/lib/invoices/reminders-run");
    paymentReminders = await runPaymentReminders(db);
  } catch (e) { paymentReminders = { error: e instanceof Error ? e.message : String(e) }; }

  // Accounts: account-keeping fees that have fallen due on overdue invoices (businesses that charge them automatically; daily full run only)
  let autoFees: unknown = null;
  if (!only.length) try { const { runAutoFees } = await import("@/lib/accounts/fees-run"); autoFees = await runAutoFees(db); } catch (e) { autoFees = { error: e instanceof Error ? e.message : String(e) }; }
  let feeNotices: unknown = null;
  if (!only.length) try { const { runFeeNotices } = await import("@/lib/accounts/fees-run"); feeNotices = await runFeeNotices(db); } catch (e) { feeNotices = { error: e instanceof Error ? e.message : String(e) }; }

  // Accounts: on the day a customer promised to pay, email them the invoice with its pay link (8am–5pm their time)
  let promiseReminders: unknown = null;
  let planCharges: unknown = null;
  let paidFollowUps: unknown = null;
  try {
    const { runPromiseReminders } = await import("@/lib/accounts/server");
    promiseReminders = await runPromiseReminders(db);
    // payment plan instalments due today, charged to the card on file
    try { const { runPlanCharges } = await import("@/lib/accounts/plans"); planCharges = await runPlanCharges(db); } catch (e) { planCharges = { error: e instanceof Error ? e.message : String(e) }; }
    // invoice follow-up reminders close themselves when the invoice has been paid
    try { const { closePaidInvoiceTasks } = await import("@/lib/tasks/auto-close"); paidFollowUps = await closePaidInvoiceTasks(db); } catch (e) { paidFollowUps = { error: e instanceof Error ? e.message : String(e) }; }
  } catch (e) { promiseReminders = { error: e instanceof Error ? e.message : String(e) }; }

  // Wholesale agreements: renewal reminders the customer opted into (daily full run only)
  let contractReminders: unknown = null;
  if (!only.length) try {
    const { runContractReminders } = await import("@/lib/wholesale/contract-reminders");
    contractReminders = await runContractReminders(db);
  } catch (e) { contractReminders = { error: e instanceof Error ? e.message : String(e) }; }
  // Renewals offered but not answered by the end of the current term take effect (clause 2.6)
  let renewals: unknown = null;
  if (!only.length) {
    try { const { applyUnansweredRenewals } = await import("@/lib/wholesale/contract-reminders"); renewals = await applyUnansweredRenewals(db); }
    catch (e) { renewals = { error: e instanceof Error ? e.message : String(e) }; }
  }
  // Weekly equipment hire invoices — Mondays (Sydney time), one invoice per customer for the hire weeks that have begun
  let hireInvoices: unknown = null;
  if (!only.length && new Intl.DateTimeFormat("en-AU", { weekday: "short", timeZone: "Australia/Sydney" }).format(new Date()) === "Mon") {
    try {
      const { billHires } = await import("@/lib/wholesale/hire-billing");
      hireInvoices = await billHires(db);
    } catch (e) { hireInvoices = { error: e instanceof Error ? e.message : String(e) }; }
  }

  // Standing orders: placed automatically a few days before their delivery day (daily full run only)
  let standingOrders: unknown = null;
  if (!only.length) {
    try { const { runStandingOrders } = await import("@/lib/wholesale/standing-run"); standingOrders = await runStandingOrders(db); }
    catch (e) { standingOrders = { error: e instanceof Error ? e.message : String(e) }; }
  }

  // Wholesale orders from another system's order emails (e.g. Ordermentum) — with the frequent Gmail sync; only businesses that switched it on
  let wholesale: unknown = null;
  if (providers.includes("gmail" as LiveProviderId)) try {
    const { runOrderEmailImports } = await import("@/lib/wholesale/email-import");
    wholesale = await runOrderEmailImports(db);
  } catch (e) { wholesale = { error: e instanceof Error ? e.message : String(e) }; }

  // Shop orders from WooCommerce's order emails (coffee orders and subscription renewals; bookings left out) — only businesses that switched it on
  let shopEmails: unknown = null;
  if (providers.includes("gmail" as LiveProviderId)) try {
    const { runShopEmailImports } = await import("@/lib/shop/email-import");
    shopEmails = await runShopEmailImports(db);
  } catch (e) { shopEmails = { error: e instanceof Error ? e.message : String(e) }; }

  // ClassBento bookings from its "New booking" emails — only businesses that switched it on
  let classbento: unknown = null;
  if (providers.includes("gmail" as LiveProviderId)) try {
    const { runClassBentoImports } = await import("@/lib/bookings/classbento-email");
    classbento = await runClassBentoImports(db);
  } catch (e) { classbento = { error: e instanceof Error ? e.message : String(e) }; }

  // Kitchen staff: email them confirmed catering jobs that are new, changed or cancelled (only businesses with someone ticked "Kitchen")
  let kitchen: unknown = null;
  try {
    const { runKitchenNotices } = await import("@/lib/kitchen/notify");
    kitchen = await runKitchenNotices(db);
  } catch (e) { kitchen = { error: e instanceof Error ? e.message : String(e) }; }

  // Recurring invoices due today — raised before the Xero sync so they're pushed to Xero in this same run
  let recurring: unknown = null;
  if (!only.length) try {
    const { raiseDue } = await import("@/lib/recurring/server");
    recurring = await raiseDue(db);
  } catch (e) { recurring = { error: e instanceof Error ? e.message : String(e) }; }

  const { data, error } = await db.from("integrations").select("organisation_id, provider, status, organisation:organisations!inner(status)")
    .in("provider", providers).in("status", ["connected", "error"])
    .eq("organisation.status", "active"); // suspended organisations are skipped
  if (error) {
    console.error("[cron/sync] loading integrations:", error.message);
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  const started = Date.now();
  const results: (SyncOutcome & { organisation_id: string })[] = [];
  for (const row of data ?? []) {
    if (Date.now() - started > 240_000) { results.push({ organisation_id: row.organisation_id, provider: row.provider as LiveProviderId, ok: false, message: "Skipped — out of time this run" }); continue; }
    try {
      const ctx = await buildContext(db, "service", row.organisation_id, row.provider as LiveProviderId, null);
      results.push({ organisation_id: row.organisation_id, ...(await runProviderSync(ctx)) });
    } catch (e) {
      results.push({ organisation_id: row.organisation_id, provider: row.provider as LiveProviderId, ok: false, message: e instanceof Error ? e.message : String(e) });
    }
  }
  for (const r of results) if (!r.ok) console.error(`[cron/sync] ${r.provider} for ${r.organisation_id}: ${r.message}`);

  // Hosting (after Xero, so payments are fresh): sync WHM servers, recheck billing, automatic actions (dry run by default)
  let hosting: unknown = null;
  if (!only.length) try {
    const { data: hs, error: hsErr } = await db.from("hosting_servers").select("organisation_id").eq("active", true);
    if (!hsErr) {
      const { runHosting } = await import("@/lib/hosting/server");
      const out: Record<string, unknown> = {};
      for (const orgId of new Set(((hs ?? []) as { organisation_id: string }[]).map((r) => r.organisation_id))) {
        try { const r = await runHosting(db, orgId); out[orgId] = { servers: r.notes, checked: r.billing.accounts, changed: r.billing.changed, auto: r.auto }; }
        catch (e) { out[orgId] = { error: e instanceof Error ? e.message : String(e) }; }
      }
      hosting = out;
    }
  } catch (e) { hosting = { error: e instanceof Error ? e.message : String(e) }; }
  // Roastery: green coffee invoices from the importers' emails — works through the history, then picks up new ones hourly
  let greenCoffee: unknown = null;
  if (providers.includes("gmail" as LiveProviderId)) try {
    const { runGreenImports } = await import("@/lib/roastery/purchase-import");
    const left = 280_000 - (Date.now() - t0);
    greenCoffee = left > 100_000 ? await runGreenImports(db, Math.min(200_000, left)) : { waiting: "not enough time left in this run" };
  } catch (e) { greenCoffee = { error: e instanceof Error ? e.message : String(e) }; }

  return NextResponse.json({ ok: true, ran: results.length, results, autoFees, feeNotices, emailSetup, recurring, hosting, bookings: bookingJobs, roster: rosterJobs, salesXero, giftcards, cartClub: clubJobs, testTag, unpaidJobs, unanswered, jobBoard, shop: shopJobs, pricing: pricingJobs, reminders, paymentReminders, promiseReminders, planCharges, paidFollowUps, wholesale, contractReminders, renewals, hireInvoices, standingOrders, kitchen, shopEmails, greenCoffee, classbento, learn });
}
