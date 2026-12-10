"use client";

import { useRouter } from "next/navigation";
import { Fragment, useState } from "react";
import { Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormError, Label, inputClass } from "@/components/ui/form";
import { cn } from "@/lib/cn";
import { money } from "@/lib/format";
import type { PackageExtra, PackageRules } from "@/lib/pricing/engine";
import { deletePackage, deleteService, savePackage, saveService, syncFromXeroItems, type ServiceInput } from "./actions";

interface Service extends ServiceInput { id: string; position: number }
interface Pkg { id: string; name: string; summary: string | null; rules: PackageRules; active: boolean }

const blankService: ServiceInput = { code: null, name: "", description: null, category: null, unit: "each", unit_price: 0, tax_rate: 10, xero_account_code: null, active: true };

export function PricingEditor({ services, packages, canEdit, currency }: { services: Service[]; packages: Pkg[]; canEdit: boolean; currency: string }) {
  const [editing, setEditing] = useState<string | null>(null); // service id or "new"
  const [editingPkg, setEditingPkg] = useState<string | null>(null);
  const byId = new Map(services.map((s) => [s.id, s]));

  return (
    <div className="space-y-6">
      {canEdit && <XeroItemsCard />}
      <Card>
        <CardHeader title="Price list"
          subtitle="Everything you charge for. Prices are excluding GST. These appear in Quick add on every quote."
          action={canEdit ? <Button size="sm" onClick={() => setEditing("new")}><Plus className="h-3.5 w-3.5" />Add service</Button> : undefined} />
        {!canEdit && <p className="mx-5 mb-4 rounded-lg bg-zinc-50 px-3 py-2 text-[0.7812rem] text-ink-muted ring-1 ring-inset ring-line">Only owners, admins and managers can change prices.</p>}
        <ul className="divide-y divide-line border-t border-line">
          {editing === "new" && <li className="px-5 py-4"><ServiceForm initial={blankService} onDone={() => setEditing(null)} /></li>}
          {services.map((s, i) => (<Fragment key={s.id}>
            {(i === 0 || services[i - 1].category !== s.category) && (
              <li className="bg-zinc-50 px-5 py-1.5 text-[0.6875rem] font-semibold uppercase tracking-wider text-ink-faint">{s.category || "Other"}</li>
            )}
            <li className="px-5 py-3">
              {editing === s.id ? <ServiceForm initial={s} onDone={() => setEditing(null)} /> : (
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[0.8438rem] font-medium text-ink">{s.name}</span>
                      {s.code && <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[0.6875rem] text-ink-muted">{s.code}</span>}
                      {!s.active && <Badge tone="neutral">Off</Badge>}
                    </div>
                    {s.description && <p className="mt-0.5 line-clamp-2 text-[0.7812rem] text-ink-muted">{s.description}</p>}
                    <p className="mt-0.5 text-[0.75rem] text-ink-faint">{[s.category, s.xero_account_code ? `Xero account ${s.xero_account_code}` : null].filter(Boolean).join(" · ")}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-[0.8438rem] font-semibold text-ink">{money(s.unit_price, currency, { cents: true })}{s.unit ? <span className="font-normal text-ink-muted"> /{s.unit}</span> : null}</div>
                    <div className="text-[0.7188rem] text-ink-faint">{s.tax_rate > 0 ? <>+ GST = {money(s.unit_price * (1 + s.tax_rate / 100), currency, { cents: true })}</> : "No GST"}</div>
                  </div>
                  {canEdit && <button onClick={() => setEditing(s.id)} className="rounded-md p-1.5 text-ink-faint hover:bg-zinc-100 hover:text-ink" aria-label={`Edit ${s.name}`}><Pencil className="h-4 w-4" /></button>}
                </div>
              )}
            </li>
          </Fragment>))}
          {!services.length && editing !== "new" && <li className="px-5 py-6 text-center text-[0.8125rem] text-ink-muted">No services yet.</li>}
        </ul>
      </Card>

      <Card>
        <CardHeader title="Packages & rules"
          subtitle="How a job is priced from its times and number of serves. Used by “Price a job” on a quote."
          action={canEdit && services.length ? <Button size="sm" onClick={() => setEditingPkg("new")}><Plus className="h-3.5 w-3.5" />Add package</Button> : undefined} />
        <ul className="divide-y divide-line border-t border-line">
          {editingPkg === "new" && <li className="px-5 py-4"><PackageForm initial={{ id: "", name: "", summary: null, rules: {}, active: true }} services={services} onDone={() => setEditingPkg(null)} /></li>}
          {packages.map((p) => (
            <li key={p.id} className="px-5 py-4">
              {editingPkg === p.id ? <PackageForm initial={p} services={services} onDone={() => setEditingPkg(null)} /> : (
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2"><span className="text-[0.875rem] font-semibold text-ink">{p.name}</span>{!p.active && <Badge tone="neutral">Off</Badge>}</div>
                    {p.summary && <p className="text-[0.7812rem] text-ink-muted">{p.summary}</p>}
                    <ul className="mt-2 space-y-0.5 text-[0.7812rem] text-ink">
                      {describeRules(p.rules, byId, currency).map((l, i) => <li key={i}>• {l}</li>)}
                    </ul>
                  </div>
                  {canEdit && <button onClick={() => setEditingPkg(p.id)} className="rounded-md p-1.5 text-ink-faint hover:bg-zinc-100 hover:text-ink" aria-label={`Edit ${p.name}`}><Pencil className="h-4 w-4" /></button>}
                </div>
              )}
            </li>
          ))}
          {!packages.length && editingPkg !== "new" && <li className="px-5 py-6 text-center text-[0.8125rem] text-ink-muted">No packages yet.</li>}
        </ul>
      </Card>
    </div>
  );
}

function describeRules(r: PackageRules, byId: Map<string, Service>, currency: string): string[] {
  const nm = (id?: string) => (id && byId.get(id)) || null;
  const p = (s: Service | null, per = true) => s ? `${s.name} ${money(s.unit_price, currency, { cents: true })}${per && s.unit ? "/" + s.unit : ""}${s.tax_rate > 0 ? " + GST" : " (no GST)"}` : "⚠ missing service";
  const out: string[] = [];
  if (r.hire) out.push(`Hire: ${p(nm(r.hire.service_id), false)}`);
  out.push(r.delivery ? `Delivery: ${p(nm(r.delivery.service_id), false)}` : "No delivery charge");
  if (r.staff) {
    const s = r.staff;
    const bits = [p(nm(s.service_id))];
    if (s.setup_minutes) bits.push(`charged from ${s.setup_minutes} min before service`);
    if (s.packdown_minutes) bits.push(`plus ${s.packdown_minutes} min after`);
    if (s.min_hours) bits.push(`${s.min_hours} hr minimum per person`);
    if (s.min_hours_extra && s.min_hours_extra > (s.min_hours ?? 0)) bits.push(`${s.min_hours_extra} hr minimum for extra staff`);
    if (s.included_hours) bits.push(`first ${s.included_hours} hr included${(s.included_applies_to ?? "first") === "first" ? " (first staff member only)" : " (each staff member)"}`);
    if (s.round_to_hours) bits.push(`rounded up to ${s.round_to_hours} hr`);
    out.push(`Staff: ${bits.join(", ")}`);
  }
  if (r.per_serve) out.push(`Per serve: ${p(nm(r.per_serve.service_id))}`);
  const so = r.per_serve?.small_order;
  if (so) out.push(`Small orders: $${so.unit_price} each until the order reaches $${so.min_spend}, then $${so.min_spend} flat until the normal price passes it`);
  if (r.per_serve?.per_person) out.push(`${r.per_serve.per_person} ${r.serves_label ?? "serves"} per person when only the number of people is given`);
  for (const x of r.extras ?? []) out.push(`${x.optional ? "Optional" : "Adds"}: ${p(nm(x.service_id))} ${x.per === "person" ? "per person" : "once per job"}`);
  if (r.pickup) {
    const dn = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const rb = r.pickup.ready_before?.length ? r.pickup.ready_before : [60];
    out.push(`Pickup: ready ${rb.map((m) => `${m} min`).join(" or ")} before the start${r.pickup.earliest ? `, not before ${r.pickup.earliest}` : ""}; returned the next day${r.pickup.closed_days?.length ? ` you're open (closed ${r.pickup.closed_days.map((d) => dn[d]).join(", ")})` : ""}`);
  }
  if (r.extra_staff) out.push(`Suggest a 2nd staff member when over ${r.extra_staff.serves_over} serves and service is ${r.extra_staff.max_service_hours} hrs or less`);
  return out;
}

function ServiceForm({ initial, onDone }: { initial: ServiceInput & { id?: string }; onDone: () => void }) {
  const router = useRouter();
  const [v, setV] = useState({ ...initial, unit_price: String(initial.unit_price), tax_rate: String(initial.tax_rate) });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setPending(true); setError(null);
    const r = await saveService({ ...v, unit_price: Number(v.unit_price), tax_rate: Number(v.tax_rate) });
    setPending(false);
    if (!r.ok) { setError(r.error); return; }
    router.refresh(); onDone();
  }
  async function remove() {
    if (!initial.id || !confirm(`Delete ${initial.name}? Existing quotes keep their lines.`)) return;
    setPending(true);
    const r = await deleteService(initial.id);
    setPending(false);
    if (!r.ok) { setError(r.error); return; }
    router.refresh(); onDone();
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
        <div><Label htmlFor="sv-name">Name</Label><input id="sv-name" value={v.name} onChange={set("name")} className={inputClass} required maxLength={200} /></div>
        <div><Label htmlFor="sv-code" hint="Xero item code">Code</Label><input id="sv-code" value={v.code ?? ""} onChange={set("code")} className={inputClass} maxLength={60} /></div>
      </div>
      <div><Label htmlFor="sv-desc">Description on the quote</Label><textarea id="sv-desc" value={v.description ?? ""} onChange={set("description")} className={cn(inputClass, "min-h-[70px]")} maxLength={4000} /></div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div><Label htmlFor="sv-price" hint="ex GST">Price</Label><input id="sv-price" type="number" step="0.01" min={0} value={v.unit_price} onChange={set("unit_price")} className={inputClass} required /></div>
        <div><Label htmlFor="sv-unit" hint="day, cart, hour…">Per</Label><input id="sv-unit" value={v.unit ?? ""} onChange={set("unit")} className={inputClass} maxLength={40} /></div>
        <div><Label htmlFor="sv-tax">GST</Label>
          <select id="sv-tax" value={Number(v.tax_rate) > 0 ? "gst" : "none"} onChange={(e) => setV({ ...v, tax_rate: e.target.value === "gst" ? "10" : "0" })} className={inputClass}>
            <option value="gst">GST</option><option value="none">No GST</option>
          </select></div>
        <div><Label htmlFor="sv-cat">Group</Label><input id="sv-cat" value={v.category ?? ""} onChange={set("category")} className={inputClass} maxLength={80} /></div>
        <div><Label htmlFor="sv-acc" hint="Xero">Account</Label><input id="sv-acc" value={v.xero_account_code ?? ""} onChange={set("xero_account_code")} className={inputClass} maxLength={20} /></div>
      </div>
      <label className="flex items-center gap-2 text-[0.8125rem]"><input type="checkbox" checked={v.active} onChange={(e) => setV({ ...v, active: e.target.checked })} className="h-4 w-4 rounded" />Available on quotes</label>
      <FormError message={error} />
      <div className="flex items-center gap-2">
        {initial.id && <Button type="button" variant="danger" size="sm" onClick={remove} disabled={pending}><Trash2 className="h-3.5 w-3.5" />Delete</Button>}
        <span className="flex-1" />
        <Button type="button" size="sm" onClick={onDone}>Cancel</Button>
        <Button type="submit" size="sm" variant="primary" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
      </div>
    </form>
  );
}

function ServicePick({ id, label, value, onChange, services, optional }: { id: string; label: string; value: string | undefined; onChange: (v: string) => void; services: Service[]; optional?: string }) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <select id={id} value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={cn(inputClass, "pr-8")}>
        <option value="">{optional ?? "None"}</option>
        {services.map((s) => <option key={s.id} value={s.id}>{s.name}{s.code ? ` (${s.code})` : ""}</option>)}
      </select>
    </div>
  );
}

