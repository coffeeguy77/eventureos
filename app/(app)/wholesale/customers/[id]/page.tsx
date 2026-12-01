import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, CircleDollarSign, ExternalLink, FileSignature, Layers, Link2, MapPin, Package, Receipt, Settings2, Store, Tag, Truck, Wallet, BarChart3 } from "lucide-react";
import { canManage, requireOrg } from "@/lib/context";
import { Card, EmptyState } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { CustomerForm } from "@/components/wholesale/customer-form";
import { OrderLinkBox } from "@/components/wholesale/order-link";
import { ContractPanel } from "@/components/wholesale/contract-panel";
import { readAgreementTemplate } from "@/lib/wholesale/agreement";
import { VenuesHire, type HireRow, type VenueRow } from "@/components/wholesale/venues-hire";
import { readHireRates } from "@/lib/wholesale/hire";
import { StandingEditor, type StandingRow } from "@/components/wholesale/standing-editor";
import { cleanLines } from "@/lib/wholesale/standing";
import { deliveryDateFor } from "@/lib/wholesale/rules";
import type { CustomerInput } from "@/app/(app)/wholesale/actions";
import { appBaseUrl } from "@/lib/integrations/registry";
import { fmtDate, fmtDateTime, money } from "@/lib/format";
import { mergeNames, readWholesale } from "@/lib/wholesale/settings";
import { WEEKDAYS } from "@/lib/wholesale/rules";
import { contractState, type ContractRow } from "@/lib/wholesale/contracts";
import { todayIn } from "@/lib/wholesale/orders";

export const dynamic = "force-dynamic";

const BLANK: CustomerInput = { name: "", payment_mode: "card", payment_terms_days: 7, delivery_weekday: null, min_order: 0, active: true };
const TABS = ["overview", "orders", "standing", "agreement", "venues", "details"] as const;

