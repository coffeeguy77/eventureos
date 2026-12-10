import { notFound } from "next/navigation";
import { Building2, CircleHelp } from "lucide-react";
import { createServiceClient } from "@/lib/integrations/runtime";
import { customerByToken, todayIn } from "@/lib/wholesale/orders";
import { offerOpen, previousContract } from "@/lib/wholesale/contracts";
import { readWholesale } from "@/lib/wholesale/settings";
import { isBusinessStaff } from "@/lib/wholesale/portal-gate";
import { plannerVisible, readHoliday } from "@/lib/wholesale/holiday";
import { PortalNav, type PortalNavKey } from "@/components/wholesale/portal-nav";

export const dynamic = "force-dynamic";

const safeColour = (c?: string | null) => (c && /^#[0-9a-f]{6}$/i.test(c) ? c : "#E8435A");

/**
 * The wholesale customer's portal — everything behind their private ordering link: order coffee, order history,
 * their supply agreement (when the business has shared one) and their account details.
 */
export default async function WholesalePortalLayout({ children, params }: { children: React.ReactNode; params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = createServiceClient();
  const found = await customerByToken(db, token);
  if (!found) notFound();
  const { customer: c, org } = found;
  // The portal's on/off switch (Wholesale → Settings). Off: customers see "coming soon"; the business can still preview.
  const live = readWholesale(org.settings).portalLive;
  const preview = !live && (await isBusinessStaff(org.id));
  if (!live && !preview) {
    return (
      <main className="grid min-h-screen place-items-center bg-canvas px-4 text-ink" style={{ ["--pb" as string]: safeColour(org.brand_colour) }}>
        <div className="max-w-md rounded-3xl bg-surface p-8 text-center ring-1 ring-line">
          <p className="text-[0.875rem] font-semibold text-[var(--pb)]">{org.name} wholesale</p>
          <h1 className="mt-2 text-[1.75rem] font-bold tracking-tight">Online ordering is coming soon</h1>
          <p className="mt-2 text-[1rem] text-ink-muted">Hi {c.name} — your ordering portal isn&apos;t open yet. Keep this link; it&apos;ll work as soon as it opens.{org.contact_email ? <> To order now, email <a href={`mailto:${org.contact_email}`} className="font-medium text-[var(--pb)] underline">{org.contact_email}</a>.</> : null}</p>
        </div>
      </main>
    );
  }
  const owner = found.access.role === "owner";
  // Contract: always a tab for the account holder (never for staff links). "Sign contract" when one is waiting.
  const { data: k } = owner ? await db.from("wholesale_contracts").select("id, status, start_date, end_date, signed_at:customer_signature->>at").eq("customer_id", c.id).eq("visible_to_customer", true).neq("status", "draft") : { data: [] };
  const ktoday = todayIn(org.timezone);
  const toSign = (k ?? []).some((x) => x.status === "sent" && !x.signed_at && offerOpen(x, previousContract(x, (k ?? []) as { id: string; status: "active"; end_date: string | null }[]), ktoday));
  // Help: replies they haven't read yet (quietly 0 before migration 0130)
  const { count: unread } = await db.from("wholesale_tickets").select("id", { count: "exact", head: true }).eq("customer_id", c.id).eq("customer_unread", true);
  // Standard order tab when the business has set one up (quietly none before migration 0132)
  const { count: standard } = await db.from("wholesale_standing_orders").select("id", { count: "exact", head: true }).eq("customer_id", c.id);
  const items: { key: PortalNavKey; label: string; badge?: number }[] = [
    { key: "order", label: "Order coffee" }, ...(plannerVisible(readHoliday(org.settings), ktoday, live ? await isBusinessStaff(org.id) : preview) ? [{ key: "holiday" as const, label: "Christmas planner" }] : []), ...((standard ?? 0) > 0 ? [{ key: "standard" as const, label: "Standard order" }] : []), { key: "history", label: "Order history" },
    { key: "help", label: "Help", badge: unread ?? 0 },
    ...(owner ? [{ key: "agreement" as const, label: toSign ? "Sign contract" : "Contract", badge: toSign ? 1 : 0 }] : []),
    { key: "account", label: "Account" },
  ];
  const brand = safeColour(org.brand_colour);
  const logo = org.logo_url && /^https:\/\//.test(org.logo_url) ? org.logo_url : null;
  const brandBlock = (
    <div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {logo ? <img src={logo} alt={org.name} className="h-11 w-auto max-w-[11rem] object-contain brightness-0 invert" /> : <p className="text-[1.25rem] font-bold tracking-wide text-white">{org.name}</p>}
      <span className="mt-3 inline-block rounded-md bg-white/10 px-2.5 py-1 text-[0.6875rem] font-bold tracking-[0.18em] text-white/85">WHOLESALE</span>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-ink" style={{ ["--pb" as string]: brand }}>
      {/* Sidebar (wide screens) */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 print:!hidden flex-col bg-[#3A0F2B] px-4 py-7 lg:flex">
        <div className="px-3">{brandBlock}</div>
        <div className="mt-8 flex-1"><PortalNav token={token} items={items} variant="side" /></div>
        <div className="space-y-4 border-t border-white/10 px-3 pt-5 text-[0.875rem] text-white/75">
          <a href={`/order/${token}/help/new`} className="flex items-center gap-2.5 hover:text-white"><CircleHelp className="h-5 w-5" />Report a problem</a>
          <p className="flex items-start gap-2.5 border-t border-white/10 pt-4 text-white"><Building2 className="mt-0.5 h-5 w-5 shrink-0 text-white/70" /><span className="leading-snug">{c.name}{!owner && found.access.name ? <span className="block text-[0.75rem] text-white/60">Signed in as {found.access.name}</span> : null}</span></p>
        </div>
      </aside>
      {/* Top bar (phones and tablets) */}
      <header className="sticky top-0 z-20 bg-[#3A0F2B] px-4 pb-3 pt-4 lg:hidden print:hidden">
        <div className="mb-3 flex items-center justify-between gap-3">
          {logo
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={logo} alt={org.name} className="h-8 w-auto max-w-[9rem] object-contain brightness-0 invert" />
            : <p className="text-[1.0625rem] font-bold text-white">{org.name}</p>}
          <span className="truncate text-[0.8125rem] text-white/75">{c.name}</span>
        </div>
        <PortalNav token={token} items={items} variant="top" />
      </header>
      <div className="lg:pl-64 print:pl-0">
        {preview && <p className="bg-amber-100 px-4 py-2 text-center text-[0.8125rem] font-medium text-amber-900 print:hidden">Preview — the wholesale portal is switched off, so customers see a &quot;coming soon&quot; page. You can place orders for the customer while previewing — they're recorded as placed by you.</p>}
        {children}
      </div>
    </div>
  );
}