function PackageForm({ initial, services, onDone }: { initial: Pkg; services: Service[]; onDone: () => void }) {
  const router = useRouter();
  const [name, setName] = useState(initial.name);
  const [summary, setSummary] = useState(initial.summary ?? "");
  const [active, setActive] = useState(initial.active);
  const r = initial.rules;
  const [hire, setHire] = useState(r.hire?.service_id ?? "");
  const [delivery, setDelivery] = useState(r.delivery?.service_id ?? "");
  const [noDelivery, setNoDelivery] = useState(r.delivery?.no_delivery_label ?? "");
  const [calLabel, setCalLabel] = useState(r.calendar_label ?? "");
  const [servesLabel, setServesLabel] = useState(r.serves_label ?? "");
  const [perServe, setPerServe] = useState(r.per_serve?.service_id ?? "");
  const so0 = r.per_serve?.small_order ?? null;
  const [soOn, setSoOn] = useState(!!so0);
  const [soPrice, setSoPrice] = useState(String(so0?.unit_price ?? 5));
  const [soMin, setSoMin] = useState(String(so0?.min_spend ?? 300));
  const [perPerson, setPerPerson] = useState(r.per_serve?.per_person ? String(r.per_serve.per_person) : "");
  const [extras, setExtras] = useState<PackageExtra[]>(r.extras ?? []);
  const [pickupOn, setPickupOn] = useState(!!r.pickup);
  const [readyBefore, setReadyBefore] = useState((r.pickup?.ready_before ?? [60, 30]).join(", "));
  const [earliest, setEarliest] = useState(r.pickup?.earliest ?? "");
  const [closed, setClosed] = useState<number[]>(r.pickup?.closed_days ?? []);
  const [staffSvc, setStaffSvc] = useState(r.staff?.service_id ?? "");
  const [label, setLabel] = useState(r.staff?.label ?? "barista");
  const [setup, setSetup] = useState(String(r.staff?.setup_minutes ?? 0));
  const [packdown, setPackdown] = useState(String(r.staff?.packdown_minutes ?? 0));
  const [minH, setMinH] = useState(String(r.staff?.min_hours ?? 0));
  const [minX, setMinX] = useState(String(r.staff?.min_hours_extra ?? 0));
  const [incl, setIncl] = useState(String(r.staff?.included_hours ?? 0));
  const [inclTo, setInclTo] = useState<"first" | "each">(r.staff?.included_applies_to ?? "first");
  const [round, setRound] = useState(String(r.staff?.round_to_hours ?? 0.5));
  const [extraOn, setExtraOn] = useState(!!r.extra_staff);
  const [extraServes, setExtraServes] = useState(String(r.extra_staff?.serves_over ?? 100));
  const [extraHours, setExtraHours] = useState(String(r.extra_staff?.max_service_hours ?? 3));
  const [extraReason, setExtraReason] = useState(r.extra_staff?.reason ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setPending(true); setError(null);
    const rules: PackageRules = {
      hire: hire ? { service_id: hire } : null,
      delivery: delivery ? { service_id: delivery, ...(noDelivery.trim() ? { no_delivery_label: noDelivery.trim().slice(0, 120) } : {}) } : null,
      per_serve: perServe ? { service_id: perServe, ...(soOn ? { small_order: { unit_price: Number(soPrice) || 0, min_spend: Number(soMin) || 0 } } : {}),
        ...(Number(perPerson) > 0 ? { per_person: Number(perPerson) } : {}) } : null,
      extras: extras.filter((x) => x.service_id).length ? extras.filter((x) => x.service_id) : null,
      pickup: pickupOn ? {
        ready_before: readyBefore.split(/[,\s]+/).map(Number).filter((n) => Number.isFinite(n) && n >= 0),
        ...(earliest ? { earliest } : {}), ...(closed.length ? { closed_days: [...closed].sort() } : {}),
      } : null,
      staff: staffSvc ? {
        service_id: staffSvc, label: label.trim() || "staff", setup_minutes: Number(setup) || 0, packdown_minutes: Number(packdown) || 0,
        min_hours: Number(minH) || 0, min_hours_extra: Number(minX) || 0, included_hours: Number(incl) || 0, included_applies_to: inclTo, round_to_hours: Number(round) || 0,
      } : null,
      ...(calLabel.trim() ? { calendar_label: calLabel.trim().slice(0, 60) } : {}),
      ...(servesLabel.trim() ? { serves_label: servesLabel.trim().slice(0, 30) } : {}),
      extra_staff: staffSvc && extraOn ? { serves_over: Number(extraServes) || 0, max_service_hours: Number(extraHours) || 0, reason: extraReason.trim() || undefined } : null,
    };
    const res = await savePackage({ id: initial.id || undefined, name, summary: summary || null, rules, active });
    setPending(false);
    if (!res.ok) { setError(res.error); return; }
    router.refresh(); onDone();
  }
  async function remove() {
    if (!initial.id || !confirm(`Delete the ${initial.name} package?`)) return;
    setPending(true);
    const res = await deletePackage(initial.id);
    setPending(false);
    if (!res.ok) { setError(res.error); return; }
    router.refresh(); onDone();
  }
  const num = (id: string, lbl: string, val: string, set: (v: string) => void, hint?: string, step = "0.5") => (
    <div><Label htmlFor={id} hint={hint}>{lbl}</Label><input id={id} type="number" min={0} step={step} value={val} onChange={(e) => set(e.target.value)} className={inputClass} /></div>
  );

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div><Label htmlFor="pk-name">Package name</Label><input id="pk-name" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} required maxLength={120} /></div>
        <div><Label htmlFor="pk-sum" hint="shown when picking">Summary</Label><input id="pk-sum" value={summary} onChange={(e) => setSummary(e.target.value)} className={inputClass} maxLength={300} /></div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <ServicePick id="pk-hire" label="Hire" value={hire} onChange={setHire} services={services} />
        <ServicePick id="pk-del" label="Delivery / setup" value={delivery} onChange={setDelivery} services={services} optional="None (no delivery charge)" />
        <ServicePick id="pk-serve" label="Per serve" value={perServe} onChange={setPerServe} services={services} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><Label htmlFor="pk-cal" hint="calendar title, before the client's name">Shows in the calendar as</Label>
          <input id="pk-cal" value={calLabel} onChange={(e) => setCalLabel(e.target.value)} placeholder={name || "e.g. Coffee Cart"} className={inputClass} maxLength={60} /></div>
        <div><Label htmlFor="pk-serves" hint="e.g. 100 coffees">Serves are called</Label>
          <input id="pk-serves" value={servesLabel} onChange={(e) => setServesLabel(e.target.value)} placeholder="serves" className={inputClass} maxLength={30} /></div>
      </div>
      {perServe && (
        <div className="rounded-lg p-3 ring-1 ring-inset ring-line">
          <label className="flex items-center gap-2 text-[0.8125rem]"><input type="checkbox" checked={soOn} onChange={(e) => setSoOn(e.target.checked)} className="h-4 w-4 rounded" />Small-order price (higher per serve until a minimum spend)</label>
          {soOn && (<>
            <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {num("pk-sop", "Small-order price", soPrice, setSoPrice, "each, ex GST", "0.05")}
              {num("pk-som", "Until the order reaches", soMin, setSoMin, "ex GST, then flat until the normal price passes it", "1")}
            </div>
            <p className="mt-2 text-[0.75rem] text-ink-muted">E.g. $5 until $300 with coffees at $3: 20 coffees $100, 60 to 100 coffees $300, 150 coffees $450. Quotes in the flat range are written up at the top of it.</p>
          </>)}
        </div>
      )}
      {perServe && (
        <div className="sm:max-w-xs">
          {num("pk-pp", "Serves per person", perPerson, setPerPerson, "when only people are given, e.g. 1.5", "0.5")}
        </div>
      )}
      <fieldset className="rounded-lg p-3 ring-1 ring-inset ring-line">
        <legend className="px-1 text-[0.7812rem] font-semibold text-ink">Extra lines</legend>
        <p className="text-[0.75rem] text-ink-muted">Added to every job priced with this package, per person or once per job. Optional lines are shown for the customer to tick.</p>
        <ul className="mt-2 space-y-2">
          {extras.map((x, i) => (
            <li key={i} className="grid gap-2 sm:grid-cols-[1fr_150px_auto_auto] sm:items-end">
              <ServicePick id={`pk-ex-${i}`} label="Service" value={x.service_id} onChange={(v) => setExtras(extras.map((y, j) => (j === i ? { ...y, service_id: v } : y)))} services={services} optional="Choose…" />
              <div><Label htmlFor={`pk-exper-${i}`}>Charged</Label>
                <select id={`pk-exper-${i}`} value={x.per} onChange={(e) => setExtras(extras.map((y, j) => (j === i ? { ...y, per: e.target.value === "person" ? "person" : "job" } : y)))} className={inputClass}>
                  <option value="person">Per person</option><option value="job">Once per job</option>
                </select></div>
              <label className="flex min-h-[2.5rem] items-center gap-2 text-[0.8125rem] text-ink"><input type="checkbox" checked={!!x.optional} onChange={(e) => setExtras(extras.map((y, j) => (j === i ? { ...y, optional: e.target.checked } : y)))} className="h-4 w-4 rounded" />Optional</label>
              <Button type="button" size="sm" onClick={() => setExtras(extras.filter((_, j) => j !== i))} aria-label="Remove this extra line"><Trash2 className="h-3.5 w-3.5" /></Button>
            </li>
          ))}
        </ul>
        <Button type="button" size="sm" className="mt-2" onClick={() => setExtras([...extras, { service_id: "", per: "job" }])}><Plus className="h-3.5 w-3.5" />Add a line</Button>
      </fieldset>
      <fieldset className="rounded-lg p-3 ring-1 ring-inset ring-line">
        <legend className="px-1 text-[0.7812rem] font-semibold text-ink">Customer pickup</legend>
        <label className="flex items-center gap-2 text-[0.8125rem] text-ink"><input type="checkbox" checked={pickupOn} onChange={(e) => setPickupOn(e.target.checked)} className="h-4 w-4 rounded" />The customer picks it up and brings it back</label>
        {pickupOn && (<>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <div><Label htmlFor="pk-rb" hint="minutes before the start, first is the default">Ready</Label>
              <input id="pk-rb" value={readyBefore} onChange={(e) => setReadyBefore(e.target.value)} placeholder="60, 30" className={inputClass} /></div>
            <div><Label htmlFor="pk-early" hint="e.g. 07:30">Earliest pickup</Label>
              <input id="pk-early" type="time" value={earliest} onChange={(e) => setEarliest(e.target.value)} className={inputClass} /></div>
          </div>
          <div className="mt-3">
            <span className="text-[0.7812rem] font-medium text-ink">Closed on</span>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1.5 text-[0.8125rem] text-ink">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, i) => (
                <label key={d} className="flex items-center gap-1.5"><input type="checkbox" checked={closed.includes(i)} onChange={(e) => setClosed(e.target.checked ? [...closed, i] : closed.filter((x) => x !== i))} className="h-4 w-4 rounded" />{d}</label>
              ))}
            </div>
          </div>
          <p className="mt-2 text-[0.75rem] text-ink-muted">Adds a “Pickup &amp; return” line with the pickup time and the day to bring it back: the next day you&apos;re open.</p>
        </>)}
      </fieldset>
      {delivery && (
        <div className="sm:max-w-md">
          <Label htmlFor="pk-nodel" hint="optional — shown as a $0 line">When delivery is left off, show</Label>
          <input id="pk-nodel" value={noDelivery} onChange={(e) => setNoDelivery(e.target.value)} placeholder="e.g. Free pickup & return" className={inputClass} maxLength={120} />
        </div>
      )}
      <fieldset className="rounded-lg p-3 ring-1 ring-inset ring-line">
        <legend className="px-1 text-[0.7812rem] font-semibold text-ink">Staff</legend>
        <div className="grid gap-3 sm:grid-cols-4">
          <div className="sm:col-span-2"><ServicePick id="pk-staff" label="Hourly rate" value={staffSvc} onChange={setStaffSvc} services={services} optional="No staff charge" /></div>
          <div><Label htmlFor="pk-label">Called</Label><input id="pk-label" value={label} onChange={(e) => setLabel(e.target.value)} className={inputClass} maxLength={30} /></div>
          {num("pk-round", "Round up to", round, setRound, "hrs")}
          {num("pk-setup", "Paid before service", setup, setSetup, "min", "5")}
          {num("pk-pack", "Paid after service", packdown, setPackdown, "min", "5")}
          {num("pk-min", "Minimum per person", minH, setMinH, "hrs")}
          {num("pk-minx", "Minimum for extra staff", minX, setMinX, "2nd, 3rd… hrs")}
          {num("pk-incl", "Hours included", incl, setIncl, "not charged")}
        </div>
        {Number(incl) > 0 && (
          <div className="mt-3 flex flex-wrap gap-4 text-[0.8125rem]">
            <label className="flex items-center gap-2"><input type="radio" checked={inclTo === "first"} onChange={() => setInclTo("first")} />Included hours for the first staff member only</label>
            <label className="flex items-center gap-2"><input type="radio" checked={inclTo === "each"} onChange={() => setInclTo("each")} />For each staff member</label>
          </div>
        )}
        <label className="mt-3 flex items-center gap-2 text-[0.8125rem]"><input type="checkbox" checked={extraOn} onChange={(e) => setExtraOn(e.target.checked)} className="h-4 w-4 rounded" />Recommend a second staff member for busy, short jobs</label>
        {extraOn && (
          <div className="mt-2 grid gap-3 sm:grid-cols-[120px_120px_1fr]">
            {num("pk-xs", "Over serves", extraServes, setExtraServes, undefined, "1")}
            {num("pk-xh", "Service hrs ≤", extraHours, setExtraHours)}
            <div><Label htmlFor="pk-xr" hint="shown when pricing">Why</Label><input id="pk-xr" value={extraReason} onChange={(e) => setExtraReason(e.target.value)} className={inputClass} maxLength={500} /></div>
          </div>
        )}
      </fieldset>
      <label className="flex items-center gap-2 text-[0.8125rem]"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="h-4 w-4 rounded" />Available in “Price a job”</label>
      <FormError message={error} />
      <div className="flex items-center gap-2">
        {initial.id && <Button type="button" variant="danger" size="sm" onClick={remove} disabled={pending}><Trash2 className="h-3.5 w-3.5" />Delete</Button>}
        <span className="flex-1" />
        <Button type="button" size="sm" onClick={onDone}>Cancel</Button>
        <Button type="submit" size="sm" variant="primary" disabled={pending}>{pending ? "Saving…" : "Save package"}</Button>
      </div>
    </form>
  );
}