/** A titled card with an icon tile, matching the wholesale design. */
function Panel({ icon: I, title, action, children, className }: { icon: typeof Store; title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl bg-surface p-5 ring-1 ring-line ${className ?? ""}`}>
      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600"><I className="h-[18px] w-[18px]" /></span>
        <h2 className="flex-1 text-[1rem] font-semibold tracking-tight text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export default async function WholesaleCustomerPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ welcome?: string; tab?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const isNew = id === "new";
  if (!isNew && !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase, org, role } = await requireOrg();
  const ws = readWholesale(org.settings);
  const { data: groupRows } = await supabase.from("wholesale_group_prices").select("price_group").eq("organisation_id", org.id);
  const groups = mergeNames(ws.priceGroups, ((groupRows ?? []) as { price_group: string }[]).map((g) => g.price_group));
  if (isNew) {
    return (
      <div className="max-w-3xl">
        <h1 className="mb-4 text-[1.75rem] font-semibold tracking-tight text-ink">Add a wholesale customer</h1>
        <Card className="p-5"><CustomerForm id={null} initial={BLANK} groups={groups} defaultDay={ws.deliveryWeekday} canEdit={canManage(role)} ordering={ws.ordering} /></Card>
      </div>
    );
  }
  const { data: c } = await supabase.from("wholesale_customers").select("*").eq("id", id).eq("organisation_id", org.id).maybeSingle();
  if (!c) notFound();
  const tab = (TABS as readonly string[]).includes(sp.tab ?? "") ? (sp.tab as (typeof TABS)[number]) : "overview";
  const [{ data: venueRows, error: venueErr }, { data: hireRows }] = await Promise.all([
    supabase.from("wholesale_venues").select("id, name, address1, address2, suburb, state, postcode, delivery_instructions, deliver_to, active").eq("customer_id", id).eq("organisation_id", org.id).order("position").order("name"),
    supabase.from("wholesale_hires").select("id, venue_id, item, serial, weekly_rate, start_date, returned_on, billed_through, notes").eq("customer_id", id).eq("organisation_id", org.id).order("start_date", { ascending: false }),
  ]);
  const hireCount = ((hireRows ?? []) as HireRow[]).filter((h) => !h.returned_on).length;
  const today = todayIn(org.timezone);
  const { data: standingRows, error: standingErr } = await supabase.from("wholesale_standing_orders").select("id, name, lines, repeat_weeks, next_date, venue_id, note, active, last_error").eq("customer_id", id).eq("organisation_id", org.id).order("created_at");
  const standing = ((standingRows ?? []) as (Omit<StandingRow, "lines"> & { lines: unknown })[]).map((s) => ({ ...s, lines: cleanLines(s.lines) }));

  const { data: orders } = await supabase.from("wholesale_orders").select("id, number, source, status, order_date, delivery_date, total, payment_status, lines:wholesale_order_lines(name, quantity)").eq("customer_id", id).order("order_date", { ascending: false }).limit(200);
  type O = { id: string; number: string; source: string; status: string; order_date: string; delivery_date: string | null; total: number; payment_status: string | null; lines: { name: string; quantity: number }[] };
  const list = (orders ?? []) as unknown as O[];
  const { data: sentLog } = await supabase.from("activity_logs").select("created_at").eq("organisation_id", org.id).eq("entity_type", "wholesale_customer").eq("entity_id", id).eq("action", "wholesale.link_emailed").order("created_at", { ascending: false }).limit(1).maybeSingle();
  const lastSent = sentLog?.created_at ? fmtDateTime(sentLog.created_at as string, org.timezone) : null;
  const { data: contractRows, error: contractErr } = await supabase.from("wholesale_contracts").select("*").eq("customer_id", id).eq("organisation_id", org.id).order("end_date", { ascending: false, nullsFirst: true });
  const contracts = ((contractRows ?? []) as unknown as ContractRow[]).map((k) => ({ ...k, price_per_kg: k.price_per_kg == null ? null : Number(k.price_per_kg), minimum_kg_month: k.minimum_kg_month == null ? null : Number(k.minimum_kg_month), equipment: Array.isArray(k.equipment) ? k.equipment : [] }));
  const current = contracts.find((k) => k.status === "active") ?? null;
  const currentState = current ? contractState(current, today) : null;

  const live = list.filter((o) => o.status !== "cancelled");
  const yearAgo = new Date(Date.now() - 365 * 86_400_000).toISOString().slice(0, 10);
  const year = live.filter((o) => o.order_date >= yearAgo);
  const yearTotal = year.reduce((t, o) => t + Number(o.total), 0);
  const usual = new Map<string, number>();
  for (const o of year) for (const l of o.lines) usual.set(l.name, (usual.get(l.name) ?? 0) + Number(l.quantity));
  const usualTop = [...usual.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const usualMax = usualTop[0]?.[1] ?? 1;
  const day = WEEKDAYS[c.delivery_weekday ?? ws.deliveryWeekday];
  const orderUrl = `${appBaseUrl()}/order/${c.order_token}`;
  const initials = String(c.name).split(/\s+/).filter(Boolean).slice(0, 2).map((w: string) => w[0]?.toUpperCase()).join("");
  const address = [c.address1, c.address2, [c.suburb, c.state, c.postcode].filter(Boolean).join(" ")].filter(Boolean) as string[];

  const initial: CustomerInput = {
    name: c.name, business_name: c.business_name, email: c.email, billing_email: c.billing_email, phone: c.phone, contact_name: c.contact_name, address1: c.address1, address2: c.address2,
    suburb: c.suburb, state: c.state, postcode: c.postcode, delivery_instructions: c.delivery_instructions, notes: c.notes, abn: c.abn, price_group: c.price_group,
    payment_mode: c.payment_mode, payment_terms_days: c.payment_terms_days, delivery_weekday: c.delivery_weekday, min_order: Number(c.min_order), active: c.active,
    fulfilment: c.fulfilment === "pickup" || c.fulfilment === "either" || c.fulfilment === "post" ? c.fulfilment : "delivery", slug: (c as { slug?: string | null }).slug ?? "", po_number: (c as { po_number?: string | null }).po_number ?? "", requires_po: !!(c as { requires_po?: boolean }).requires_po, email_invoice: !!(c as { email_invoice?: boolean }).email_invoice, freight_override: (c as { freight_override?: number | null }).freight_override ?? null,
  };

  const orderRow = (o: O) => (
    <tr key={o.id} className="border-t border-line">
      <td className="py-2.5 pl-4 pr-3"><Link href={`/wholesale/orders/${o.id}`} className="font-semibold text-brand-700 hover:underline">{o.number}</Link>{o.status === "cancelled" && <span className="ml-1.5 text-[0.75rem] text-rose-700">cancelled</span>}</td>
      <td className="whitespace-nowrap px-3 py-2.5 text-ink-muted">{fmtDate(o.order_date)}</td>
      <td className="hidden max-w-[26rem] truncate px-3 py-2.5 text-ink sm:table-cell">{o.lines.map((l) => `${Number(l.quantity)} × ${l.name}`).join(", ")}</td>
      <td className="whitespace-nowrap px-3 py-2.5 text-right font-medium tabular text-ink">{money(o.total, org.currency, { cents: true })}</td>
      <td className="py-2.5 pl-1 pr-3 text-right"><Link href={`/wholesale/orders/${o.id}`} aria-label={`Open ${o.number}`} className="inline-grid h-8 w-8 place-items-center rounded-lg text-ink-muted ring-1 ring-inset ring-line hover:bg-zinc-50 hover:text-ink"><ExternalLink className="h-4 w-4" /></Link></td>
    </tr>
  );
  const orderTable = (rows: O[]) => (
    <div className="-mx-5 overflow-x-auto">
      <table className="w-full text-[0.8438rem]">
        <thead><tr className="bg-zinc-50 text-left text-[0.75rem] font-semibold text-ink-muted"><th className="py-2 pl-4 pr-3">Order</th><th className="px-3 py-2">Date</th><th className="hidden px-3 py-2 sm:table-cell">Items</th><th className="px-3 py-2 text-right">Total</th><th className="w-12" /></tr></thead>
        <tbody>{rows.map(orderRow)}</tbody>
      </table>
    </div>
  );

  return (
    <div>
      {sp.welcome === "sent" && <p role="status" className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-[0.8125rem] text-emerald-800 ring-1 ring-inset ring-emerald-200">Customer added — welcome email with their ordering link sent to {c.email || c.billing_email}.</p>}
      {sp.welcome === "failed" && <p role="status" className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-[0.8125rem] text-amber-900 ring-1 ring-inset ring-amber-200">Customer added, but the welcome email couldn&apos;t be sent — try “Send welcome email” under their ordering link.</p>}

      {/* Header */}
      <p className="mb-3 text-[0.8125rem] text-ink-muted"><Link href="/wholesale" className="hover:text-ink">Wholesale</Link> / <Link href="/wholesale/customers" className="hover:text-ink">Customers</Link></p>
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 gap-4">
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-brand-50 text-[1.25rem] font-bold text-brand-600 sm:h-20 sm:w-20 sm:text-[1.5rem]">{initials || <Store className="h-8 w-8" />}</span>
          <div className="min-w-0">
            <h1 className="flex flex-wrap items-center gap-3 text-[1.625rem] font-bold leading-tight tracking-tight text-ink sm:text-[2rem]">{c.name}
              {c.active ? <Badge tone="green" dot>Active</Badge> : <Badge tone="slate">Inactive</Badge>}
              {c.source === "ordermentum" && <Badge tone="slate">From Ordermentum</Badge>}
            </h1>
            <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-3 text-[0.8125rem]">
              <div className="flex items-center gap-2"><Package className="h-5 w-5 text-ink-muted" /><dd className="font-semibold text-ink">{year.length} order{year.length === 1 ? "" : "s"}</dd><dt className="sr-only">in the last 12 months</dt></div>
              <div className="flex items-center gap-2"><CircleDollarSign className="h-5 w-5 text-ink-muted" /><div><dd className="font-semibold tabular text-ink">{money(yearTotal, org.currency, { cents: true })}</dd><dt className="text-[0.75rem] text-ink-muted">Last 12 months</dt></div></div>
              <div className="flex items-center gap-2"><Calendar className="h-5 w-5 text-ink-muted" /><div><dt className="text-[0.75rem] text-ink-muted">Last order</dt><dd className="font-semibold text-ink">{live[0] ? fmtDate(live[0].order_date) : "None yet"}</dd></div></div>
              <div className="flex items-center gap-2"><Truck className="h-5 w-5 text-ink-muted" /><dd className="font-semibold text-ink">{c.fulfilment === "pickup" ? `Pickup from ${day}` : c.fulfilment === "post" ? "Posted by courier" : `${day} delivery`}</dd></div>
            </dl>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <a href={orderUrl} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand-500 px-5 text-[0.875rem] font-semibold text-on-brand shadow-sm hover:bg-brand-600"><ExternalLink className="h-4 w-4" />View ordering page</a>
        </div>
      </div>

      <div className="mb-6 mt-6"><Tabs active={tab} baseHref={`/wholesale/customers/${id}`} tabs={[{ key: "overview", label: "Overview" }, { key: "orders", label: "Orders", count: list.length }, { key: "standing", label: "Standard order", count: standing.length || undefined }, { key: "agreement", label: "Contract", count: contracts.length || undefined }, { key: "venues", label: "Venues & equipment", count: hireCount || undefined }, { key: "details", label: "Details" }]} /></div>

      {tab === "overview" && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="space-y-6">
            <Panel icon={Receipt} title="Recent orders" action={list.length > 5 ? <Link href={`/wholesale/customers/${id}?tab=orders`} className="text-[0.8125rem] font-medium text-brand-700 hover:underline">All orders</Link> : undefined}>
              {list.length === 0 ? <EmptyState title="No orders yet" /> : orderTable(list.slice(0, 5))}
            </Panel>
            {usualTop.length > 0 && (
              <Panel icon={BarChart3} title="Usually orders" action={<span className="text-[0.75rem] text-ink-muted">Last 12 months · units</span>}>
                <ul className="divide-y divide-line border-t border-line">
                  {usualTop.map(([n, q]) => (
                    <li key={n} className="grid grid-cols-[minmax(0,1fr)_3.5rem] items-center gap-3 py-2.5 sm:grid-cols-[minmax(0,1fr)_3.5rem_minmax(0,0.9fr)]">
                      <span className="truncate text-[0.8438rem] text-ink">{n}</span>
                      <span className="text-right tabular text-[0.8438rem] font-semibold text-ink">{q}</span>
                      <span aria-hidden className="col-span-2 h-2 overflow-hidden rounded-full bg-brand-50 sm:col-span-1"><span className="block h-full rounded-full bg-brand-500" style={{ width: `${Math.max(3, Math.round((q / usualMax) * 100))}%` }} /></span>
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
          </div>
          <div className="space-y-6">
            <Panel icon={Link2} title="Customer ordering page">
              {(c as { slug?: string | null }).slug && (
                <div className="mb-3 rounded-lg bg-brand-50/60 px-3 py-2 text-[0.8125rem] ring-1 ring-inset ring-brand-100">
                  <p className="font-semibold text-ink">Easy address (any phone)</p>
                  {(org.settings as { site?: { domain?: string } } | null)?.site?.domain && <p className="break-all text-ink">{(org.settings as { site: { domain: string } }).site.domain}/wholesale/{(c as { slug: string }).slug}</p>}
                  <p className="break-all text-ink">eventureos.com.au/{org.slug}/{(c as { slug: string }).slug}</p>
                  <p className="mt-0.5 text-[0.75rem] text-ink-muted">Opens their portal on a phone that has used their link; otherwise it emails the link to the address on file.</p>
                </div>
              )}
              <OrderLinkBox id={c.id} url={orderUrl} email={c.email || c.billing_email} ordering={ws.ordering} active={c.active} canEdit={canManage(role)} lastSent={lastSent} />
            </Panel>
            <Panel icon={FileSignature} title="Supply agreement" action={<Link href={`/wholesale/customers/${id}?tab=agreement`} className="text-[0.8125rem] font-medium text-brand-700 hover:underline">{current ? "Open" : "Add"}</Link>}>
              {contractErr ? <p className="text-[0.8125rem] text-ink-muted">Run the database update 0127_wholesale_contracts.sql to use agreements.</p>
                : current && currentState ? (
                  <dl className="space-y-2 text-[0.8438rem]">
                    <div className="flex justify-between gap-3"><dt className="text-ink-muted">Status</dt><dd><Badge tone={currentState.tone}>{currentState.label}</Badge></dd></div>
                    {currentState.end && <div className="flex justify-between gap-3"><dt className="text-ink-muted">Term ends</dt><dd className="font-medium text-ink">{fmtDate(currentState.end, "long")}</dd></div>}
                    {currentState.notice && <div className="flex justify-between gap-3"><dt className="text-ink-muted">Notice by</dt><dd className="font-medium text-ink">{fmtDate(currentState.notice, "long")}</dd></div>}
                    {current.price_per_kg != null && <div className="flex justify-between gap-3"><dt className="text-ink-muted">Price</dt><dd className="font-medium tabular text-ink">{money(current.price_per_kg, org.currency, { cents: true })}/kg</dd></div>}
                    <div className="flex justify-between gap-3"><dt className="text-ink-muted">Signed copy</dt><dd className="font-medium text-ink">{current.document_path ? "On file" : current.signed ? "Signed — file not attached" : "Not on file"}</dd></div>
                  </dl>
                ) : <p className="text-[0.8125rem] text-ink-muted">No agreement on file for this customer.</p>}
            </Panel>
            <Panel icon={Settings2} title="Account setup">
              <dl className="divide-y divide-line border-t border-line text-[0.8438rem]">
                {[[Tag, "Price group", c.price_group || "Standard prices"], [Wallet, "Payment", c.payment_mode === "invoice" ? `Approved account · ${c.payment_terms_days} days` : (c as { card_last4?: string | null }).card_last4 ? `Card on file · ending ${(c as { card_last4?: string | null }).card_last4}` : "Card — none saved yet"], [Truck, "Delivery", c.fulfilment === "pickup" ? `Pickup · ${day}` : c.fulfilment === "either" ? `Delivery or pickup · ${day}` : `${day} run`], [Layers, "Minimum order", Number(c.min_order) > 0 ? money(c.min_order, org.currency) : "None"]].map(([I, k, v]) => {
                  const Icon = I as typeof Tag;
                  return <div key={k as string} className="flex items-center gap-3 py-2.5"><Icon className="h-4 w-4 shrink-0 text-ink-muted" /><dt className="flex-1 text-ink">{k as string}</dt><dd className="text-right text-ink">{v as string}</dd></div>;
                })}
              </dl>
            </Panel>
            <Panel icon={MapPin} title="Delivery address">
              {address.length ? <address className="not-italic text-[0.875rem] leading-relaxed text-ink"><span className="font-semibold">{c.business_name || c.name}</span>{address.map((l) => <span key={l} className="block">{l}</span>)}</address>
                : <p className="text-[0.8125rem] text-ink-muted">No address yet — add it under Details.</p>}
              {c.delivery_instructions && <p className="mt-2 text-[0.8125rem] text-ink-muted">{c.delivery_instructions}</p>}
            </Panel>
          </div>
        </div>
      )}

      {tab === "orders" && (
        <Panel icon={Receipt} title={list.length >= 200 ? "Orders — latest 200" : `Orders (${list.length})`}>
          {list.length === 0 ? <EmptyState title="No orders yet" /> : orderTable(list)}
        </Panel>
      )}

      {tab === "agreement" && (
        contractErr
          ? <Card className="p-6 text-[0.875rem] text-ink-muted">Agreements need their database update first: run <span className="font-mono">supabase/migrations/0127_wholesale_contracts.sql</span>, then refresh.</Card>
          : <div className="max-w-4xl"><ContractPanel orgId={org.id} customerId={c.id} contracts={contracts} today={today} canEdit={canManage(role)} rowLabels={readAgreementTemplate(org.settings).row_labels} defaults={{ contact_name: c.contact_name, contact_email: c.email || c.billing_email }} /></div>
      )}

      {tab === "standing" && (
        standingErr
          ? <Card className="p-6 text-[0.875rem] text-ink-muted">Standard orders need their database update first: run <span className="font-mono">supabase/migrations/0132_wholesale_po_post_standing.sql</span>, then refresh.</Card>
          : <div className="max-w-4xl"><StandingEditor customerId={c.id} rows={standing} canEdit={canManage(role)}
              products={(((await supabase.from("wholesale_products").select("id, name, active").eq("organisation_id", org.id).order("position").order("name")).data ?? []) as { id: string; name: string; active: boolean }[]).filter((p) => p.active || standing.some((s) => s.lines.some((l) => l.product_id === p.id))).map((p) => ({ id: p.id, name: p.name }))}
              venues={((venueRows ?? []) as VenueRow[]).filter((v) => v.active).map((v) => ({ id: v.id, name: v.name }))}
              nextDelivery={deliveryDateFor(today, c.delivery_weekday ?? ws.deliveryWeekday)} /></div>
      )}

      {tab === "venues" && (
        venueErr
          ? <Card className="p-6 text-[0.875rem] text-ink-muted">Venues and hire need their database update first: run <span className="font-mono">supabase/migrations/0130_wholesale_portal_v2.sql</span>, then refresh.</Card>
          : <div className="max-w-4xl"><VenuesHire customerId={c.id} venues={(venueRows ?? []) as VenueRow[]} hires={((hireRows ?? []) as HireRow[]).map((h) => ({ ...h, weekly_rate: Number(h.weekly_rate) }))} rates={readHireRates(org.settings)} canEdit={canManage(role)} /></div>
      )}

      {tab === "details" && (
        <div className="max-w-4xl"><Card className="p-5"><CustomerForm id={c.id} initial={initial} groups={groups} defaultDay={ws.deliveryWeekday} canEdit={canManage(role)} /></Card></div>
      )}
    </div>
  );
}
