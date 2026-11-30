import { canManage, requireOrg } from "@/lib/context";
import { WholesaleSettingsForm } from "@/components/wholesale/settings-form";
import { OrdermentumImport } from "@/components/wholesale/ordermentum-import";
import { readWholesale } from "@/lib/wholesale/settings";
import { readAgreementTemplate } from "@/lib/wholesale/agreement";
import { AgreementWording } from "@/components/wholesale/agreement-wording";
import { HireRates } from "@/components/wholesale/hire-rates";
import { readHireRates } from "@/lib/wholesale/hire";

export const dynamic = "force-dynamic";

export default async function WholesaleSettingsPage() {
  const { supabase, org, role } = await requireOrg();
  const ws = readWholesale(org.settings);
  const { data: integ } = await supabase.from("integrations").select("provider, status").eq("organisation_id", org.id).in("provider", ["gmail", "stripe"]);
  const on = (p: string) => ((integ ?? []) as { provider: string; status: string }[]).some((i) => i.provider === p && ["connected", "syncing", "error"].includes(i.status));
  return (
    <>
    <WholesaleSettingsForm canEdit={canManage(role)} gmail={on("gmail")} stripe={on("stripe")} importer={<OrdermentumImport canEdit={canManage(role)} />} orgSlug={org.slug} domain={((org.settings as { site?: { domain?: string } } | null)?.site?.domain) ?? null}
      initial={{ delivery_weekday: ws.deliveryWeekday, email_import: ws.emailImport.enabled, import_from: ws.emailImport.from, import_subject: ws.emailImport.subject, ordering: ws.ordering, portal_live: ws.portalLive, pickup_hours: ws.pickupHours, freight: ws.freight, free_freight_over: ws.freeFreightOver, box_kg: ws.boxKg }} />
    <div className="mt-6"><HireRates initial={readHireRates(org.settings)} canEdit={canManage(role)} /></div>
    <div className="mt-6"><AgreementWording initial={readAgreementTemplate(org.settings)} canEdit={canManage(role)} /></div>
    </>
  );
}
