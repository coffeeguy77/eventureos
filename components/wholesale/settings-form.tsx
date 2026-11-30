"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Globe, Link2, Loader2, Mail, Truck, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError, Input, Label, Select } from "@/components/ui/form";
import { Switch } from "@/components/wholesale/products-editor";
import { saveWholesaleSettings, type WholesaleSettingsInput } from "@/app/(app)/wholesale/actions";
import { WEEKDAYS } from "@/lib/wholesale/rules";

/** A settings card with an icon tile (the wholesale design). */
export function SettingsCard({ icon: I, title, children }: { icon: typeof Truck; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-surface p-5 ring-1 ring-line sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600"><I className="h-5 w-5" /></span>
        <h2 className="text-[1.25rem] font-bold tracking-tight text-ink">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Money({ id, value, onChange, disabled }: { id: string; value: number; onChange: (n: number) => void; disabled: boolean }) {
  return (
    <div className="flex h-11 overflow-hidden rounded-lg ring-1 ring-inset ring-line-strong focus-within:ring-2 focus-within:ring-brand-400">
      <span className="grid place-items-center bg-zinc-50 px-3 text-[0.8125rem] font-medium text-ink-muted">AUD $</span>
      <input id={id} type="number" min={0} step="0.01" value={value} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} className="min-w-0 flex-1 bg-surface px-3 text-[0.9375rem] tabular text-ink outline-none" />
      <span className="grid place-items-center px-3 text-[0.8125rem] text-ink-muted">ex GST</span>
    </div>
  );
}

export function WholesaleSettingsForm({ initial, gmail, stripe, canEdit, importer, orgSlug, domain }: { initial: WholesaleSettingsInput; gmail: boolean; stripe: boolean; canEdit: boolean; importer: React.ReactNode; orgSlug: string; domain: string | null }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const set = <K extends keyof WholesaleSettingsInput>(k: K, val: WholesaleSettingsInput[K]) => { setV((x) => ({ ...x, [k]: val })); setSaved(false); };
  const save = () => start(async () => { setErr(null); const r = await saveWholesaleSettings(v).catch(() => ({ ok: false as const, error: "Couldn't reach the server." })); if (!r.ok) setErr(r.error); else { setSaved(true); router.refresh(); } });
  const ro = !canEdit;
  const labels = v.box_kg > 0 ? `e.g. ${v.box_kg * 3} kg = 3 labels` : "";

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <h1 className="text-[1.875rem] font-bold tracking-tight text-ink sm:text-[2.5rem]">Wholesale settings</h1>
        {canEdit && <div className="flex items-center gap-3">{saved && <span role="status" className="text-[0.8125rem] text-emerald-700">Saved.</span>}<Button variant="primary" className="h-11 px-6 text-[0.9375rem]" disabled={pending} onClick={save}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}Save changes</Button></div>}
      </div>
      <FormError message={err} />
      <section className={`mb-6 rounded-2xl p-5 ring-1 sm:p-6 ${v.portal_live ? "bg-emerald-50 ring-emerald-200" : "bg-surface ring-line"}`}>
        <div className="flex items-start gap-4">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600"><Globe className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[1.25rem] font-bold tracking-tight text-ink">Wholesale portal {v.portal_live ? "is live" : "is off"}</h2>
            <p className="mt-0.5 text-[0.875rem] text-ink-muted">{v.portal_live ? "Customers can open their portal: order, history, help, contract and account." : "Customers see a \"coming soon\" page. You can still preview any customer's portal while you're signed in."} Press Save changes after switching.</p>
            <p className="mt-2 break-all text-[0.8125rem] text-ink-muted">Customer addresses: <span className="font-medium text-ink">{domain ? `${domain}/wholesale/<customer>` : `eventureos.com.au/${orgSlug}/<customer>`}</span>{domain ? <> or <span className="font-medium text-ink">eventureos.com.au/{orgSlug}/&lt;customer&gt;</span></> : null}</p>
          </div>
          <Switch label="Wholesale portal open to customers" checked={!!v.portal_live} disabled={ro} onChange={(x) => set("portal_live", x)} />
        </div>
      </section>
      <div className="mt-2 grid gap-6 xl:grid-cols-2">
        <SettingsCard icon={Truck} title="Delivery run">
          <div className="max-w-sm"><Label htmlFor="ws-day">Usual delivery day</Label>
            <Select id="ws-day" className="h-11" value={v.delivery_weekday} onChange={(e) => set("delivery_weekday", Number(e.target.value))} disabled={ro}>{WEEKDAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</Select></div>
          <p className="mt-2 text-[0.8125rem] text-ink-muted">Orders placed on the delivery day go on the next run. Customers can have their own delivery day.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div><Label htmlFor="ws-box">Coffee per box</Label>
              <div className="flex h-11 overflow-hidden rounded-lg ring-1 ring-inset ring-line-strong focus-within:ring-2 focus-within:ring-brand-400">
                <input id="ws-box" type="number" min={1} max={100} step="0.5" value={v.box_kg} onChange={(e) => set("box_kg", Number(e.target.value))} disabled={ro} className="min-w-0 flex-1 bg-surface px-3 text-[0.9375rem] tabular text-ink outline-none" />
                <span className="grid place-items-center px-3 text-[0.8125rem] text-ink-muted">kg</span>
              </div></div>
            <div><p className="mb-1.5 text-[0.7812rem] font-medium text-ink">Box labels</p><p className="flex h-11 items-center rounded-lg bg-zinc-50 px-3 text-[0.875rem] text-ink-muted">{labels || "—"}</p></div>
          </div>
          <p className="mt-2 text-[0.8125rem] text-ink-muted">One label per box of coffee, plus one more when an order has other items.</p>
          <div className="mt-5"><Label htmlFor="ws-pickup" hint="shown when a customer chooses Pickup">Pickup hours</Label>
            <Input id="ws-pickup" className="h-11" value={v.pickup_hours ?? ""} onChange={(e) => set("pickup_hours", e.target.value)} disabled={ro} placeholder="Mon–Fri 7am–3pm · Sat 8am–1pm" /></div>
        </SettingsCard>

        <SettingsCard icon={Mail} title="Ordermentum email orders">
          <div className="flex items-start gap-3"><Switch label="Read order emails in Gmail" checked={v.email_import} disabled={ro} onChange={(x) => set("email_import", x)} />
            <div><p className="text-[0.9375rem] font-semibold text-ink">Read order emails in Gmail</p><p className="text-[0.8125rem] text-ink-muted">Checked every 10 minutes.</p>
              {!gmail && <p className="mt-1 text-[0.8125rem] text-amber-700">Gmail isn&apos;t connected — connect it in Settings → Integrations.</p>}</div></div>
          {v.email_import && (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div><Label htmlFor="ws-from">Sender</Label><Input id="ws-from" className="h-11" type="email" value={v.import_from} onChange={(e) => set("import_from", e.target.value)} disabled={ro} /></div>
              <div><Label htmlFor="ws-subj">Subject starts with</Label><Input id="ws-subj" className="h-11" value={v.import_subject} onChange={(e) => set("import_subject", e.target.value)} disabled={ro} /></div>
            </div>
          )}
        </SettingsCard>

        <SettingsCard icon={Link2} title="Online ordering & freight">
          <div className="flex items-start gap-3"><Switch label="Allow orders via private customer links" checked={v.ordering} disabled={ro} onChange={(x) => set("ordering", x)} />
            <div><p className="text-[0.9375rem] font-semibold text-ink">Allow orders via private customer links</p><p className="text-[0.8125rem] text-ink-muted">Card customers pay through Stripe. Account customers pay by invoice.</p>
              {!stripe && <p className="mt-1 text-[0.8125rem] text-amber-700">Stripe isn&apos;t connected, so card customers can&apos;t order yet.</p>}</div></div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div><Label htmlFor="ws-freight">Freight per order</Label><Money id="ws-freight" value={v.freight} disabled={ro} onChange={(n) => set("freight", n)} /></div>
            <div><Label htmlFor="ws-free">Free freight from</Label><Money id="ws-free" value={v.free_freight_over} disabled={ro} onChange={(n) => set("free_freight_over", n)} /></div>
          </div>
          <p className="mt-2 text-[0.8125rem] text-ink-muted">$0 freight means every order ships free. A $0 threshold turns the free-freight threshold off.</p>
        </SettingsCard>

        <SettingsCard icon={Upload} title="Import Ordermentum history">{importer}</SettingsCard>
      </div>
    </div>
  );
}
