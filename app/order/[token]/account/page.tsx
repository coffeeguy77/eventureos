import { notFound } from "next/navigation";
import { Mail, MapPin, Truck, Wallet, Wrench } from "lucide-react";
import { createServiceClient } from "@/lib/integrations/runtime";
import { customerByToken, venuesFor } from "@/lib/wholesale/orders";
import { StaffLinks } from "./staff-links";
import { CardOnFile } from "./card";
import { PoNumber } from "./po";
import { fmtDate as fmtD } from "@/lib/format";
import { WEEKDAYS } from "@/lib/wholesale/rules";
import { readWholesale } from "@/lib/wholesale/settings";
import { money } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Account", robots: { index: false, follow: false } };

/** The customer's account details as the business has them — read only; changes go through the business. */
export default async function AccountPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ card?: string }> }) {
  const { token } = await params;
  const sp = await searchParams;
  const db = createServiceClient();
  const found = await customerByToken(db, token);
  if (!found) notFound();
  const { customer: c, org, access } = found;
  const owner = access.role === "owner";
  const { data: links } = owner ? await db.from("wholesale_customer_access").select("id, name, token, last_used_at").eq("customer_id", c.id).is("revoked_at", null).order("created_at") : { data: [] };
  const venues = await venuesFor(db, c.id);
  // Back from Stripe's card page
  let notice: { ok: boolean; text: string } | null = null;
  if (sp.card === "cancelled") notice = { ok: false, text: "No change — the card wasn't saved." };
  else if (sp.card && owner) {
    const { finishCardSetup } = await import("@/lib/wholesale/card");
    const r = await finishCardSetup(db, c, org, sp.card).catch(() => ({ ok: false, message: "Couldn't check the card with Stripe — refresh to try again." }));
    notice = { ok: r.ok, text: r.message };
  }
  const { data: k } = await db.from("wholesale_customers").select("card_brand, card_last4, card_exp, card_payment_method").eq("id", c.id).maybeSingle();
  const card = k?.card_payment_method ? { brand: k.card_brand as string | null, last4: k.card_last4 as string | null, exp: k.card_exp as string | null } : null;
  // Equipment on hire — set by the business, shown here read-only
  const { data: hires } = await db.from("wholesale_hires").select("id, item, serial, weekly_rate, start_date, venue:wholesale_venues(name)").eq("customer_id", c.id).is("returned_on", null).order("start_date");
  const ws = readWholesale(org.settings);
  const { data: poRow } = await db.from("wholesale_customers").select("po_number, requires_po, freight_override").eq("id", c.id).maybeSingle();
  const fee = poRow?.freight_override != null ? Number(poRow.freight_override) : null;
  const { data: d } = await db.from("wholesale_customers").select("business_name, contact_name, phone, abn, address1, address2, suburb, state, postcode, delivery_instructions").eq("id", c.id).maybeSingle();
  const address = d ? [d.address1, d.address2, [d.suburb, d.state, d.postcode].filter(Boolean).join(" ")].filter(Boolean) as string[] : [];
  const day = WEEKDAYS[c.delivery_weekday ?? ws.deliveryWeekday];
  const blocks: { icon: typeof Mail; title: string; rows: [string, string | null | undefined][] }[] = [
    { icon: Mail, title: "Business", rows: [["Trading name", c.name], ["Business name", d?.business_name], ["ABN", d?.abn], ["Contact", d?.contact_name], ["Email", c.email], ["Accounts email", c.billing_email], ["Phone", d?.phone]] },
    { icon: Truck, title: "Delivery", rows: [["How you receive orders", c.fulfilment === "pickup" ? "Pickup" : c.fulfilment === "either" ? "Delivery or pickup" : c.fulfilment === "post" ? "Posted by courier when we receive your order" : "Delivery"], ["Delivery day", c.fulfilment === "post" ? null : day], ["Instructions", d?.delivery_instructions]] },
    { icon: Wallet, title: "Paying", rows: [["How you pay", c.payment_mode === "invoice" ? (c.payment_terms_days > 0 ? `On account — pay within ${c.payment_terms_days} day${c.payment_terms_days === 1 ? "" : "s"}` : "On account") : "Card on file, charged on each order"], ["Minimum order", Number(c.min_order) > 0 ? `${money(c.min_order, org.currency)} before GST` : "None"], ["Delivery fee", fee != null ? (fee > 0 ? `${money(fee, org.currency, { cents: true })} + GST` : "Free") : ws.freight > 0 ? `${money(ws.freight, org.currency, { cents: true })} + GST${ws.freeFreightOver > 0 ? `, free over ${money(ws.freeFreightOver, org.currency)}` : ""}` : "Free"]] },
  ];
  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-10">
      <h1 className="text-[2rem] font-bold leading-tight tracking-tight text-ink sm:text-[2.75rem]">Account</h1>
      <p className="mt-1 text-[1.125rem] text-ink-muted">{c.name}</p>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {blocks.map((b) => (
          <section key={b.title} className="rounded-3xl bg-surface p-6 ring-1 ring-line">
            <h2 className="flex items-center gap-2 text-[1.125rem] font-semibold text-ink"><b.icon className="h-5 w-5 text-ink-muted" />{b.title}</h2>
            <dl className="mt-3 divide-y divide-line border-t border-line text-[0.9375rem]">
              {b.rows.filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2.5"><dt className="text-ink-muted">{k}</dt><dd className="text-right text-ink">{v}</dd></div>)}
            </dl>
          </section>
        ))}
        {venues.length > 0 && (
          <section className="rounded-3xl bg-surface p-6 ring-1 ring-line md:col-span-2">
            <h2 className="flex items-center gap-2 text-[1.125rem] font-semibold text-ink"><MapPin className="h-5 w-5 text-ink-muted" />Venues</h2>
            <ul className="mt-3 divide-y divide-line border-t border-line text-[0.9375rem]">
              {venues.map((v) => <li key={v.id} className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2.5"><span className="font-medium text-ink">{v.name}</span><span className="text-right text-ink-muted">{v.deliverTo !== v.name ? `Delivered to ${v.deliverTo}` : v.address.join(", ") || "Address not on file"}</span></li>)}
            </ul>
          </section>
        )}
        {(poRow?.requires_po || poRow?.po_number) && <PoNumber token={token} current={(poRow?.po_number as string | null) ?? ""} required={!!poRow?.requires_po} />}
        {c.payment_mode === "card" && <CardOnFile token={token} card={card} owner={owner} notice={notice} />}
        {(hires ?? []).length > 0 && (
          <section className="rounded-3xl bg-surface p-6 ring-1 ring-line md:col-span-2">
            <h2 className="flex items-center gap-2 text-[1.125rem] font-semibold text-ink"><Wrench className="h-5 w-5 text-ink-muted" />Equipment on hire</h2>
            <p className="mt-1 text-[0.9375rem] text-ink-muted">Hired from {org.name} and charged weekly (plus GST) on a hire invoice until it&apos;s collected. To return something, contact {org.name}.</p>
            <ul className="mt-3 divide-y divide-line border-t border-line text-[0.9375rem]">
              {((hires ?? []) as unknown as { id: string; item: string; serial: string | null; weekly_rate: number; start_date: string; venue: { name: string } | null }[]).map((h) => (
                <li key={h.id} className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2.5"><span className="text-ink">{h.item}{h.venue ? <span className="text-ink-muted"> · {h.venue.name}</span> : null}{h.serial ? <span className="text-ink-muted"> · serial {h.serial}</span> : null}</span>
                  <span className="text-ink-muted">{money(Number(h.weekly_rate), org.currency, { cents: true })}/week + GST · since {fmtD(h.start_date)}</span></li>
              ))}
            </ul>
          </section>
        )}
        {owner && <StaffLinks token={token} links={(links ?? []) as { id: string; name: string; token: string; last_used_at: string | null }[]} />}
        <section className="rounded-3xl bg-surface p-6 ring-1 ring-line">
          <h2 className="flex items-center gap-2 text-[1.125rem] font-semibold text-ink"><MapPin className="h-5 w-5 text-ink-muted" />Delivery address</h2>
          {address.length ? <address className="mt-3 not-italic text-[0.9375rem] leading-relaxed text-ink">{address.map((l) => <span key={l} className="block">{l}</span>)}</address> : <p className="mt-3 text-[0.9375rem] text-ink-muted">Not on file yet.</p>}
        </section>
      </div>
      <p className="mt-6 text-[0.9375rem] text-ink-muted">Something out of date? Let {org.name} know{org.contact_email ? <> at <a href={`mailto:${org.contact_email}`} className="font-medium text-[var(--pb)] hover:underline">{org.contact_email}</a></> : ""} and we&apos;ll update it.</p>
    </main>
  );
}