function XeroItemsCard() {
  const router = useRouter();
  const [accounts, setAccounts] = useState("210, 211, 212, 213, 214, 215");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ updated: string[]; added: string[]; seen: number } | null>(null);
  async function run() {
    setPending(true); setError(null); setResult(null);
    const r = await syncFromXeroItems(accounts).catch(() => ({ ok: false as const, error: "Couldn't reach the server. Try again." }));
    setPending(false);
    if (!r.ok) { setError(r.error); return; }
    setResult(r.data); router.refresh();
  }
  return (
    <Card>
      <CardHeader title="Match your Xero items"
        subtitle="Copies each Xero item's code and account onto the matching service here (matched by code, then exact name). Prices here are not changed. Sold Xero items on these accounts that aren't here yet are added." />
      <div className="flex flex-wrap items-end gap-3 px-5 pb-4">
        <div className="min-w-[14rem] flex-1"><Label htmlFor="xi-acc" hint="revenue account codes">Add new items from accounts</Label>
          <input id="xi-acc" value={accounts} onChange={(e) => setAccounts(e.target.value)} className={inputClass} /></div>
        <Button onClick={run} disabled={pending}><RefreshCw className={cn("h-3.5 w-3.5", pending && "animate-spin")} />{pending ? "Checking Xero…" : "Match Xero items"}</Button>
      </div>
      {error && <div className="px-5 pb-4"><FormError message={error} /></div>}
      {result && (
        <div className="mx-5 mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-[0.7812rem] text-emerald-900 ring-1 ring-inset ring-emerald-100">
          Checked {result.seen} Xero items. {result.updated.length ? `Updated: ${result.updated.join("; ")}.` : "Nothing to update."} {result.added.length ? `Added: ${result.added.join(", ")}.` : ""}
        </div>
      )}
    </Card>
  );
}
