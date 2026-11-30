"use client";

import { useMemo, useState, useTransition } from "react";
import { ChevronDown, ExternalLink, Mail, Plus, Search, ShieldCheck, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError, Input, Label, Select, Textarea } from "@/components/ui/form";
import { cn } from "@/lib/cn";
import {
  CALC_DEFAULTS, CLASSIFICATIONS, KINDS_CAFE, KINDS_ROASTER, RATIONALE, STATUSES, TABS,
  calculate, contactEligibility, inTab, readCalc, summarise,
  type CalcInputs, type Prospect, type ProspectContact, type ProspectTab,
} from "@/lib/sales/prospects";
import { DEFAULT_SENDER, DRAFTS, fillDraft } from "@/lib/sales/campaign-drafts";
import { deleteContact, deleteProspect, saveCampaign, saveContact, saveProspect, saveResearchSettings, type ProspectInput } from "@/app/(app)/business-sale/prospect-actions";

const money = (n: number) => n.toLocaleString("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 });
const kg = (n: number) => `${n.toLocaleString("en-AU", { maximumFractionDigits: n < 100 ? 1 : 0 })} kg`;
const pill = "inline-flex items-center rounded-full px-2 py-0.5 text-[0.7188rem] font-medium ring-1 ring-inset";
const STATES = ["NSW", "ACT", "VIC", "QLD", "SA", "WA", "TAS", "NT"];

export interface CampaignRow { key: "A" | "B"; subject: string; body: string; sender_name: string | null; sender_details: string | null; status: string }

export function ProspectsWorkspace({ prospects, settings, campaigns, origin, listingId }: {
  prospects: Prospect[]; settings: { states: string[]; calculator: CalcInputs }; campaigns: CampaignRow[]; origin: string; listingId: string | null;
}) {
  const [view, setView] = useState<"prospects" | "calculator" | "campaigns" | "settings">("prospects");
  const s = useMemo(() => summarise(prospects), [prospects]);
  const views = [["prospects", "Prospects"], ["calculator", "Coffee calculator"], ["campaigns", "EOI campaigns"], ["settings", "Research settings"]] as const;
  return (
    <div className="space-y-5">
      <Dashboard s={s} states={settings.states} />
      <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="tablist">
        {views.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={view === k} onClick={() => setView(k)}
            className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-[0.8125rem] font-medium ring-1 ring-inset", view === k ? "bg-ink text-surface ring-ink" : "text-ink-muted ring-line hover:text-ink")}>{l}</button>
        ))}
      </div>
      {view === "prospects" && <ProspectList prospects={prospects} calc={settings.calculator} />}
      {view === "calculator" && <Calculator initial={settings.calculator} states={settings.states} />}
      {view === "campaigns" && <Campaigns prospects={prospects} campaigns={campaigns} origin={origin} listingId={listingId} />}
      {view === "settings" && <ResearchSettings states={settings.states} calc={settings.calculator} />}
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: number | string; sub?: string }) {
  return (
    <div className="rounded-xl bg-surface p-3.5 ring-1 ring-line">
      <p className="text-[0.75rem] text-ink-muted">{label}</p>
      <p className="mt-0.5 text-[1.375rem] font-semibold tabular-nums text-ink">{value}</p>
      {sub && <p className="text-[0.7188rem] text-ink-faint">{sub}</p>}
    </div>
  );
}

