"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Plus, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError, Input, Label, Select, Textarea } from "@/components/ui/form";
import { cn } from "@/lib/cn";
import { createUnit, deleteUnit, saveExpenses, previewKeyword, saveIncome, syncIncome, saveStaff, syncPayroll, syncSquare, syncSupplierSpend, updateUnit, type ExpenseInput, type IncomeInput, type KeywordMatch, type StaffInput } from "@/app/(app)/business-sale/actions";
import { yearlyCost } from "@/lib/sales/pnl";
import { aud } from "./charts";

/** Bring in Square sales, carrying on automatically until every location-month is in. */
export function SquareSync({ connected, firstDone }: { connected: boolean; firstDone: boolean }) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState<number | null>(null);
  if (!connected) return <a href="/settings/integrations/square" className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-ink px-4 text-[0.875rem] font-semibold text-surface">Connect Square</a>;
  const go = async (full: boolean) => {
    setBusy(true); setErr(null); setMsg(null);
    for (let i = 0; i < 400; i++) {
      const r = await syncSquare(full && i === 0);
      if (!r.ok) { setErr(r.error); break; }
      setMsg(r.data.message);
      setPct(r.data.total ? Math.round((r.data.done / r.data.total) * 100) : null);
      if (!r.data.partial) break;
    }
    setBusy(false); setPct(null);
    router.refresh();
  };
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" disabled={busy} onClick={() => go(false)}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}{firstDone ? "Update Square sales" : "Bring in 3 years of Square sales"}</Button>
        {firstDone && <Button disabled={busy} onClick={() => go(true)}>Reload 3 years</Button>}
      </div>
      {pct !== null && <div className="h-2 overflow-hidden rounded-full bg-canvas"><div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${pct}%` }} /></div>}
      {msg && <p className="text-[0.8125rem] text-ink-muted">{msg}</p>}
      <FormError message={err} />
    </div>
  );
}

export function XeroSpendSync({ connected }: { connected: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (!connected) return <a href="/settings/integrations/xero" className="text-[0.8125rem] font-medium text-brand-700 underline">Connect Xero to use your actual suppliers</a>;
  return (
    <div className="space-y-1.5">
      <Button disabled={pending} onClick={() => start(async () => { setMsg(null); const r = await syncSupplierSpend(); setMsg(r.ok ? { ok: true, text: r.data.message } : { ok: false, text: r.error }); router.refresh(); })}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}Refresh supplier spend and income from Xero
      </Button>
      {msg && <p className={cn("text-[0.8125rem]", msg.ok ? "text-ink-muted" : "text-rose-600")}>{msg.text}</p>}
    </div>
  );
}

export function NewUnit({ parents }: { parents: { id: string; name: string }[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<{ name: string; kind: "business" | "division" | "asset"; parent_id: string }>({ name: "", kind: "business", parent_id: "" });
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!open) return <Button variant="primary" onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Add a business or division</Button>;
  return (
    <div className="w-full space-y-3 rounded-2xl bg-surface p-4 ring-1 ring-line sm:w-[28rem]">
      <div><Label htmlFor="nu-name">Name</Label><Input id="nu-name" autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Tulip Tops café, or Coffee carts" /></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><Label htmlFor="nu-kind">What&apos;s for sale</Label>
          <Select id="nu-kind" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as "business" | "division" | "asset" })}><option value="business">The whole business</option><option value="division">A division / part of it</option><option value="asset">An item on its own (e.g. a food trailer)</option></Select></div>
        {f.kind !== "business" && parents.length > 0 && (
          <div><Label htmlFor="nu-parent">Part of</Label><Select id="nu-parent" value={f.parent_id} onChange={(e) => setF({ ...f, parent_id: e.target.value })}><option value="">—</option>{parents.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></div>
        )}
      </div>
      <FormError message={err} />
      <div className="flex gap-2">
        <Button onClick={() => setOpen(false)}>Cancel</Button>
        <Button variant="primary" disabled={pending} onClick={() => start(async () => { setErr(null); const r = await createUnit({ name: f.name, kind: f.kind, parent_id: f.parent_id || null }); if (!r.ok) { setErr(r.error); return; } router.push(`/business-sale/${r.data.id}${f.kind === "asset" ? "" : "?tab=setup"}`); })}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}Create</Button>
      </div>
    </div>
  );
}

const PRESETS: StaffInput[] = [
  { role: "Chef", headcount: 1, pay_type: "annual", annual: 85000 },
  { role: "Barista", headcount: 2, pay_type: "hourly", hourly: 35, hours_per_shift: 7, shifts_per_week: 5, weeks_per_year: 52 },
  { role: "Kitchen hand", headcount: 1, pay_type: "hourly", hourly: 30, hours_per_shift: 6, shifts_per_week: 5, weeks_per_year: 52 },
  { role: "Front of house", headcount: 1, pay_type: "hourly", hourly: 32, hours_per_shift: 7, shifts_per_week: 5, weeks_per_year: 52 },
  { role: "Manager", headcount: 1, pay_type: "annual", annual: 75000 },
];
const nz = (v: unknown) => (v === null || v === undefined || v === "" ? null : Number(v));
const ROLES = ["Chef", "Cook", "Barista", "FOH", "Kitchen hand", "Manager", "Roaster", "Owner"];
const uniq = (xs: string[]) => { const seen = new Set<string>(); return xs.filter((x) => { const k = x.trim().toLowerCase(); if (!k || seen.has(k)) return false; seen.add(k); return true; }); };

/** A role/department: the usual ones, any already used, or the seller's own label. */
function RolePicker({ value, used, onChange }: { value: string; used: string[]; onChange: (v: string) => void }) {
  const [custom, setCustom] = useState(false);
  const opts = uniq([...ROLES, ...used, value]);
  if (custom) return (
    <div className="flex gap-1.5">
      <Input autoFocus value={value} onChange={(e) => onChange(e.target.value)} placeholder="e.g. Pastry" />
      <button type="button" onClick={() => setCustom(false)} className="h-10 shrink-0 rounded-lg px-2.5 text-[0.8125rem] font-medium text-ink ring-1 ring-inset ring-line">Done</button>
    </div>
  );
  return (
    <Select value={value} onChange={(e) => { if (e.target.value === "__new") { onChange(""); setCustom(true); } else onChange(e.target.value); }}>
      {!value && <option value="">Choose a wage tag…</option>}
      {opts.map((o) => <option key={o} value={o}>{o} wages</option>)}
      <option value="__new">+ Add custom tag…</option>
    </Select>
  );
}

/** Which part of the business a line belongs to (none = shared by the whole business). */
export function AreaPicker({ value, areas, onChange, id }: { value: string | null | undefined; areas: string[]; onChange: (v: string | null) => void; id?: string }) {
  const v = (value ?? "").trim();
  const opts = uniq([...areas, v]);
  if (!areas.length && !v) return <p className="flex h-10 items-center text-[0.8125rem] text-ink-faint">Shared — add areas in Setup</p>;
  return (
    <Select id={id} value={v} onChange={(e) => onChange(e.target.value || null)}>
      <option value="">Shared (whole business)</option>
      {opts.map((o) => <option key={o} value={o}>{o}</option>)}
    </Select>
  );
}

function AddbackTick({ on, onChange, hint }: { on: boolean; onChange: (v: boolean) => void; hint: string }) {
  return (
    <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 text-[0.8125rem] text-ink">
      <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <span>Addback <span className="text-ink-muted">— {hint}</span></span>
    </label>
  );
}

/** The standard crew it takes to run the unit. */
export interface PayrollPerson { id: string; name: string; last12: number; lastPaid: string | null }

export function CrewEditor({ unitId, initial, superPct, people = [], payrollReady = false, areas = [] }: { unitId: string; initial: StaffInput[]; superPct: number; people?: PayrollPerson[]; payrollReady?: boolean; areas?: string[] }) {
  const router = useRouter();
  const [rows, setRows] = useState<StaffInput[]>(initial);
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const set = (i: number, p: Partial<StaffInput>) => { setRows((r) => r.map((x, j) => (j === i ? { ...x, ...p } : x))); setSaved(false); };
  const byId = new Map(people.map((p) => [p.id, p]));
  const realCost = (s: StaffInput) => (byId.get(s.xero_employee_id ?? "")?.last12 ?? 0) * (Number(s.share_pct ?? 100) / 100);
  const cost = (s: StaffInput) => s.source === "xero" ? realCost(s) : yearlyCost({ role: s.role, headcount: Number(s.headcount) || 0, pay_type: s.pay_type, annual: nz(s.annual), hourly: nz(s.hourly), hours_per_shift: nz(s.hours_per_shift), shifts_per_week: nz(s.shifts_per_week), weeks_per_year: nz(s.weeks_per_year), super_pct: nz(s.super_pct) }, superPct);
  const total = rows.reduce((t, s) => t + cost(s), 0);
  const addbackTotal = rows.reduce((t, s) => t + (s.addback ? cost(s) : 0), 0);
  return (
    <div className="space-y-3">
      {rows.map((s, i) => s.source === "xero" ? (
        <div key={i} className="rounded-2xl bg-surface p-3.5 ring-1 ring-line">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1.6fr)_6rem]">
            <div><Label hint="shown to buyers">Wage tag</Label><RolePicker value={s.role} used={rows.map((r) => r.role)} onChange={(v) => set(i, { role: v })} /></div>
            <div><Label hint="never shown to buyers">Person (Xero Payroll)</Label><p className="flex h-10 items-center truncate text-[0.875rem] font-medium text-ink">{byId.get(s.xero_employee_id ?? "")?.name ?? "Not in the pay history"}</p></div>
            <div className="col-span-2 sm:col-span-1"><Label hint="of their pay">Share %</Label><Input inputMode="decimal" value={String(s.share_pct ?? 100)} onChange={(e) => set(i, { share_pct: e.target.value })} /></div>
          </div>
          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-[minmax(0,14rem)_1fr] sm:items-end">
            <div><Label hint="part of the business">Area</Label><AreaPicker value={s.area} areas={areas} onChange={(v) => set(i, { area: v })} /></div>
            <AddbackTick on={!!s.addback} onChange={(v) => set(i, { addback: v })} hint="ticked to start with on the buyer's page (they can change it)" />
          </div>
          <div className="mt-1 flex items-center justify-between gap-2 text-[0.8125rem]">
            <span className="text-ink-muted">Actual pay + super, last 12 months: <b className="tabular-nums text-ink">{aud(realCost(s))}</b>. On Sales &amp; profit it follows the period you choose.</span>
            <button type="button" onClick={() => { setRows((r) => r.filter((_, j) => j !== i)); setSaved(false); }} className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-ink-muted hover:text-rose-600" aria-label="Remove"><Trash2 className="h-4 w-4" /></button>
          </div>
        </div>
      ) : (
        <div key={i} className="rounded-2xl bg-surface p-3.5 ring-1 ring-line">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-[minmax(0,2fr)_5rem_minmax(0,1.3fr)]">
            <div className="col-span-2 sm:col-span-1"><Label hint="shown to buyers">Wage tag</Label><RolePicker value={s.role} used={rows.map((r) => r.role)} onChange={(v) => set(i, { role: v })} /></div>
            <div><Label>How many</Label><Input inputMode="decimal" value={String(s.headcount ?? "")} onChange={(e) => set(i, { headcount: e.target.value })} /></div>
            <div><Label>Paid</Label><Select value={s.pay_type} onChange={(e) => set(i, { pay_type: e.target.value as "annual" | "hourly" })}><option value="hourly">By the hour</option><option value="annual">A year (salary)</option></Select></div>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            {s.pay_type === "annual" ? (
              <div className="col-span-2"><Label hint="each">Salary a year</Label><Input inputMode="decimal" value={String(s.annual ?? "")} onChange={(e) => set(i, { annual: e.target.value })} placeholder="85000" /></div>
            ) : (<>
              <div><Label>$ an hour</Label><Input inputMode="decimal" value={String(s.hourly ?? "")} onChange={(e) => set(i, { hourly: e.target.value })} placeholder="35" /></div>
              <div><Label>Hours a shift</Label><Input inputMode="decimal" value={String(s.hours_per_shift ?? "")} onChange={(e) => set(i, { hours_per_shift: e.target.value })} placeholder="7" /></div>
              <div><Label>Shifts a week</Label><Input inputMode="decimal" value={String(s.shifts_per_week ?? "")} onChange={(e) => set(i, { shifts_per_week: e.target.value })} placeholder="5" /></div>
              <div><Label>Weeks a year</Label><Input inputMode="decimal" value={String(s.weeks_per_year ?? 52)} onChange={(e) => set(i, { weeks_per_year: e.target.value })} /></div>
            </>)}
            <div><Label hint={`blank = ${superPct}%`}>Super %</Label><Input inputMode="decimal" value={String(s.super_pct ?? "")} onChange={(e) => set(i, { super_pct: e.target.value })} /></div>
          </div>
          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-[minmax(0,14rem)_1fr] sm:items-end">
            <div><Label hint="part of the business">Area</Label><AreaPicker value={s.area} areas={areas} onChange={(v) => set(i, { area: v })} /></div>
            <AddbackTick on={!!s.addback} onChange={(v) => set(i, { addback: v })} hint="ticked to start with on the buyer's page (they can change it)" />
          </div>
          <div className="mt-1 flex items-center justify-between gap-2 text-[0.8125rem]">
            <span className="text-ink-muted">With super: <b className="tabular-nums text-ink">{aud(cost(s))}</b> a year · <span className="tabular-nums">{aud(cost(s) / 12)}</span> a month</span>
            <button type="button" onClick={() => { setRows((r) => r.filter((_, j) => j !== i)); setSaved(false); }} className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-ink-muted hover:text-rose-600" aria-label="Remove"><Trash2 className="h-4 w-4" /></button>
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => { setRows((r) => [...r, { role: "", headcount: 1, pay_type: "hourly", weeks_per_year: 52 }]); setSaved(false); }}><Plus className="h-4 w-4" />Add a role</Button>
        {PRESETS.filter((p) => !rows.some((r) => r.role.toLowerCase() === p.role.toLowerCase())).map((p) => (
          <button key={p.role} type="button" onClick={() => { setRows((r) => [...r, { ...p }]); setSaved(false); }} className="h-9 rounded-full px-3 text-[0.8125rem] text-ink-muted ring-1 ring-inset ring-line hover:text-ink">+ {p.role}</button>
        ))}
      </div>
      <div className="space-y-2 rounded-2xl bg-canvas p-3.5 ring-1 ring-line">
        <p className="text-[0.8125rem] font-semibold text-ink">People who actually worked here (Xero Payroll)</p>
        <p className="text-[0.75rem] text-ink-muted">Add the people who work here, then choose their role (Chef, Barista…). Their real pay from Xero Payroll is used, so wages follow the period you look at. Buyers only ever see the role. Staff paid through payroll belong here, not under Expenses.</p>
        <PayrollSync ready={payrollReady} />
        {people.length > 0 && (
          <ul className="divide-y divide-line">
            {people.filter((p) => !rows.some((r) => r.source === "xero" && r.xero_employee_id === p.id)).map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2 text-[0.8125rem]">
                <span className="min-w-0 truncate text-ink">{p.name} <span className="text-ink-faint">{p.lastPaid ? `last paid ${new Date(`${p.lastPaid}T12:00:00Z`).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}` : ""}</span></span>
                <span className="flex shrink-0 items-center gap-2"><span className="tabular-nums text-ink-muted">{aud(p.last12)} / 12 mo</span>
                  <button type="button" onClick={() => { setRows((r) => [...r, { role: "", headcount: 1, pay_type: "hourly", source: "xero", xero_employee_id: p.id, share_pct: 100 }]); setSaved(false); }} className="h-8 rounded-lg px-2.5 font-medium text-brand-700 ring-1 ring-inset ring-line">Add</button></span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-canvas p-3.5 ring-1 ring-line">
        <p className="text-[0.875rem] text-ink">Crew: <b className="tabular-nums">{aud(total)}</b> a year · <span className="tabular-nums">{aud(total / 12)}</span> a month{addbackTotal > 0 && <> · addbacks <b className="tabular-nums">{aud(addbackTotal)}</b></>}</p>
        <div className="flex items-center gap-3">
          {saved && <span className="text-[0.8125rem] font-medium text-emerald-700">Saved.</span>}
          <Button variant="primary" disabled={pending} onClick={() => start(async () => { setErr(null); const r = await saveStaff(unitId, rows); if (!r.ok) { setErr(r.error); return; } setSaved(true); router.refresh(); })}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}Save crew</Button>
        </div>
      </div>
      <FormError message={err} />
    </div>
  );
}

export interface SupplierOption { id: string; name: string; total: number }

type Kind = "cogs" | "wages" | "overhead";
const KIND_LABEL: Record<Kind, string> = { cogs: "Cost of goods", wages: "Wages", overhead: "Overhead" };
/** Cost of goods / Wages / Overhead, or one of the seller's own labels (each counted under one of those). */
function CountsAs({ kind, label, labels, onChange }: { kind: Kind; label: string; labels: { label: string; kind: Kind }[]; onChange: (kind: Kind, label: string | null) => void }) {
  const [custom, setCustom] = useState(false);
  if (custom) return (
    <div className="space-y-1.5">
      <Input autoFocus value={label} onChange={(e) => onChange(kind, e.target.value)} placeholder="e.g. Rent, Chef, Owner's car" />
      <div className="flex gap-1.5">
        <Select aria-label="Counted under" value={kind} onChange={(e) => onChange(e.target.value as Kind, label)}>{(Object.keys(KIND_LABEL) as Kind[]).map((k) => <option key={k} value={k}>under {KIND_LABEL[k]}</option>)}</Select>
        <button type="button" onClick={() => setCustom(false)} className="h-10 shrink-0 rounded-lg px-2.5 text-[0.8125rem] font-medium text-ink ring-1 ring-inset ring-line">Done</button>
      </div>
    </div>
  );
  const value = label ? `L|${kind}|${label}` : kind;
  const opts = labels.some((l) => l.label.toLowerCase() === label.toLowerCase() && l.kind === kind) || !label ? labels : [...labels, { label, kind }];
  return (
    <Select value={value} onChange={(e) => {
      const v = e.target.value;
      if (v === "__new") { onChange(kind, ""); setCustom(true); return; }
      if (v.startsWith("L|")) { const [, k, ...rest] = v.split("|"); onChange(k as Kind, rest.join("|")); return; }
      onChange(v as Kind, null);
    }}>
      {(Object.keys(KIND_LABEL) as Kind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
      {opts.map((l) => <option key={`${l.kind}|${l.label}`} value={`L|${l.kind}|${l.label}`}>{l.label} ({KIND_LABEL[l.kind].toLowerCase()})</option>)}
      <option value="__new">+ Add custom label…</option>
    </Select>
  );
}

/** Expenses: actual Xero suppliers (all of it or a share) and anything typed in. */
export function ExpenseEditor({ unitId, initial, suppliers, months, areas = [] }: { unitId: string; initial: ExpenseInput[]; suppliers: SupplierOption[]; months: number; areas?: string[] }) {
  const router = useRouter();
  const [rows, setRows] = useState<ExpenseInput[]>(initial);
  const [q, setQ] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const byId = useMemo(() => new Map(suppliers.map((s) => [s.id, s])), [suppliers]);
  const set = (i: number, p: Partial<ExpenseInput>) => { setRows((r) => r.map((x, j) => (j === i ? { ...x, ...p } : x))); setSaved(false); };
  const used = new Set(rows.filter((r) => r.source === "xero").map((r) => r.xero_contact_id));
  const found = suppliers.filter((s) => !used.has(s.id) && (!q || s.name.toLowerCase().includes(q.toLowerCase()))).slice(0, 12);
  const yearly = (e: ExpenseInput) => {
    const share = (e.share_pct === undefined || e.share_pct === "" ? 100 : Number(e.share_pct) || 0) / 100;
    if (e.source === "xero") return ((byId.get(e.xero_contact_id ?? "")?.total ?? 0) * share * 12) / Math.max(1, months);
    return (Number(e.annual) || 0) * share;
  };
  const totals = rows.reduce((t, e) => { t[e.kind] += yearly(e); if (e.addback) t.addback += yearly(e); return t; }, { cogs: 0, wages: 0, overhead: 0, addback: 0 });
  const labels = uniq(rows.map((r) => r.label ?? "").filter(Boolean)).map((l) => ({ label: l, kind: rows.find((r) => (r.label ?? "").toLowerCase() === l.toLowerCase())!.kind }));
  return (
    <div className="space-y-3">
      {rows.length === 0 && <p className="text-[0.8125rem] text-ink-muted">No expenses yet. Add the suppliers this business actually uses from Xero, or type in costs like rent.</p>}
      {rows.map((e, i) => (
        <div key={i} className="rounded-2xl bg-surface p-3.5 ring-1 ring-line">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_6rem_minmax(0,1fr)]">
            <div className="col-span-2 sm:col-span-1">
              <Label hint={e.source === "xero" ? "Xero supplier" : "typed in"}>Expense</Label>
              {e.source === "xero" ? <p className="flex h-10 items-center truncate text-[0.875rem] font-medium text-ink">{e.name}</p> : <Input value={e.name} onChange={(ev) => set(i, { name: ev.target.value })} placeholder="e.g. Rent" />}
            </div>
            <div><Label>Counts as</Label><CountsAs kind={e.kind} label={e.label ?? ""} labels={labels} onChange={(kind, label) => set(i, { kind, label })} /></div>
            <div><Label hint="of it">Share %</Label><Input inputMode="decimal" value={String(e.share_pct ?? 100)} onChange={(ev) => set(i, { share_pct: ev.target.value })} /></div>
            {e.source === "manual"
              ? <div className="col-span-2 sm:col-span-1"><Label hint="ex GST">A year</Label><Input inputMode="decimal" value={String(e.annual ?? "")} onChange={(ev) => set(i, { annual: ev.target.value })} placeholder="52000" /></div>
              : <div className="col-span-2 sm:col-span-1"><Label hint={`actual, last ${months} months`}>Spend</Label><p className="flex h-10 items-center text-[0.875rem] tabular-nums text-ink">{aud(byId.get(e.xero_contact_id ?? "")?.total ?? 0)}</p></div>}
          </div>
          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-[minmax(0,14rem)_minmax(0,14rem)_1fr] sm:items-end">
            <div><Label hint="part of the business">Area</Label><AreaPicker value={e.area} areas={areas} onChange={(v) => set(i, { area: v })} /></div>
            {e.kind === "wages" && <div><Label hint="shown to buyers">Wage tag</Label><RolePicker value={e.label ?? ""} used={rows.filter((r) => r.kind === "wages").map((r) => r.label ?? "")} onChange={(v) => set(i, { label: v })} /></div>}
            <AddbackTick on={!!e.addback} onChange={(v) => set(i, { addback: v })} hint="a buyer wouldn't have this cost" />
          </div>
          <div className="mt-1 flex items-center justify-between gap-2 text-[0.8125rem]">
            <span className="text-ink-muted">Counted: <b className="tabular-nums text-ink">{aud(yearly(e))}</b> a year</span>
            <button type="button" onClick={() => { setRows((r) => r.filter((_, j) => j !== i)); setSaved(false); }} className="inline-flex h-9 items-center rounded-lg px-2 text-ink-muted hover:text-rose-600" aria-label="Remove"><Trash2 className="h-4 w-4" /></button>
          </div>
        </div>
      ))}
      <div className="rounded-2xl bg-canvas p-3.5 ring-1 ring-line">
        <p className="mb-2 text-[0.8125rem] font-semibold text-ink">Add a Xero supplier</p>
        {suppliers.length === 0 ? <p className="text-[0.8125rem] text-ink-muted">No supplier spend yet — press “Refresh supplier spend and income from Xero” on the Business Sales page.</p> : (<>
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search suppliers (e.g. milk, bakery, rent)" />
          <ul className="mt-2 divide-y divide-line">
            {found.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2 text-[0.8125rem]">
                <span className="min-w-0 truncate text-ink">{s.name}</span>
                <span className="flex shrink-0 items-center gap-2"><span className="tabular-nums text-ink-muted">{aud(s.total)}</span>
                  <button type="button" onClick={() => { setRows((r) => [...r, { kind: "cogs", source: "xero", xero_contact_id: s.id, name: s.name, share_pct: 100 }]); setSaved(false); }} className="h-8 rounded-lg px-2.5 font-medium text-brand-700 ring-1 ring-inset ring-line">Add</button></span>
              </li>
            ))}
          </ul>
        </>)}
        <button type="button" onClick={() => { setRows((r) => [...r, { kind: "overhead", source: "manual", name: "", share_pct: 100, annual: "" }]); setSaved(false); }} className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[0.8125rem] font-medium text-ink ring-1 ring-inset ring-line"><Plus className="h-4 w-4" />Type in an expense</button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-canvas p-3.5 ring-1 ring-line">
        <p className="text-[0.875rem] text-ink">A year: cost of goods <b className="tabular-nums">{aud(totals.cogs)}</b>{totals.wages > 0 && <> · wages <b className="tabular-nums">{aud(totals.wages)}</b></>} · overheads <b className="tabular-nums">{aud(totals.overhead)}</b>{totals.addback > 0 && <> · addbacks <b className="tabular-nums">{aud(totals.addback)}</b></>}</p>
        <div className="flex items-center gap-3">
          {saved && <span className="text-[0.8125rem] font-medium text-emerald-700">Saved.</span>}
          <Button variant="primary" disabled={pending} onClick={() => start(async () => { setErr(null); const r = await saveExpenses(unitId, rows); if (!r.ok) { setErr(r.error); return; } setSaved(true); router.refresh(); })}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}Save expenses</Button>
        </div>
      </div>
      <FormError message={err} />
    </div>
  );
}

export interface IncomeSource { kind: "account" | "contact" | "keyword"; ref: string; name: string; total: number }

/** Income from Xero (an income account or a customer), each in an area a buyer can leave out. */
export type AccountCustomer = { ref: string; name: string; total: number };
export function IncomeEditor({ unitId, initial, sources, months, areas, accountCustomers = {} }: { unitId: string; initial: IncomeInput[]; sources: IncomeSource[]; months: number; areas: string[];
  /** each income account's customers, so some can be left out (e.g. Square deposits) */
  accountCustomers?: Record<string, AccountCustomer[]> }) {
  const router = useRouter();
  const [rows, setRows] = useState<IncomeInput[]>(initial);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<"account" | "contact">("account");
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const byKey = useMemo(() => new Map(sources.map((x) => [`${x.kind}|${x.ref}`, x])), [sources]);
  const set = (i: number, p: Partial<IncomeInput>) => { setRows((r) => r.map((x, j) => (j === i ? { ...x, ...p } : x))); setSaved(false); };
  const used = new Set(rows.map((r) => `${r.kind}|${r.ref}`));
  const found = sources.filter((x) => x.kind === kind && !used.has(`${x.kind}|${x.ref}`) && (!q || x.name.toLowerCase().includes(q.toLowerCase()))).slice(0, 15);
  const [open, setOpen] = useState<string | null>(null);
  const [refreshing, startRefresh] = useTransition();
  const [refreshMsg, setRefreshMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const counted = (x: IncomeInput) => {
    const all = byKey.get(`${x.kind}|${x.ref}`)?.total ?? 0;
    if (x.kind !== "account" || !x.exclude?.length) return all;
    const out = new Set(x.exclude);
    return all - (accountCustomers[x.ref] ?? []).filter((c) => out.has(c.ref)).reduce((t, c) => t + c.total, 0);
  };
  const yearly = (x: IncomeInput) => (counted(x) * ((x.share_pct === undefined || x.share_pct === "" ? 100 : Number(x.share_pct) || 0) / 100) * 12) / Math.max(1, months);
  const total = rows.reduce((t, x) => t + yearly(x), 0);
  const accountRefs = rows.filter((r) => r.kind === "account").map((r) => r.ref);
  const [kwQ, setKwQ] = useState("");
  const [kwShow, setKwShow] = useState<string | null>(null);
  const [kwOpen, setKwOpen] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-canvas p-3 ring-1 ring-line">
        <p className="min-w-0 flex-1 basis-72 text-[0.8125rem] text-ink-muted">Add income that isn&apos;t in Square — e.g. Ordermentum wholesale or catering. For an account your Square deposits also go into (e.g. 77 Coffee Beans), use “Leave out customers” to take the Square deposits out, or they count twice.</p>
        <Button disabled={refreshing} onClick={() => startRefresh(async () => { setRefreshMsg(null); const r = await syncIncome(); setRefreshMsg(r.ok ? { ok: true, text: r.data.message } : { ok: false, text: r.error }); router.refresh(); })}>
          {refreshing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}{refreshing ? "Bringing in Xero income…" : "Refresh from Xero"}
        </Button>
        {refreshMsg && <p role={refreshMsg.ok ? "status" : "alert"} className={cn("basis-full text-[0.8125rem]", refreshMsg.ok ? "text-emerald-700" : "text-rose-700")}>{refreshMsg.text}</p>}
      </div>
      {rows.map((x, i) => (
        <div key={`${x.kind}|${x.ref}`} className="rounded-2xl bg-surface p-3.5 ring-1 ring-line">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_6rem_minmax(0,1fr)]">
            <div className="col-span-2 sm:col-span-1"><Label hint={x.kind === "account" ? "Xero income account" : x.kind === "keyword" ? "invoices that mention" : "Xero customer"}>Income</Label><p className="flex h-10 items-center truncate text-[0.875rem] font-medium text-ink">{x.kind === "keyword" ? `“${x.name}”` : x.name}</p></div>
            <div><Label hint="part of the business">Area</Label><AreaPicker value={x.area} areas={areas} onChange={(v) => set(i, { area: v })} /></div>
            <div><Label hint="of it">Share %</Label><Input inputMode="decimal" value={String(x.share_pct ?? 100)} onChange={(e) => set(i, { share_pct: e.target.value })} /></div>
            <div className="col-span-2 sm:col-span-1"><Label hint={`ex GST, last ${months} months`}>Income</Label><p className="flex h-10 items-center text-[0.875rem] tabular-nums text-ink">{aud(counted(x))}</p></div>
          </div>
          {x.kind === "account" && !(accountCustomers[x.ref]?.length) && (
            <p className="mt-2.5 rounded-xl bg-canvas p-3 text-[0.8125rem] text-ink-muted ring-1 ring-line"><b className="font-medium text-ink">Leave out customers</b> — press “Refresh from Xero” above to load who paid into this account, then tick the ones to leave out (e.g. the Square deposits).</p>
          )}
          {x.kind === "account" && (accountCustomers[x.ref]?.length ?? 0) > 0 && (
            <div className="mt-2.5 rounded-xl bg-canvas p-3 ring-1 ring-line">
              <button type="button" onClick={() => setOpen(open === x.ref ? null : x.ref)} className="flex min-h-9 w-full items-center justify-between gap-2 text-left text-[0.8125rem] font-medium text-ink">
                <span>Leave out customers{x.exclude?.length ? <span className="font-normal text-ink-muted"> · {x.exclude.length} left out ({aud((accountCustomers[x.ref] ?? []).filter((c) => x.exclude!.includes(c.ref)).reduce((t, c) => t + c.total, 0))})</span> : <span className="font-normal text-ink-muted"> — e.g. the Square deposits, already counted from Square</span>}</span>
                <span className="text-ink-muted">{open === x.ref ? "Hide" : "Choose"}</span>
              </button>
              {open === x.ref && (
                <ul className="mt-2 divide-y divide-line">
                  {(accountCustomers[x.ref] ?? []).map((c) => {
                    const on = !!x.exclude?.includes(c.ref);
                    return (
                      <li key={c.ref}><label className="flex min-h-10 cursor-pointer items-center gap-3 py-1.5 text-[0.8125rem]">
                        <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={on} onChange={() => set(i, { exclude: on ? (x.exclude ?? []).filter((r) => r !== c.ref) : [...(x.exclude ?? []), c.ref] })} />
                        <span className={cn("min-w-0 flex-1 truncate", on ? "text-ink-faint line-through" : "text-ink")}>{c.name}</span>
                        <span className="shrink-0 tabular-nums text-ink-muted">{aud(c.total)}</span>
                      </label></li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
          {x.kind === "keyword" && (
            <div className="mt-2.5 rounded-xl bg-canvas p-3 ring-1 ring-line">
              <button type="button" onClick={() => setKwOpen(kwOpen === x.ref ? null : x.ref)} className="flex min-h-9 w-full items-center justify-between gap-2 text-left text-[0.8125rem] font-medium text-ink">
                <span>The invoices <span className="font-normal text-ink-muted">— every invoice that mentions “{x.name}”, all of its lines, except ones already counted in an income account above</span></span>
                <span className="shrink-0 text-ink-muted">{kwOpen === x.ref ? "Hide" : "Show"}</span>
              </button>
              {kwOpen === x.ref && <KeywordMatches unitId={unitId} keyword={x.ref} accounts={accountRefs} />}
            </div>
          )}
          <div className="mt-2 flex items-center justify-between gap-2 text-[0.8125rem]">
            <span className="text-ink-muted">Counted: <b className="tabular-nums text-ink">{aud(yearly(x))}</b> a year</span>
            <button type="button" onClick={() => { setRows((r) => r.filter((_, j) => j !== i)); setSaved(false); }} className="inline-flex h-9 items-center rounded-lg px-2 text-ink-muted hover:text-rose-600" aria-label="Remove"><Trash2 className="h-4 w-4" /></button>
          </div>
        </div>
      ))}
      <div className="rounded-2xl bg-canvas p-3.5 ring-1 ring-line">
        <p className="mb-2 text-[0.8125rem] font-semibold text-ink">Add income from Xero</p>
        {sources.length === 0 ? <p className="text-[0.8125rem] text-ink-muted">No Xero income yet — press “Refresh supplier spend and income from Xero” on the Business Sales page.</p> : (<>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Select aria-label="Find by" value={kind} onChange={(e) => setKind(e.target.value as "account" | "contact")} className="sm:w-48"><option value="account">Income accounts</option><option value="contact">Customers</option></Select>
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={kind === "account" ? "Search accounts (e.g. catering, wholesale)" : "Search customers (e.g. Ordermentum)"} />
          </div>
          <ul className="mt-2 divide-y divide-line">
            {found.map((x) => (
              <li key={`${x.kind}|${x.ref}`} className="flex items-center justify-between gap-3 py-2 text-[0.8125rem]">
                <span className="min-w-0 truncate text-ink">{x.name}</span>
                <span className="flex shrink-0 items-center gap-2"><span className="tabular-nums text-ink-muted">{aud(x.total)}</span>
                  <button type="button" onClick={() => { setRows((r) => [...r, { kind: x.kind, ref: x.ref, name: x.name, share_pct: 100, area: null }]); setSaved(false); }} className="h-8 rounded-lg px-2.5 font-medium text-brand-700 ring-1 ring-inset ring-line">Add</button></span>
              </li>
            ))}
            {found.length === 0 && <li className="py-2 text-[0.8125rem] text-ink-muted">Nothing matches.</li>}
          </ul>
        </>)}
      </div>
      <div className="rounded-2xl bg-canvas p-3.5 ring-1 ring-line">
        <p className="text-[0.8125rem] font-semibold text-ink">Find invoices by wording</p>
        <p className="mt-0.5 text-[0.75rem] text-ink-muted">E.g. “coffee cart”: every invoice that says it, with all its lines (the whole event bill), whatever accounts they&apos;re coded to. Lines in an income account already added above aren&apos;t counted twice. New invoices are picked up each time Xero is refreshed.</p>
        <form className="mt-2 flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); setKwShow(kwQ.trim() || null); }}>
          <Input aria-label="Words to look for" value={kwQ} onChange={(e) => { setKwQ(e.target.value); setKwShow(null); }} placeholder="e.g. coffee cart" />
          <Button type="submit" disabled={kwQ.trim().length < 3}>Find invoices</Button>
        </form>
        {kwShow && <KeywordMatches unitId={unitId} keyword={kwShow} accounts={accountRefs}
          onAdd={used.has(`keyword|${kwShow.toLowerCase().replace(/\s+/g, " ").trim()}`) ? undefined : (kw) => { setRows((r) => [...r, { kind: "keyword", ref: kw, name: kw, share_pct: 100, area: null }]); setSaved(false); setKwShow(null); setKwQ(""); }} />}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-canvas p-3.5 ring-1 ring-line">
        <p className="text-[0.875rem] text-ink">Xero income: <b className="tabular-nums">{aud(total)}</b> a year</p>
        <div className="flex items-center gap-3">
          {saved && <span className="text-[0.8125rem] font-medium text-emerald-700">Saved.</span>}
          <Button variant="primary" disabled={pending} onClick={() => start(async () => { setErr(null); const r = await saveIncome(unitId, rows); if (!r.ok) { setErr(r.error); return; } setSaved(true); router.refresh(); })}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}Save income</Button>
        </div>
      </div>
      <FormError message={err} />
    </div>
  );
}

/** Name, what's for sale, its Square locations, categories to leave out, period and super. */
export function UnitSetup({ unit, locations, categories }: {
  unit: { id: string; name: string; kind: "business" | "division"; square_location_ids: string[]; exclude_categories: string[]; super_pct: number; months: number; notes: string | null; areas: string[]; square_areas: Record<string, string> };
  locations: { id: string; name: string }[]; categories: { category: string; sales: number }[];
}) {
  const router = useRouter();
  const [f, setF] = useState(unit);
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  const set = (p: Partial<typeof f>) => { setF((o) => ({ ...o, ...p })); setSaved(false); };
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const [newArea, setNewArea] = useState("");
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div><Label htmlFor="us-name">Name</Label><Input id="us-name" value={f.name} onChange={(e) => set({ name: e.target.value })} /></div>
        <div><Label htmlFor="us-kind">What&apos;s for sale</Label><Select id="us-kind" value={f.kind} onChange={(e) => set({ kind: e.target.value as "business" | "division" })}><option value="business">The whole business</option><option value="division">A division / part of it</option></Select></div>
        <div><Label htmlFor="us-months" hint="up to today">Default period</Label><Select id="us-months" value={String(f.months)} onChange={(e) => set({ months: Number(e.target.value) })}>{[3, 6, 12, 24, 36].map((m) => <option key={m} value={m}>Last {m} months</option>)}</Select></div>
        <div><Label htmlFor="us-super" hint="on wages">Super %</Label><Input id="us-super" inputMode="decimal" value={String(f.super_pct)} onChange={(e) => set({ super_pct: Number(e.target.value.replace(/[^\d.]/g, "")) || 0 })} /></div>
      </div>
      <div>
        <p className="mb-1.5 text-[0.8125rem] font-medium text-ink">Square locations that are part of this sale</p>
        {locations.length === 0 ? <p className="text-[0.8125rem] text-ink-muted">Bring in Square sales first (Business Sales page), then choose the locations here.</p> : (
          <div className="flex flex-wrap gap-2">
            {locations.map((l) => {
              const on = f.square_location_ids.includes(l.id);
              return <button key={l.id} type="button" onClick={() => set({ square_location_ids: toggle(f.square_location_ids, l.id) })} className={cn("min-h-9 rounded-full px-3 text-[0.8125rem] ring-1 ring-inset", on ? "bg-brand-50 font-medium text-brand-800 ring-brand-200" : "text-ink-muted ring-line")}>{on ? "✓ " : ""}{l.name}</button>;
            })}
          </div>
        )}
      </div>
      <div className="space-y-2">
        <p className="text-[0.8125rem] font-medium text-ink">Areas of the business</p>
        <p className="text-[0.75rem] text-ink-muted">e.g. Café, Coffee Roastery, Catering. Put income, suppliers and crew in an area, and a buyer can untick it to see the business without it. Anything not in an area is shared.</p>
        <div className="flex flex-wrap gap-2">
          {f.areas.map((a) => (
            <span key={a} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-surface pl-3 pr-1.5 text-[0.8125rem] text-ink ring-1 ring-inset ring-line">{a}
              <button type="button" aria-label={`Remove ${a}`} onClick={() => set({ areas: f.areas.filter((x) => x !== a), square_areas: Object.fromEntries(Object.entries(f.square_areas).filter(([, v]) => v !== a)) })} className="grid h-7 w-7 place-items-center rounded-full text-ink-muted hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button></span>
          ))}
          <span className="flex gap-1.5">
            <Input aria-label="New area" value={newArea} onChange={(e) => setNewArea(e.target.value)} placeholder="Add an area" className="h-9 w-40" onKeyDown={(e) => { if (e.key === "Enter" && newArea.trim()) { e.preventDefault(); set({ areas: uniq([...f.areas, newArea.trim()]) }); setNewArea(""); } }} />
            <Button disabled={!newArea.trim()} onClick={() => { set({ areas: uniq([...f.areas, newArea.trim()]) }); setNewArea(""); }}><Plus className="h-4 w-4" />Add</Button>
          </span>
        </div>
        {f.areas.length > 0 && f.square_location_ids.length > 0 && (
          <div className="space-y-1.5 rounded-xl bg-canvas p-3 ring-1 ring-line">
            <p className="text-[0.8125rem] font-medium text-ink">Square locations</p>
            {f.square_location_ids.map((id) => (
              <div key={id} className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[minmax(0,1fr)_14rem]">
                <span className="text-[0.8125rem] text-ink">{locations.find((l) => l.id === id)?.name ?? id}</span>
                <AreaPicker value={f.square_areas[id]} areas={f.areas} onChange={(v) => set({ square_areas: v ? { ...f.square_areas, [id]: v } : Object.fromEntries(Object.entries(f.square_areas).filter(([k]) => k !== id)) })} />
              </div>
            ))}
          </div>
        )}
      </div>
      <div><Label htmlFor="us-notes" hint="for you, not buyers">Notes</Label><Textarea id="us-notes" rows={3} value={f.notes ?? ""} onChange={(e) => set({ notes: e.target.value })} placeholder="e.g. the coffee cart and its van go with this sale" /></div>
      {categories.length > 0 && (
        <div>
          <p className="mb-1 text-[0.8125rem] font-medium text-ink">Leave out these Square categories</p>
          <p className="mb-1.5 text-[0.75rem] text-ink-muted">For a division, untick what isn&apos;t part of the sale — e.g. leave out coffee beans to show the kitchen alone. Their sales come off the totals.</p>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => {
              const out = f.exclude_categories.some((x) => x.toLowerCase() === c.category.toLowerCase());
              return <button key={c.category} type="button" onClick={() => set({ exclude_categories: out ? f.exclude_categories.filter((x) => x.toLowerCase() !== c.category.toLowerCase()) : [...f.exclude_categories, c.category] })} className={cn("min-h-9 rounded-full px-3 text-[0.8125rem] ring-1 ring-inset", out ? "bg-rose-50 text-rose-700 line-through ring-rose-200" : "text-ink ring-line")}>{c.category}</button>;
            })}
          </div>
        </div>
      )}
      <FormError message={err} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="primary" disabled={pending} onClick={() => start(async () => { setErr(null); const r = await updateUnit(unit.id, f); if (!r.ok) { setErr(r.error); return; } setSaved(true); router.refresh(); })}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}Save</Button>
          {saved && <span className="text-[0.8125rem] font-medium text-emerald-700">Saved.</span>}
        </div>
        {confirm
          ? <span className="flex items-center gap-2 text-[0.8125rem]"><span className="text-ink-muted">Delete {unit.name} and its crew and expenses?</span><Button variant="danger" disabled={pending} onClick={() => start(async () => { const r = await deleteUnit(unit.id); if (r.ok) router.push("/business-sale"); else setErr(r.error); })}>Delete</Button><Button onClick={() => setConfirm(false)}>Keep</Button></span>
          : <button type="button" onClick={() => setConfirm(true)} className="text-[0.8125rem] text-ink-muted hover:text-rose-600">Delete…</button>}
      </div>
    </div>
  );
}

/** Bring in what Xero Payroll paid each person (carries on automatically until every pay run is in). */
export function PayrollSync({ ready }: { ready: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  if (!ready) return <p className="text-[0.75rem] text-ink-muted">Run the database update 0113_sale_payroll_requests.sql in Supabase to bring in pay history from Xero Payroll.</p>;
  return (
    <div className="space-y-1.5">
      <Button disabled={busy} onClick={async () => {
        setBusy(true); setErr(null);
        for (let i = 0; i < 60; i++) { const r = await syncPayroll(); if (!r.ok) { setErr(r.error); break; } setMsg(r.data.message); if (!r.data.partial) break; }
        setBusy(false); router.refresh();
      }}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}Bring in pay history from Xero Payroll</Button>
      {msg && <p className="text-[0.75rem] text-ink-muted">{msg}</p>}
      <FormError message={err} />
    </div>
  );
}

/** The Xero invoices that mention a keyword, line by line: counted here, or already counted in an income account above. */
function KeywordMatches({ unitId, keyword, accounts, onAdd }: { unitId: string; keyword: string; accounts: string[]; onAdd?: (kw: string) => void }) {
  type Res = { keyword: string; total: number; invoices: number; inAccounts: number; lines: KeywordMatch[] };
  const [res, setRes] = useState<Res | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const accKey = accounts.join(",");
  useEffect(() => {
    let live = true;
    setRes(null); setErr(null);
    previewKeyword(unitId, keyword, accKey ? accKey.split(",") : []).then((r) => { if (!live) return; if (r.ok) setRes(r.data); else setErr(r.error); });
    return () => { live = false; };
  }, [unitId, keyword, accKey]);
  if (err) return <p role="alert" className="mt-2 text-[0.8125rem] text-rose-700">{err}</p>;
  if (!res) return <p className="mt-2 flex items-center gap-2 text-[0.8125rem] text-ink-muted"><Loader2 className="h-4 w-4 animate-spin" />Looking through the Xero invoices…</p>;
  const docs: { doc: string; lines: KeywordMatch[] }[] = [];
  for (const l of res.lines) { const last = docs[docs.length - 1]; if (last && last.doc === l.doc) last.lines.push(l); else docs.push({ doc: l.doc, lines: [l] }); }
  const shown = more ? docs : docs.slice(0, 20);
  const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "2-digit", timeZone: "UTC" });
  return (
    <div className="mt-2.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[0.8125rem] text-ink">{docs.length === 0 ? `No Xero invoices mention “${res.keyword}” in the last 13 months.` : <><b className="tabular-nums">{res.invoices}</b> invoice{res.invoices === 1 ? "" : "s"} mention it. Counted here: <b className="tabular-nums">{aud(res.total)}</b> ex GST{res.inAccounts ? <> · <span className="tabular-nums">{aud(res.inAccounts)}</span> already counted in the income accounts above</> : null}. Whole invoices: <b className="tabular-nums">{aud(res.total + res.inAccounts)}</b>.</>}</p>
        {onAdd && docs.length > 0 && <Button variant="primary" onClick={() => onAdd(res.keyword)}><Plus className="h-4 w-4" />Count these</Button>}
      </div>
      {shown.map((d) => {
        const h = d.lines[0];
        return (
          <div key={d.doc || h.day} className="rounded-xl bg-surface ring-1 ring-line">
            <div className="flex items-baseline justify-between gap-3 px-3 pt-2 text-[0.8125rem]">
              <span className="min-w-0 truncate font-medium text-ink">{h.customer || "No customer"}{h.number ? <span className="font-normal text-ink-muted"> · {h.number}</span> : null}<span className="font-normal text-ink-muted"> · {fmt(h.day)}</span></span>
              <span className="shrink-0 tabular-nums font-medium text-ink">{aud(d.lines.reduce((t, x) => t + x.amount, 0))}</span>
            </div>
            <ul className="px-3 pb-2">
              {d.lines.map((x, i) => (
                <li key={i} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 py-0.5 text-[0.75rem]">
                  <span className="min-w-0 truncate text-ink-muted">{x.description || x.reference || "—"} <span className="text-ink-faint">· {x.account}</span>{x.inAccount ? <span className="text-ink-faint"> · counted above</span> : null}</span>
                  <span className={cn("text-right tabular-nums", x.counted ? "text-ink" : "text-ink-faint")}>{aud(x.amount)}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {docs.length > 20 && <button type="button" onClick={() => setMore(!more)} className="text-[0.8125rem] font-medium text-brand-700">{more ? "Show fewer" : `Show all ${docs.length} invoices`}</button>}
    </div>
  );
}
