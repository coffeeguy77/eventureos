"use client";

import { Fragment, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { checkGroup, discardDraft, publishDraft, savePrice, startDraft, syncFromPriceList } from "@/app/(app)/printing/prices/actions";

export interface PriceRow { id: string; key: string; label: string; grp: string | null; variant: string | null; unit: string; supplier_cost_cents: number | null; labour_rate_cents: number | null; margin_pct: number | null; retail_cents: number | null; minimum_cents: number | null; reviewed: boolean; meta: Record<string, unknown> | null }
type Version = { id: string; number: number; status: string; source: string; note: string | null; published_at: string | null; created_at: string };

const d = (c: number | null | undefined) => (c == null ? "—" : `$${(c / 100).toFixed(2)}`);
const dv = (c: number | null | undefined) => (c == null ? "" : (c / 100).toFixed(2));
const TONE: Record<string, "green" | "amber" | "neutral"> = { published: "green", draft: "amber", proposed: "amber", retired: "neutral" };

function useAct() {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = (fn: () => Promise<{ ok: boolean; error?: string; data?: unknown }>, ok?: string | ((d: unknown) => string), after?: () => void) => start(async () => {
    setMsg(null); const r = await fn();
    if (!r.ok) { setMsg({ ok: false, text: r.error ?? "Couldn't save." }); return; }
    if (ok) setMsg({ ok: true, text: typeof ok === "string" ? ok : ok(r.data) });
    after?.(); router.refresh();
  });
  return { busy, msg, run };
}

function Edit({ v, r, onDone }: { v: Version; r: PriceRow; onDone: () => void }) {
  const { busy, msg, run } = useAct();
  const [f, setF] = useState({ supplier_cost: dv(r.supplier_cost_cents), labour_rate: dv(r.labour_rate_cents), margin_pct: r.margin_pct == null ? "" : String(r.margin_pct), retail: dv(r.retail_cents), minimum: dv(r.minimum_cents) });
  return (
    <div className="space-y-3 bg-canvas px-4 py-3">
      <div className="grid gap-3 sm:grid-cols-5">
        <label className="text-[0.75rem] text-ink-muted">Supplier cost ($)<Input inputMode="decimal" value={f.supplier_cost} onChange={(e) => setF({ ...f, supplier_cost: e.target.value })} /></label>
        <label className="text-[0.75rem] text-ink-muted">Labour rate ($/h)<Input inputMode="decimal" value={f.labour_rate} onChange={(e) => setF({ ...f, labour_rate: e.target.value })} /></label>
        <label className="text-[0.75rem] text-ink-muted">Margin (%)<Input inputMode="decimal" value={f.margin_pct} onChange={(e) => setF({ ...f, margin_pct: e.target.value })} /></label>
        <label className="text-[0.75rem] text-ink-muted">Retail ex GST ($ per {r.unit})<Input inputMode="decimal" value={f.retail} onChange={(e) => setF({ ...f, retail: e.target.value })} /></label>
        <label className="text-[0.75rem] text-ink-muted">Minimum charge ($)<Input inputMode="decimal" value={f.minimum} onChange={(e) => setF({ ...f, minimum: e.target.value })} /></label>
      </div>
      <p className="text-[0.75rem] text-ink-muted">Supplier cost, labour and margin are never shown to customers. Changing the retail price un-checks it until you check it again.</p>
      {msg && <p role={msg.ok ? "status" : "alert"} className={`text-[0.8125rem] ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>{msg.text}</p>}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="primary" disabled={busy} onClick={() => run(() => savePrice(v.id, r.id, { ...f, reviewed: true }), undefined, onDone)}><Check className="h-4 w-4" />Save &amp; mark checked</Button>
        <Button size="sm" disabled={busy} onClick={() => run(() => savePrice(v.id, r.id, f), undefined, onDone)}>Save</Button>
        <Button size="sm" disabled={busy} onClick={() => run(() => savePrice(v.id, r.id, { ...f, fromMargin: true }), "Retail worked out from cost + margin.")}>Retail = cost + margin</Button>
        <Button size="sm" variant="ghost" onClick={onDone}>Cancel</Button>
      </div>
    </div>
  );
}

/** One price book: groups of prices with checked/unchecked state; editing only in a draft. */
export function PricesAdmin({ versions, current, rows, filter }: { versions: Version[]; current: Version | null; rows: PriceRow[]; filter: { g: string; q: string; show: string } }) {
  const router = useRouter();
  const { busy, msg, run } = useAct();
  const [open, setOpen] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const editable = current && (current.status === "draft" || current.status === "proposed");
  const groups = useMemo(() => [...new Set(rows.map((r) => r.grp ?? "Other"))], [rows]);
  const q = filter.q.toLowerCase();
  const shown = rows.filter((r) => (!filter.g || (r.grp ?? "Other") === filter.g) && (!q || `${r.label} ${r.key}`.toLowerCase().includes(q))
    && (filter.show !== "unchecked" || !r.reviewed) && (filter.show !== "unpriced" || r.retail_cents == null));
  const checked = rows.filter((r) => r.reviewed).length, unpriced = rows.filter((r) => r.retail_cents == null).length;
  const go = (patch: Record<string, string>) => { const u = new URLSearchParams({ ...(current ? { v: current.id } : {}), ...filter, ...patch }); for (const [k, x] of [...u]) if (!x) u.delete(k); router.push(`/printing/prices?${u}`); };
  let last = "";
  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Select aria-label="Price book" value={current?.id ?? ""} onChange={(e) => go({ v: e.target.value })} className="w-auto">
            {versions.map((v) => <option key={v.id} value={v.id}>Price book {v.number} — {v.status}</option>)}
          </Select>
          {current && <Badge tone={TONE[current.status] ?? "neutral"}>{current.status}</Badge>}
          <span className="text-[0.8125rem] text-ink-muted">{rows.length} prices · {checked} checked · {unpriced} without a price</span>
          <div className="ml-auto flex flex-wrap gap-2">
            {!editable && <Button size="sm" variant="primary" disabled={busy} onClick={() => run(startDraft, "Draft started — change prices, then publish.", () => router.push("/printing/prices"))}>Start a draft to change prices</Button>}
            {editable && <Button size="sm" disabled={busy} onClick={() => run(() => syncFromPriceList(current!.id), (x) => `${(x as { n: number }).n} changes brought in from the sign price list.`)}>Bring in sign price list changes</Button>}
            {editable && <Button size="sm" variant="ghost" disabled={busy} onClick={() => run(() => discardDraft(current!.id), "Draft discarded.", () => router.push("/printing/prices"))}>Discard draft</Button>}
          </div>
        </div>
        {editable && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
            <Input value={note} placeholder="What changed (e.g. 2027 prices)" onChange={(e) => setNote(e.target.value)} className="max-w-sm" />
            <Button size="sm" variant="primary" disabled={busy} onClick={() => run(() => publishDraft(current!.id, note), "Published — new quotes use these prices. Quotes already given keep theirs.")}>Publish this price book</Button>
          </div>
        )}
        {msg && <p role={msg.ok ? "status" : "alert"} className={`mt-2 text-[0.8125rem] ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>{msg.text}</p>}
      </Card>
      <div className="flex flex-wrap gap-2">
        <Select aria-label="Group" value={filter.g} onChange={(e) => go({ g: e.target.value })} className="w-auto max-w-xs"><option value="">All groups</option>{groups.map((g) => <option key={g} value={g}>{g}</option>)}</Select>
        <Select aria-label="Show" value={filter.show} onChange={(e) => go({ show: e.target.value })} className="w-auto"><option value="">All prices</option><option value="unchecked">Not checked</option><option value="unpriced">No price yet</option></Select>
        <form onSubmit={(e) => { e.preventDefault(); go({ q: String(new FormData(e.currentTarget).get("q") ?? "") }); }}><Input name="q" defaultValue={filter.q} placeholder="Search prices" className="w-56" /></form>
      </div>
      <Card className="overflow-hidden">
        {!shown.length ? <p className="px-4 py-6 text-[0.875rem] text-ink-muted">Nothing matches.</p> : (
          <ul className="divide-y divide-line">
            {shown.map((r) => {
              const g = r.grp ?? "Other", head = g !== last; last = g;
              const flag = typeof r.meta?.flag === "string" ? (r.meta.flag as string) : null;
              return (
                <Fragment key={r.id}>
                  {head && (
                    <li className="flex flex-wrap items-center gap-2 bg-canvas px-4 py-2 text-[0.75rem] font-semibold text-ink-muted">
                      <span className="flex-1">{g}</span>
                      {editable && <><Button size="sm" variant="ghost" disabled={busy} onClick={() => run(() => checkGroup(current!.id, g, true), (x) => `${(x as { n: number }).n} marked checked.`)}>Mark group checked</Button>
                        <Button size="sm" variant="ghost" disabled={busy} onClick={() => run(() => checkGroup(current!.id, g, false), "Group un-checked.")}>Un-check</Button></>}
                    </li>
                  )}
                  <li>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5">
                      <div className="min-w-0 flex-1 basis-56">
                        <p className="text-[0.875rem] text-ink">{r.variant || r.label}<span className="ml-2 text-[0.6875rem] text-ink-faint">{r.key}</span></p>
                        {flag && <p className="mt-0.5 flex items-start gap-1 text-[0.75rem] text-amber-800"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{flag}</p>}
                      </div>
                      <p className="w-28 text-right text-[0.75rem] tabular-nums text-ink-muted">{r.supplier_cost_cents != null ? `cost ${d(r.supplier_cost_cents)}` : ""}{r.margin_pct != null ? ` · ${r.margin_pct}%` : ""}</p>
                      <p className="w-36 text-right text-[0.875rem] tabular-nums text-ink">{r.key === "roll:width" ? `${String(r.meta?.width_m ?? "")} m` : d(r.retail_cents)} <span className="text-[0.75rem] text-ink-muted">/ {r.unit}</span>{r.minimum_cents ? <span className="block text-[0.6875rem] text-ink-muted">min {d(r.minimum_cents)}</span> : null}</p>
                      {r.reviewed ? <Badge tone="green">Checked</Badge> : <Badge tone="amber">Not checked</Badge>}
                      {editable && <Button size="sm" variant="ghost" aria-label={`Edit ${r.key}`} onClick={() => setOpen(open === r.id ? null : r.id)}><Pencil className="h-4 w-4" /></Button>}
                    </div>
                    {editable && open === r.id && <Edit v={current!} r={r} onDone={() => setOpen(null)} />}
                  </li>
                </Fragment>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