function Dashboard({ s, states }: { s: ReturnType<typeof summarise>; states: string[] }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
        <Stat label="Businesses" value={s.total} sub={s.both ? `${s.both} in both passes` : undefined} />
        <Stat label="Coffee roasters" value={s.roasters} />
        <Stat label="Café & hospitality" value={s.cafes} />
        <Stat label="High priority" value={s.priority} />
        <Stat label="Verified contacts" value={s.verified} sub={`of ${s.contacts}`} />
        <Stat label="Campaign-eligible" value={s.eligible} />
        <Stat label="Needs research" value={s.needsResearch} />
      </div>
      <div className="grid gap-2.5 lg:grid-cols-3">
        <div className="rounded-xl bg-surface p-3.5 ring-1 ring-line">
          <p className="text-[0.75rem] font-medium text-ink-muted">Coverage by head office</p>
          <p className="mt-0.5 text-[0.7188rem] text-ink-faint">Researching: {states.join(", ")}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">{s.byState.length ? s.byState.map(([k, n]) => <span key={k} className={cn(pill, "text-ink ring-line")}>{k} · {n}</span>) : <span className="text-[0.8125rem] text-ink-faint">Nothing yet</span>}</div>
        </div>
        <div className="rounded-xl bg-surface p-3.5 ring-1 ring-line">
          <p className="text-[0.75rem] font-medium text-ink-muted">Classifications</p>
          <div className="mt-2 flex flex-wrap gap-1.5">{s.byClassification.length ? s.byClassification.map(([k, n]) => <span key={k} className={cn(pill, "text-ink ring-line")}>{k} · {n}</span>) : <span className="text-[0.8125rem] text-ink-faint">Nothing yet</span>}</div>
        </div>
        <div className="rounded-xl bg-surface p-3.5 ring-1 ring-line">
          <p className="text-[0.75rem] font-medium text-ink-muted">Acquisition suitability</p>
          <div className="mt-2 space-y-1">{s.bySuitability.map(([k, n]) => (
            <div key={k} className="flex items-center gap-2 text-[0.8125rem]">
              <span className="w-16 shrink-0 text-ink-muted">{"★".repeat(k)}</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-[color:var(--line,#e5e5e5)]"><span className="block h-full rounded-full bg-brand-500" style={{ width: `${s.total ? (n / s.total) * 100 : 0}%` }} /></span>
              <span className="w-8 text-right tabular-nums text-ink">{n}</span>
            </div>
          ))}</div>
        </div>
      </div>
    </div>
  );
}

const blankProspect = (): Prospect => ({
  id: "", name: "", legal_name: null, abn: null, parent_company: null, website: null, email: null, phone: null, head_office: null, state: "NSW", region: null,
  in_roaster_pass: true, in_cafe_pass: false, kind: null, classifications: [], rationale: [], roaster: {}, cafe: {}, estimate: {}, suitability: null,
  high_priority: false, confidence: "medium", needs_research: false, status: "researched", sources: [], notes: null, researched_at: null, contacts: [],
});

function ProspectList({ prospects, calc }: { prospects: Prospect[]; calc: CalcInputs }) {
  const [tab, setTab] = useState<ProspectTab>("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t.key, prospects.filter((p) => inTab(p, t.key)).length])), [prospects]);
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return prospects.filter((p) => inTab(p, tab) && (!needle || [p.name, p.parent_company, p.head_office, p.region, p.kind, p.website].some((x) => x?.toLowerCase().includes(needle))))
      .sort((a, b) => (Number(b.high_priority) - Number(a.high_priority)) || ((b.suitability ?? 0) - (a.suitability ?? 0)) || a.name.localeCompare(b.name));
  }, [prospects, tab, q]);
  return (
    <div className="space-y-3">
      <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} className={cn("shrink-0 rounded-lg px-2.5 py-1.5 text-[0.7812rem] font-medium ring-1 ring-inset", tab === t.key ? "bg-brand-500 text-on-brand ring-brand-500" : "bg-surface text-ink-muted ring-line hover:text-ink")}>
            {t.label} <span className="tabular-nums opacity-75">{counts[t.key]}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, parent company, location…" className="h-10 pl-9" aria-label="Search prospects" />
        </div>
        <Button variant="primary" className="h-10" onClick={() => { setAdding(true); setOpen(null); }}><Plus className="h-4 w-4" />Add a business</Button>
      </div>
      {adding && <div className="rounded-xl bg-surface p-4 ring-1 ring-brand-300"><ProspectEditor p={blankProspect()} calc={calc} onDone={() => setAdding(false)} /></div>}
      {list.length === 0 && <p className="rounded-xl bg-surface p-6 text-center text-[0.875rem] text-ink-muted ring-1 ring-line">{prospects.length ? "Nothing in this view." : "No prospects yet."}</p>}
      <ul className="space-y-2">
        {list.map((p) => {
          const eligible = p.contacts.filter((c) => contactEligibility(p, c).ok).length;
          const isOpen = open === p.id;
          return (
            <li key={p.id} className={cn("rounded-xl bg-surface ring-1", isOpen ? "ring-brand-300" : "ring-line")}>
              <button type="button" onClick={() => setOpen(isOpen ? null : p.id)} aria-expanded={isOpen} className="flex w-full items-start gap-3 p-3.5 text-left">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-[0.9375rem] font-semibold text-ink">{p.name}</span>
                    {p.high_priority && <span className={cn(pill, "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30")}>High priority</span>}
                    {p.in_roaster_pass && <span className={cn(pill, "text-ink-muted ring-line")}>Roaster</span>}
                    {p.in_cafe_pass && <span className={cn(pill, "text-ink-muted ring-line")}>Café / hospitality</span>}
                    {(p.needs_research || p.confidence === "low") && <span className={cn(pill, "text-ink-faint ring-line")}>Needs research</span>}
                  </div>
                  <p className="mt-0.5 truncate text-[0.8125rem] text-ink-muted">{[p.kind, p.parent_company && `Parent: ${p.parent_company}`, p.head_office ?? p.state].filter(Boolean).join(" · ") || "—"}</p>
                </div>
                <div className="hidden shrink-0 text-right sm:block">
                  {p.suitability != null && <p className="text-[0.8125rem] text-amber-600 dark:text-amber-400" aria-label={`Suitability ${p.suitability} of 5`}>{"★".repeat(p.suitability)}<span className="text-ink-faint">{"★".repeat(5 - p.suitability)}</span></p>}
                  <p className="text-[0.7188rem] text-ink-faint">{p.contacts.length} contact{p.contacts.length === 1 ? "" : "s"}{eligible ? ` · ${eligible} eligible` : ""}</p>
                </div>
                <ChevronDown className={cn("mt-1 h-4 w-4 shrink-0 text-ink-faint transition-transform", isOpen && "rotate-180")} />
              </button>
              {isOpen && <div className="border-t border-line p-3.5"><ProspectEditor p={p} calc={calc} onDone={() => setOpen(null)} /></div>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Checks({ all, value, onChange }: { all: readonly string[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {all.map((c) => {
        const on = value.includes(c);
        return <button key={c} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== c) : [...value, c])}
          className={cn("rounded-full px-2.5 py-1 text-[0.75rem] ring-1 ring-inset", on ? "bg-brand-500 text-on-brand ring-brand-500" : "bg-surface text-ink-muted ring-line hover:text-ink")}>{c}</button>;
      })}
    </div>
  );
}

const F = ({ label, hint, children, wide }: { label: string; hint?: string; children: React.ReactNode; wide?: boolean }) => (
  <div className={wide ? "sm:col-span-2" : undefined}><Label hint={hint}>{label}</Label>{children}</div>
);

const ROASTER_FIELDS: [string, string][] = [["facilities", "Roasting facility locations"], ["retail_locations", "Retail locations"], ["wholesale", "Wholesale operations"], ["equipment", "Roasting equipment"], ["capacity", "Production capacity"], ["contract_roasting", "Contract roasting"], ["private_label", "Private label"], ["markets", "Geographic markets"]];
const CAFE_FIELDS: [string, string][] = [["brands", "Brand names"], ["locations_au", "Australian locations"], ["locations_nsw", "NSW locations"], ["locations_act", "ACT locations"], ["model", "Franchise or company-owned"], ["coffee_supplier", "Existing coffee supplier"], ["coffee_brand", "Existing coffee brand"], ["roasting", "In-house or outsourced roasting"], ["private_label", "Private-label coffee"], ["purchasing", "Centralised purchasing"], ["procurement_contact", "Public procurement contact"], ["bd_contact", "Public business development contact"], ["expansion", "Expansion plans"]];

function ProspectEditor({ p, calc, onDone }: { p: Prospect; calc: CalcInputs; onDone: () => void }) {
  const [f, setF] = useState(() => ({ ...p, sourcesText: p.sources.map((x) => x.url).join("\n") }));
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const setSub = (side: "roaster" | "cafe", k: string, v: string) => setF((x) => ({ ...x, [side]: { ...(x[side] as Record<string, unknown>), [k]: v } }));
  const est = readCalc(f.estimate, calc);
  const r = calculate(est);
  const save = () => start(async () => {
    setErr(null);
    const input: ProspectInput = { ...f, id: p.id || null, sources: f.sourcesText, suitability: f.suitability };
    const res = await saveProspect(input);
    if (!res.ok) setErr(res.error); else onDone();
  });
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <F label="Business name"><Input value={f.name} onChange={(e) => set("name", e.target.value)} /></F>
        <F label="Website"><Input value={f.website ?? ""} onChange={(e) => set("website", e.target.value)} placeholder="https://" inputMode="url" /></F>
        <F label="Parent company / franchisor"><Input value={f.parent_company ?? ""} onChange={(e) => set("parent_company", e.target.value)} /></F>
        <F label="Legal name / ABN" hint="if known"><div className="flex gap-2"><Input value={f.legal_name ?? ""} onChange={(e) => set("legal_name", e.target.value)} placeholder="Legal name" /><Input className="w-36" value={f.abn ?? ""} onChange={(e) => set("abn", e.target.value)} placeholder="ABN" /></div></F>
        <F label="Public business email"><Input value={f.email ?? ""} onChange={(e) => set("email", e.target.value)} inputMode="email" /></F>
        <F label="Phone"><Input value={f.phone ?? ""} onChange={(e) => set("phone", e.target.value)} inputMode="tel" /></F>
        <F label="Head office"><Input value={f.head_office ?? ""} onChange={(e) => set("head_office", e.target.value)} placeholder="Suburb, state" /></F>
        <F label="State / region"><div className="flex gap-2"><Select className="w-24" value={f.state ?? ""} onChange={(e) => set("state", e.target.value)}><option value="">—</option>{STATES.map((x) => <option key={x}>{x}</option>)}</Select><Input value={f.region ?? ""} onChange={(e) => set("region", e.target.value)} placeholder="e.g. Sydney, Hunter, Riverina" /></div></F>
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-[0.8125rem] text-ink">
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.in_roaster_pass} onChange={(e) => set("in_roaster_pass", e.target.checked)} />Pass 1 · existing coffee roaster</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.in_cafe_pass} onChange={(e) => set("in_cafe_pass", e.target.checked)} />Pass 2 · café chain / hospitality group</label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <F label="Type of business"><Select value={f.kind ?? ""} onChange={(e) => set("kind", e.target.value)}><option value="">—</option><optgroup label="Roasters">{KINDS_ROASTER.map((k) => <option key={k}>{k}</option>)}</optgroup><optgroup label="Café & hospitality">{KINDS_CAFE.map((k) => <option key={k}>{k}</option>)}</optgroup></Select></F>
        <F label="Status"><Select value={f.status} onChange={(e) => set("status", e.target.value as Prospect["status"])}>{STATUSES.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}</Select></F>
      </div>
      <F label="Buyer classifications"><Checks all={CLASSIFICATIONS} value={f.classifications} onChange={(v) => set("classifications", v)} /></F>
      <F label="Why they might buy"><Checks all={RATIONALE} value={f.rationale} onChange={(v) => set("rationale", v)} /></F>
      {f.in_roaster_pass && (
        <fieldset className="grid gap-3 rounded-lg p-3 ring-1 ring-inset ring-line sm:grid-cols-2"><legend className="px-1 text-[0.8125rem] font-semibold text-ink">Roaster details (published information only)</legend>
          {ROASTER_FIELDS.map(([k, l]) => <F key={k} label={l}><Input value={String((f.roaster as Record<string, unknown>)[k] ?? "")} onChange={(e) => setSub("roaster", k, e.target.value)} placeholder="Unknown" /></F>)}
        </fieldset>
      )}
      {f.in_cafe_pass && (
        <fieldset className="grid gap-3 rounded-lg p-3 ring-1 ring-inset ring-line sm:grid-cols-2"><legend className="px-1 text-[0.8125rem] font-semibold text-ink">Café group details (published information only)</legend>
          {CAFE_FIELDS.map(([k, l]) => <F key={k} label={l}><Input value={String((f.cafe as Record<string, unknown>)[k] ?? "")} onChange={(e) => setSub("cafe", k, e.target.value)} placeholder="Unknown" /></F>)}
        </fieldset>
      )}
      {f.in_cafe_pass && (
        <fieldset className="rounded-lg p-3 ring-1 ring-inset ring-amber-200 dark:ring-amber-500/30"><legend className="px-1 text-[0.8125rem] font-semibold text-ink">Estimated coffee use — an estimate, not a fact</legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {([["locations", "Locations"], ["coffeesPerDay", "Coffees / site / day"], ["gramsPerCoffee", "Grams per coffee"], ["wholesalePerKg", "Paying $ / kg"]] as const).map(([k, l]) => (
              <F key={k} label={l}><Input type="number" inputMode="decimal" value={String((f.estimate as Record<string, unknown>)[k] ?? "")} placeholder={String(calc[k] ?? "")} onChange={(e) => set("estimate", { ...(f.estimate as Record<string, unknown>), [k]: e.target.value })} /></F>
            ))}
          </div>
          <p className="mt-2 text-[0.8125rem] text-ink-muted">≈ <b className="text-ink">{kg(r.weeklyKg)}</b> a week · <b className="text-ink">{kg(r.annualKg)}</b> a year · about <b className="text-ink">{money(r.annualSpend)}</b> a year on coffee. Blank fields use the calculator&apos;s assumptions.</p>
        </fieldset>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <F label="Suitability" hint="1–5"><Select value={f.suitability ?? ""} onChange={(e) => set("suitability", e.target.value ? Number(e.target.value) : null)}><option value="">Not scored</option>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)} {n}</option>)}</Select></F>
        <F label="Research confidence"><Select value={f.confidence} onChange={(e) => set("confidence", e.target.value as Prospect["confidence"])}><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></Select></F>
        <div className="flex flex-col justify-end gap-1.5 text-[0.8125rem] text-ink">
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.high_priority} onChange={(e) => set("high_priority", e.target.checked)} /><Star className="h-3.5 w-3.5 text-amber-500" />High priority</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.needs_research} onChange={(e) => set("needs_research", e.target.checked)} />Needs more research</label>
        </div>
      </div>
      <F label="Sources" hint="one web address per line"><Textarea value={f.sourcesText} onChange={(e) => set("sourcesText", e.target.value)} placeholder="https://…" /></F>
      {p.sources.length > 0 && <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[0.75rem]">{p.sources.map((x) => <li key={x.url}><a href={x.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-brand-700 hover:underline dark:text-brand-300"><ExternalLink className="h-3 w-3" />{x.url.replace(/^https?:\/\/(www\.)?/, "").slice(0, 60)}</a></li>)}</ul>}
      <F label="Notes"><Textarea value={f.notes ?? ""} onChange={(e) => set("notes", e.target.value)} /></F>
      <FormError message={err} />
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary" onClick={save} disabled={pending}>{pending ? "Saving…" : p.id ? "Save" : "Add business"}</Button>
        <Button variant="ghost" onClick={onDone}>Cancel</Button>
        {p.id && <Button variant="danger" className="ml-auto" disabled={pending} onClick={() => { if (confirm(`Remove ${p.name} and its contacts from the database?`)) start(async () => { const r2 = await deleteProspect(p.id); if (!r2.ok) setErr(r2.error); }); }}><Trash2 className="h-4 w-4" />Remove</Button>}
      </div>
      {p.id && <Contacts prospect={p} />}
    </div>
  );
}

