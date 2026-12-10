import { canManage, requireOrg } from "@/lib/context";
import { WholesaleSettingsForm } from "@/components/wholesale/settings-form";
import { OrdermentumImport } from "@/components/wholesale/ordermentum-import";
import { readWholesale } from "@/lib/wholesale/settings";
import { readAgreementTemplate } from "@/lib/wholesale/agreement";
import { AgreementWording } from "@/components/wholesale/agreement-wording";
import { HireRates } from "@/components/wholesale/hire-rates";
import { readHireRates } from "@/lib/wholesale/hire";
import { HolidayClosureCard } from "@/components/wholesale/holiday-closure";
import { readHoliday } from "@/lib/wholesale/holiday";

export const dynamic = "force-dynamic";

export default async function WholesaleSettingsPage() {
  const { supabase, org, role } = await requireOrg();
  const ws = readWholesale(org.settings);
  const { data: integ } = await supabase.from("integrations").select("provider, status").eq("organisation_id", org.id).in("provider", ["gmail", "stripe"]);
  const on = (p: string) => ((integ ?? []) as { provider: string; status: string }[]).some((i) => i.provider === p && ["connected", "syncing", "error"].includes(i.status));
  // Christmas closure: saved values, else the dates for this year's break
  const h = readHoliday(org.settings);
  const hInitial = {
    from: h.from ?? "2026-12-18", to: h.to ?? "2027-01-20", last_delivery: h.lastDelivery ?? "2026-12-17", resume_delivery: h.resumeDelivery ?? "2027-01-21",
    ready_days: h.readyDays, roast_window: h.roastWindow || "14–16 Dec", message: h.message, planner: h.planner, holidays: h.holidays,
  };
  const { data: cust } = await supabase.from("wholesale_customers").select("id, name, email, billing_email, order_token").eq("organisation_id", org.id).eq("active", true).order("name");
  const hCustomers = ((cust ?? []) as { id: string; name: string; email: string | null; billing_email: string | null; order_token: string }[]).map((c) => ({ id: c.id, name: c.name, token: c.order_token, hasEmail: !!(c.email || c.billing_email) }));
  return (
    <>
    <WholesaleSettingsForm canEdit={canManage(role)} gmail={on("gmail")} stripe={on("stripe")} importer={<OrdermentumImport canEdit={canManage(role)} />} orgSlug={org.slug} domain={((org.settings as { site?: { domain?: string } } | null)?.site?.domain) ?? null}
      initial={{ delivery_weekday: ws.deliveryWeekday, email_import: ws.emailImport.enabled, import_from: ws.emailImport.from, import_subject: ws.emailImport.subject, ordering: ws.ordering, portal_live: ws.portalLive, pickup_hours: ws.pickupHours, freight: ws.freight, free_freight_over: ws.freeFreightOver, box_kg: ws.boxKg }} />
    <div className="mt-6"><HolidayClosureCard canEdit={canManage(role)} portalLive={ws.portalLive} customers={hCustomers} initial={hInitial} /></div>
    <div className="mt-6"><HireRates initial={readHireRates(org.settings)} canEdit={canManage(role)} /></div>
    <div className="mt-6"><AgreementWording initial={readAgreementTemplate(org.settings)} canEdit={canManage(role)} /></div>
    </>
  );
}
