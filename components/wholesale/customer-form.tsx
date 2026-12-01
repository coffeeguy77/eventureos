"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FormError, Input, Label, Select, Textarea } from "@/components/ui/form";
import { emailOrderingLinkAction, saveCustomer, type CustomerInput } from "@/app/(app)/wholesale/actions";
import { WEEKDAYS } from "@/lib/wholesale/rules";

/** Add / edit a wholesale customer: details, how they pay, their price group and delivery day. */
export function CustomerForm({ id, initial, groups, defaultDay, canEdit, ordering = true }: { id: string | null; initial: CustomerInput; groups: string[]; defaultDay: number; canEdit: boolean; ordering?: boolean }) {
  const router = useRouter();
  const [v, setV] = useState<CustomerInput>(initial);
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [welcome, setWelcome] = useState(ordering);
  const set = <K extends keyof CustomerInput>(k: K, val: CustomerInput[K]) => { setV((x) => ({ ...x, [k]: val })); setSaved(false); };
  const save = () => start(async () => {
    setErr(null);
    const r = await saveCustomer(id, v).catch(() => ({ ok: false as const, error: "Couldn't reach the server." }));
    if (!r.ok) { setErr(r.error); return; }
    setSaved(true);
    if (!id) {
      // New customer: welcome email with their ordering link (when ticked and they have an email)
      if (welcome && (v.email || v.billing_email)) {
        const w = await emailOrderingLinkAction(r.data.id).catch(() => ({ ok: false as const, error: "Couldn't reach the server." }));
        if (!w.ok) { router.push(`/wholesale/customers/${r.data.id}?welcome=failed`); return; }
        router.push(`/wholesale/customers/${r.data.id}?welcome=sent`); return;
      }
      router.push(`/wholesale/customers/${r.data.id}`);
    } else router.refresh();
  });
  const text = (k: keyof CustomerInput, label: string, o: { type?: string; hint?: string; span?: boolean } = {}) => (
    <div className={o.span ? "sm:col-span-2" : undefined}><Label htmlFor={`wc-${k}`} hint={o.hint}>{label}</Label>
      <Input id={`wc-${k}`} type={o.type ?? "text"} value={(v[k] as string | null) ?? ""} onChange={(e) => set(k, e.target.value as never)} disabled={!canEdit} /></div>
  );
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        {text("name", "Name", { hint: "as they're known (trading name)" })}
        {text("business_name", "Business / billing name")}
        {text("contact_name", "Contact person")}
        {text("phone", "Phone", { type: "tel" })}
        {text("email", "Email", { type: "email", hint: "order confirmations and the ordering link" })}
        {text("billing_email", "Accounts email", { type: "email", hint: "if different" })}
        {text("address1", "Address", { span: true })}
        {text("address2", "Address line 2", { span: true })}
        {text("suburb", "Suburb")}
        <div className="grid grid-cols-2 gap-3">{text("state", "State")}{text("postcode", "Postcode")}</div>
        {text("abn", "ABN")}
        <div className="sm:col-span-2"><Label htmlFor="wc-slug" hint="their easy web address — letters, numbers, dashes">Web address</Label>
          <div className="flex h-10 overflow-hidden rounded-lg ring-1 ring-inset ring-line-strong focus-within:ring-2 focus-within:ring-brand-400">
            <span className="grid shrink-0 place-items-center bg-zinc-50 px-3 text-[0.8125rem] text-ink-muted">…/</span>
            <input id="wc-slug" value={v.slug ?? ""} disabled={!canEdit} onChange={(e) => set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, ""))} placeholder="royalgolfclub" className="min-w-0 flex-1 bg-surface px-3 text-[0.9375rem] text-ink outline-none" />
          </div>
          <p className="mt-1 text-[0.7188rem] text-ink-faint">Made from the name for new customers. Customers type eventureos.com.au/&lt;your business&gt;/{v.slug || "…"} on any phone.</p></div>
        <div><Label htmlFor="wc-group" hint="their special prices">Price group</Label>
          <Select id="wc-group" value={v.price_group ?? ""} onChange={(e) => set("price_group", e.target.value)} disabled={!canEdit}>
            <option value="">Standard prices</option>
            {[...new Set([...groups, ...(v.price_group ? [v.price_group] : [])])].map((g) => <option key={g} value={g}>{g}</option>)}
          </Select>
          <p className="mt-1 text-[0.7188rem] text-ink-faint">Add or rename groups in Products &amp; prices → Price groups.</p></div>
      </div>
      <fieldset className="rounded-xl p-4 ring-1 ring-inset ring-line">
        <legend className="px-1 text-[0.8125rem] font-semibold text-ink">Ordering & payment</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><Label htmlFor="wc-pay">How they pay</Label>
            <Select id="wc-pay" value={v.payment_mode} onChange={(e) => set("payment_mode", e.target.value as "card" | "invoice")} disabled={!canEdit}>
              <option value="card">Card on file — charged on every order</option>
              <option value="invoice">Approved account — pay by invoice</option>
            </Select></div>
          {v.payment_mode === "invoice" && <div><Label htmlFor="wc-terms" hint="days after ordering">Payment terms</Label><Input id="wc-terms" type="number" min={0} max={120} value={v.payment_terms_days} onChange={(e) => set("payment_terms_days", Number(e.target.value))} disabled={!canEdit} /></div>}
          <div><Label htmlFor="wc-ful" hint="pickup: no delivery fee or minimum">Delivery or pickup</Label>
            <Select id="wc-ful" value={v.fulfilment ?? "delivery"} onChange={(e) => set("fulfilment", e.target.value as "delivery" | "pickup" | "either" | "post")} disabled={!canEdit}>
              <option value="delivery">We deliver</option>
              <option value="post">We post it (courier, sent when received)</option>
              <option value="pickup">They pick up</option>
              <option value="either">They choose each order</option>
            </Select></div>
          <div><Label htmlFor="wc-day">{v.fulfilment === "pickup" ? "Ready day" : "Delivery day"}</Label>
            <Select id="wc-day" value={v.delivery_weekday ?? ""} onChange={(e) => set("delivery_weekday", e.target.value === "" ? null : Number(e.target.value))} disabled={!canEdit}>
              <option value="">Usual run ({WEEKDAYS[defaultDay]})</option>
              {WEEKDAYS.map((d, i) => i === defaultDay ? null : <option key={d} value={i}>{d}</option>)}
            </Select></div>
          <div><Label htmlFor="wc-min" hint={v.fulfilment === "pickup" ? "not used for pickup" : "before GST, 0 = none"}>Minimum order $</Label><Input id="wc-min" type="number" min={0} step="0.01" value={v.min_order} onChange={(e) => set("min_order", Number(e.target.value))} disabled={!canEdit} /></div>
          <div><Label htmlFor="wc-fr" hint="ex GST — blank = the standard fee">Their delivery fee $</Label><Input id="wc-fr" type="number" min={0} step="0.01" value={v.freight_override ?? ""} onChange={(e) => set("freight_override", e.target.value === "" ? null : Number(e.target.value))} disabled={!canEdit} placeholder="Standard" /></div>
          <div><Label htmlFor="wc-po" hint="they can update it in their portal">Purchase order number</Label><Input id="wc-po" value={v.po_number ?? ""} onChange={(e) => set("po_number", e.target.value)} disabled={!canEdit} /></div>
          <label className="flex items-center gap-2 self-end pb-2 text-[0.8125rem] text-ink sm:col-span-2"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={!!v.requires_po} onChange={(e) => set("requires_po", e.target.checked)} disabled={!canEdit} />A purchase order number is needed to order</label>
          <label className="flex items-center gap-2 pb-2 text-[0.8125rem] text-ink sm:col-span-2"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={!!v.email_invoice} onChange={(e) => set("email_invoice", e.target.checked)} disabled={!canEdit} />Email the tax invoice (PDF) with each order — to their email(s) and whoever placed it</label>
        </div>
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><Label htmlFor="wc-del" hint="shown on the run sheet">Delivery instructions</Label><Textarea id="wc-del" rows={2} value={v.delivery_instructions ?? ""} onChange={(e) => set("delivery_instructions", e.target.value)} disabled={!canEdit} /></div>
        <div><Label htmlFor="wc-notes" hint="only your team">Notes</Label><Textarea id="wc-notes" rows={2} value={v.notes ?? ""} onChange={(e) => set("notes", e.target.value)} disabled={!canEdit} /></div>
      </div>
      <label className="flex items-center gap-2 text-[0.8125rem] text-ink"><input type="checkbox" className="h-4 w-4 accent-brand-500" checked={v.active} onChange={(e) => set("active", e.target.checked)} disabled={!canEdit} />Active <span className="text-ink-faint">(untick when they stop ordering — their ordering link stops working)</span></label>
      <FormError message={err} />
      {canEdit && !id && (
        <label className="flex items-start gap-2 rounded-lg bg-zinc-50 px-3 py-2.5 text-[0.8125rem] text-ink ring-1 ring-inset ring-line">
          <input type="checkbox" checked={welcome} onChange={(e) => setWelcome(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-line-strong text-brand-600" />
          <span>Send them a welcome email with their ordering link
            <span className="block text-[0.75rem] text-ink-muted">{!(v.email || v.billing_email) ? "Add their email above to send it." : ordering ? `Goes to ${v.email || v.billing_email}.` : "Online ordering is switched off in Wholesale → Settings — the link will show a “contact us” message until it's on."}</span></span>
        </label>
      )}
      {canEdit && <div className="flex items-center justify-end gap-3">{saved && <span className="text-[0.75rem] text-emerald-700">Saved.</span>}<Button variant="primary" onClick={save} disabled={pending || !v.name.trim()}>{pending ? "Saving…" : id ? "Save changes" : welcome && (v.email || v.billing_email) ? "Add customer & send welcome" : "Add customer"}</Button></div>}
    </div>
  );
}