function Contacts({ prospect }: { prospect: Prospect }) {
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <div className="space-y-2 border-t border-line pt-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[0.875rem] font-semibold text-ink">Contacts</p>
        <Button size="sm" onClick={() => setEditing("new")}><Plus className="h-3.5 w-3.5" />Add contact</Button>
      </div>
      <p className="text-[0.75rem] text-ink-muted">Only addresses the business publishes for enquiries (with the page they&apos;re on), or ones people give you. Never harvested lists.</p>
      {editing === "new" && <ContactEditor prospectId={prospect.id} onDone={() => setEditing(null)} />}
      {prospect.contacts.length === 0 && editing !== "new" && <p className="text-[0.8125rem] text-ink-faint">No contacts yet.</p>}
      <ul className="space-y-1.5">
        {prospect.contacts.map((c) => {
          const el = contactEligibility(prospect, c);
          return editing === c.id ? <li key={c.id}><ContactEditor prospectId={prospect.id} c={c} onDone={() => setEditing(null)} /></li> : (
            <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg p-2.5 ring-1 ring-inset ring-line">
              <Mail className="h-4 w-4 shrink-0 text-ink-faint" />
              <span className="min-w-0 flex-1 text-[0.8125rem] text-ink"><b className="font-medium">{c.email ?? "No email"}</b>{c.name || c.role ? <span className="text-ink-muted"> · {[c.name, c.role].filter(Boolean).join(", ")}</span> : null}</span>
              {c.verified && <span className={cn(pill, "bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30")}><ShieldCheck className="mr-1 h-3 w-3" />Verified</span>}
              <span className={cn(pill, el.ok ? "text-emerald-700 ring-emerald-200 dark:text-emerald-300 dark:ring-emerald-500/30" : "text-ink-faint ring-line")}>{el.ok ? "Campaign-eligible" : el.reason}</span>
              <button type="button" onClick={() => setEditing(c.id)} className="text-[0.75rem] font-medium text-brand-700 hover:underline dark:text-brand-300">Edit</button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ContactEditor({ prospectId, c, onDone }: { prospectId: string; c?: ProspectContact; onDone: () => void }) {
  const [f, setF] = useState({ name: c?.name ?? "", role: c?.role ?? "", email: c?.email ?? "", phone: c?.phone ?? "", source_url: c?.source_url ?? "", verified: c?.verified ?? false, basis: c?.basis ?? "published", notes: c?.notes ?? "" });
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-3 rounded-lg p-3 ring-1 ring-inset ring-brand-300">
      <div className="grid gap-3 sm:grid-cols-2">
        <F label="Email"><Input value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} inputMode="email" /></F>
        <F label="Published on" hint="the page showing it"><Input value={f.source_url} onChange={(e) => setF({ ...f, source_url: e.target.value })} placeholder="https://…/contact" inputMode="url" /></F>
        <F label="Name"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></F>
        <F label="Role"><Input value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} placeholder="e.g. general enquiries, procurement" /></F>
        <F label="Phone"><Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} inputMode="tel" /></F>
        <F label="How we have it"><Select value={f.basis} onChange={(e) => setF({ ...f, basis: e.target.value as ProspectContact["basis"] })}><option value="published">Published by the business for enquiries</option><option value="consented">They gave it to us / asked to hear more</option><option value="other">Other (not eligible for campaigns)</option></Select></F>
      </div>
      <label className="flex items-center gap-2 text-[0.8125rem] text-ink"><input type="checkbox" checked={f.verified} onChange={(e) => setF({ ...f, verified: e.target.checked })} />I&apos;ve checked it&apos;s on the business&apos;s own published page</label>
      <FormError message={err} />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="primary" disabled={pending} onClick={() => start(async () => { setErr(null); const r = await saveContact({ ...f, id: c?.id ?? null, prospect_id: prospectId }); if (!r.ok) setErr(r.error); else onDone(); })}>{pending ? "Saving…" : "Save contact"}</Button>
        <Button size="sm" variant="ghost" onClick={onDone}>Cancel</Button>
        {c && <Button size="sm" variant="danger" className="ml-auto" disabled={pending} onClick={() => start(async () => { const r = await deleteContact(c.id); if (!r.ok) setErr(r.error); else onDone(); })}><Trash2 className="h-3.5 w-3.5" />Remove</Button>}
      </div>
    </div>
  );
}

const CALC_FIELDS: { k: keyof CalcInputs; label: string; hint?: string; nullable?: boolean }[] = [
  { k: "locations", label: "Café locations" }, { k: "coffeesPerDay", label: "Coffees per location per day" }, { k: "gramsPerCoffee", label: "Grams of coffee per drink" },
  { k: "tradingDays", label: "Trading days a year" }, { k: "wastagePct", label: "Wastage", hint: "%" }, { k: "wholesalePerKg", label: "Wholesale price now", hint: "$ / kg ex GST" },
  { k: "inHousePerKg", label: "In-house roasting cost", hint: "$ / kg — green, labour, gas, bags", nullable: true }, { k: "roastKgPerHour", label: "Roaster output", hint: "kg roasted / hour", nullable: true }, { k: "roastHoursPerWeek", label: "Roasting hours available", hint: "a week" },
];

function Calculator({ initial, states }: { initial: CalcInputs; states: string[] }) {
  const [c, setC] = useState<Record<string, string>>(() => Object.fromEntries(CALC_FIELDS.map((f) => [f.k, initial[f.k] == null ? "" : String(initial[f.k])])));
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const inputs = readCalc(c);
  const r = calculate(inputs);
  const rows: [string, string][] = [
    ["Daily coffee use", kg(r.dailyKg)], ["Weekly coffee use", kg(r.weeklyKg)], ["Annual coffee use", kg(r.annualKg)], ["Annual coffee spend", money(r.annualSpend)],
    ["In-house production cost", r.inHouseCost == null ? "Add the in-house cost" : money(r.inHouseCost)],
    ["Potential annual saving", r.annualSaving == null ? "Add the in-house cost" : money(r.annualSaving)],
    ["Roasting hours needed", r.roastHoursPerWeek == null ? "Add the roaster output" : `${r.roastHoursPerWeek.toFixed(1)} a week (${Math.round(r.roastHoursPerYear!).toLocaleString("en-AU")} a year)`],
    ["Roaster capacity used", r.utilisationPct == null ? "Add the roaster output" : `${r.utilisationPct.toFixed(0)}%`],
  ];
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
      <div className="space-y-3 rounded-xl bg-surface p-4 ring-1 ring-line">
        <p className="text-[0.9375rem] font-semibold text-ink">Assumptions</p>
        <p className="text-[0.8125rem] text-ink-muted">Every number here is an assumption you can change. They&apos;re also the defaults for each café group&apos;s estimate.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {CALC_FIELDS.map((f) => <F key={f.k} label={f.label} hint={f.hint}><Input type="number" inputMode="decimal" value={c[f.k]} placeholder={f.nullable ? "Not set" : String(CALC_DEFAULTS[f.k])} onChange={(e) => setC({ ...c, [f.k]: e.target.value })} /></F>)}
        </div>
        {msg && <p className="text-[0.8125rem] text-ink-muted">{msg}</p>}
        <Button variant="primary" disabled={pending} onClick={() => start(async () => { const res = await saveResearchSettings({ states, calculator: c }); setMsg(res.ok ? "Saved as the default assumptions." : res.error); })}>{pending ? "Saving…" : "Save as defaults"}</Button>
      </div>
      <div className="rounded-xl bg-surface p-4 ring-1 ring-amber-200 dark:ring-amber-500/30">
        <p className="text-[0.9375rem] font-semibold text-ink">Estimate</p>
        <p className="text-[0.8125rem] text-amber-800 dark:text-amber-300">An estimate from the assumptions — not verified business information, and not a promised saving.</p>
        <dl className="mt-3 divide-y divide-line">{rows.map(([k, v]) => <div key={k} className="flex items-baseline justify-between gap-3 py-2"><dt className="text-[0.8125rem] text-ink-muted">{k}</dt><dd className="text-right text-[0.9375rem] font-semibold tabular-nums text-ink">{v}</dd></div>)}</dl>
      </div>
    </div>
  );
}

