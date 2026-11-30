"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { SettingsCard } from "@/components/wholesale/settings-form";
import { saveHireRates } from "@/app/(app)/wholesale/venue-actions";
import type { HireRate } from "@/lib/wholesale/hire";

/** The equipment hire price list — weekly, before GST. Picking an item when starting a hire fills in its rate. */
export function HireRates({ initial, canEdit }: { initial: HireRate[]; canEdit: boolean }) {
  const [rows, setRows] = useState(initial.map((r) => ({ name: r.name, weekly: String(r.weekly) })));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const ro = !canEdit;
  return (
    <SettingsCard icon={Wrench} title="Equipment hire prices">
      <p className="-mt-2 mb-4 text-[0.8125rem] text-ink-muted">Per week, before GST (GST is added on the hire invoice). Hire repeats every week until the equipment is returned.</p>
      <div className="space-y-2">
        {rows.map((r, i) => (
          <div key={i} className="grid grid-cols-[minmax(0,1fr)_7.5rem_2.25rem] gap-2">
            <Input aria-label="Equipment" value={r.name} disabled={ro} onChange={(e) => setRows((x) => x.map((y, j) => (j === i ? { ...y, name: e.target.value } : y)))} />
            <div className="flex h-10 overflow-hidden rounded-lg ring-1 ring-inset ring-line-strong focus-within:ring-2 focus-within:ring-brand-400"><span className="grid place-items-center bg-zinc-50 px-2 text-[0.8125rem] text-ink-muted">$</span>
              <input aria-label={`${r.name} per week`} inputMode="decimal" value={r.weekly} disabled={ro} onChange={(e) => setRows((x) => x.map((y, j) => (j === i ? { ...y, weekly: e.target.value } : y)))} className="min-w-0 flex-1 bg-surface px-2 text-[0.9375rem] tabular-nums text-ink outline-none" /></div>
            {!ro && <button type="button" aria-label={`Remove ${r.name}`} onClick={() => setRows((x) => x.filter((_, j) => j !== i))} className="grid h-10 place-items-center rounded-lg text-ink-muted hover:bg-zinc-100 hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>}
          </div>
        ))}
      </div>
      {canEdit && <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button size="sm" variant="ghost" onClick={() => setRows((x) => [...x, { name: "", weekly: "" }])}><Plus className="h-4 w-4" />Add equipment</Button>
        <Button size="sm" variant="primary" className="ml-auto" disabled={pending} onClick={() => start(async () => { const r = await saveHireRates(rows.map((x) => ({ name: x.name, weekly: Number(x.weekly) }))).catch(() => ({ ok: false as const, error: "Couldn't reach the server." })); setMsg(r.ok ? { ok: true, text: "Saved." } : { ok: false, text: r.error }); })}>Save prices</Button>
        {msg && <span role="status" className={msg.ok ? "text-[0.8125rem] text-emerald-700" : "text-[0.8125rem] text-rose-700"}>{msg.text}</span>}
      </div>}
    </SettingsCard>
  );
}