function Campaigns({ prospects, campaigns, origin, listingId }: { prospects: Prospect[]; campaigns: CampaignRow[]; origin: string; listingId: string | null }) {
  return (
    <div className="space-y-4">
      <p className="rounded-xl bg-surface p-3.5 text-[0.8125rem] text-ink-muted ring-1 ring-line">Drafts only — nothing is sent from here. Each email names Bean Culture as the sender, says how to reach you and has a working unsubscribe link, as the Spam Act requires. Only contacts the business publishes for enquiries (or who asked to hear from you) are eligible.</p>
      {(["A", "B"] as const).map((key) => <CampaignEditor key={key} k={key} row={campaigns.find((c) => c.key === key)} prospects={prospects} origin={origin} listingId={listingId} />)}
    </div>
  );
}

function CampaignEditor({ k, row, prospects, origin, listingId }: { k: "A" | "B"; row?: CampaignRow; prospects: Prospect[]; origin: string; listingId: string | null }) {
  const [subject, setSubject] = useState(row?.subject ?? DRAFTS[k].subject);
  const [body, setBody] = useState(row?.body ?? DRAFTS[k].body);
  const [sender, setSender] = useState(row?.sender_details ?? DEFAULT_SENDER.details);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const audience = prospects.filter((p) => (k === "A" ? p.in_roaster_pass : p.in_cafe_pass));
  const recipients = audience.flatMap((p) => p.contacts.filter((c) => contactEligibility(p, c).ok).map((c) => ({ p, c })));
  const sample = recipients[0];
  const preview = fillDraft(body, { contact: sample?.c.name, business: sample?.p.name ?? "your business", unsubscribe: `${origin}/unsubscribe/sale/${"x".repeat(36)}` });
  return (
    <div className="space-y-3 rounded-xl bg-surface p-4 ring-1 ring-line">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[0.9375rem] font-semibold text-ink">{k === "A" ? "Campaign A – Existing coffee roasters" : "Campaign B – Café chains & hospitality groups"}</p>
        <p className="text-[0.8125rem] text-ink-muted">{recipients.length} eligible recipient{recipients.length === 1 ? "" : "s"} at {new Set(recipients.map((x) => x.p.id)).size} of {audience.length} businesses · {row ? "Draft saved" : "Not saved yet"}</p>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="space-y-3">
          <F label="Subject"><Input value={subject} onChange={(e) => setSubject(e.target.value)} /></F>
          <F label="Message" hint="{contact} {business} {unsubscribe}"><Textarea value={body} onChange={(e) => setBody(e.target.value)} className="min-h-[340px] font-[inherit]" /></F>
          <F label="Sender identification" hint="shown on every email"><Textarea value={sender} onChange={(e) => setSender(e.target.value)} className="min-h-[60px]" /></F>
          {msg && <p className="text-[0.8125rem] text-ink-muted">{msg}</p>}
          <Button variant="primary" disabled={pending} onClick={() => start(async () => { const r = await saveCampaign({ key: k, subject, body, sender_name: DEFAULT_SENDER.name, sender_details: sender, listing_id: listingId }); setMsg(r.ok ? "Draft saved." : r.error); })}>{pending ? "Saving…" : "Save draft"}</Button>
        </div>
        <div className="space-y-2">
          <p className="text-[0.8125rem] font-medium text-ink">Preview{sample ? ` — to ${sample.c.email}` : ""}</p>
          <div className="whitespace-pre-wrap rounded-lg bg-canvas p-3.5 text-[0.8125rem] leading-relaxed text-ink ring-1 ring-inset ring-line"><b>{subject}</b>{"\n\n"}{preview}{"\n\n"}<span className="text-ink-muted">{sender}</span></div>
          {recipients.length > 0 && (
            <details className="rounded-lg ring-1 ring-inset ring-line"><summary className="cursor-pointer px-3 py-2 text-[0.8125rem] font-medium text-ink">Recipient list ({recipients.length})</summary>
              <ul className="max-h-64 divide-y divide-line overflow-y-auto text-[0.8125rem]">{recipients.map(({ p, c }) => <li key={c.id} className="flex flex-wrap justify-between gap-2 px-3 py-1.5"><span className="text-ink">{p.name}</span><span className="text-ink-muted">{c.email}</span></li>)}</ul>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}

function ResearchSettings({ states, calc }: { states: string[]; calc: CalcInputs }) {
  const [on, setOn] = useState<string[]>(states);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-3 rounded-xl bg-surface p-4 ring-1 ring-line">
      <p className="text-[0.9375rem] font-semibold text-ink">Where to research</p>
      <p className="text-[0.8125rem] text-ink-muted">NSW and the ACT come first. Add more states here when you want the research to expand.</p>
      <Checks all={STATES} value={on} onChange={setOn} />
      {msg && <p className="text-[0.8125rem] text-ink-muted">{msg}</p>}
      <Button variant="primary" disabled={pending} onClick={() => start(async () => { const r = await saveResearchSettings({ states: on, calculator: calc as unknown as Record<string, unknown> }); setMsg(r.ok ? "Saved." : r.error); })}>{pending ? "Saving…" : "Save"}</Button>
    </div>
  );
}
