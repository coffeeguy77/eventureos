"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Landmark, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/form";
import { cn } from "@/lib/cn";
import { WORK_TYPES, type BankAccount, type WorkType } from "@/lib/accounts/core";

type Row = Omit<BankAccount, "bsb"> & { bsb: string; all: boolean };
const toRow = (a: BankAccount): Row => ({ ...a, bsb: a.bsb ? `${a.bsb.slice(0, 3)}-${a.bsb.slice(3)}` : "", all: a.types.length === 0 });
const blank = (all: boolean): Row => ({ id: "", label: "", name: "", bsb: "", account: "", on: true, types: [], all });

/**
 * The business's bank accounts. One takes all invoices; any others take only the kinds of work ticked for them
 * (signage into one account, coffee into another). The account that applies is printed on the invoice PDF, the pay
 * page and the invoice email, with the invoice number as the payment reference.
 */
export function BankAccountsForm({ initial, canEdit = true, business }: { initial: BankAccount[]; canEdit?: boolean; business?: string }) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(() => (initial.length ? initial.map(toRow) : [blank(true)]));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = (n: number, patch: Partial<Row>) => setRows((r) => r.map((x, k) => (k === n ? { ...x, ...patch } : x)));
  const takenBy = (type: WorkType, n: number) => rows.findIndex((r, k) => k !== n && r.on && !r.all && r.types.includes(type));
  const save = () => start(async () => {
    setMsg(null);
    const { saveBankAccounts } = await import("@/app/(app)/accounts/actions");
    const list = rows.filter((r) => r.name.trim() || r.bsb.trim() || r.account.trim() || r.label.trim()).map((r) => ({ id: r.id, label: r.label, name: r.name, bsb: r.bsb, account: r.account, on: r.on, types: r.all ? [] : r.types }));
    const r = await saveBankAccounts(list).catch(() => ({ ok: false as const, error: "Couldn't reach the server — try again." }));
    if (!r.ok) { setMsg({ ok: false, text: r.error }); return; }
    const on = list.filter((a) => a.on).length;
    setMsg({ ok: true, text: on ? `Saved — ${on === 1 ? "your bank details now show" : `${on} accounts now show`} on invoices and invoice emails.` : "Saved. No bank details are shown on invoices." });
    router.refresh();
  });
  const mains = rows.filter((r) => r.on && r.all).length;
  return (
    <Card>
      <CardHeader title="Bank accounts" subtitle={`Where customers pay ${business ?? "you"} by direct deposit. Shown on every unpaid invoice — the PDF, the pay page and the invoice email — with the invoice number as the payment reference.`} />
      <div className="space-y-4 border-t border-line px-5 py-4 text-[0.8125rem]">
        {rows.map((r, n) => (
          <div key={n} className="rounded-xl bg-canvas p-4 ring-1 ring-line">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-2 font-semibold text-ink"><Landmark className="h-4 w-4 text-ink-muted" />{r.label.trim() || r.name.trim() || `Bank account ${n + 1}`}</p>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-ink"><input type="checkbox" className="h-4 w-4" checked={r.on} disabled={!canEdit} onChange={(e) => set(n, { on: e.target.checked })} />Show on invoices</label>
                {canEdit && rows.length > 1 && <button type="button" aria-label="Remove this bank account" onClick={() => setRows((x) => x.filter((_, k) => k !== n))} className="grid h-9 w-9 place-items-center rounded-lg text-ink-muted hover:bg-surface hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>}
              </div>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div><Label htmlFor={`ba-label-${n}`} hint="only you see this">Your name for it</Label><Input id={`ba-label-${n}`} value={r.label} maxLength={60} disabled={!canEdit} autoComplete="off" placeholder="e.g. Trading account" onChange={(e) => set(n, { label: e.target.value })} /></div>
              <div><Label htmlFor={`ba-name-${n}`} hint="as the bank has it">Account name</Label><Input id={`ba-name-${n}`} value={r.name} maxLength={60} disabled={!canEdit} autoComplete="off" onChange={(e) => set(n, { name: e.target.value })} /></div>
              <div><Label htmlFor={`ba-bsb-${n}`}>BSB</Label><Input id={`ba-bsb-${n}`} inputMode="numeric" value={r.bsb} maxLength={7} placeholder="000-000" disabled={!canEdit} autoComplete="off" onChange={(e) => set(n, { bsb: e.target.value })} /></div>
              <div><Label htmlFor={`ba-acc-${n}`}>Account number</Label><Input id={`ba-acc-${n}`} inputMode="numeric" value={r.account} maxLength={14} disabled={!canEdit} autoComplete="off" onChange={(e) => set(n, { account: e.target.value })} /></div>
            </div>
            <fieldset className="mt-4">
              <legend className="font-medium text-ink">Use it for</legend>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
                <label className="flex items-center gap-2"><input type="radio" name={`ba-use-${n}`} className="h-4 w-4" checked={r.all} disabled={!canEdit} onChange={() => set(n, { all: true })} />All invoices{rows.length > 1 ? " (except the kinds another account takes)" : ""}</label>
                <label className="flex items-center gap-2"><input type="radio" name={`ba-use-${n}`} className="h-4 w-4" checked={!r.all} disabled={!canEdit} onChange={() => set(n, { all: false })} />Only some kinds of work</label>
              </div>
              {!r.all && (
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {WORK_TYPES.map((w) => {
                    const other = takenBy(w.key, n);
                    return (
                      <label key={w.key} className={cn("flex items-start gap-2 rounded-lg bg-surface px-3 py-2 ring-1 ring-line", other >= 0 && "opacity-60")}>
                        <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0" checked={r.types.includes(w.key)} disabled={!canEdit || other >= 0}
                          onChange={(e) => set(n, { types: e.target.checked ? [...r.types, w.key] : r.types.filter((t) => t !== w.key) })} />
                        <span className="min-w-0 text-ink">{w.label}{other >= 0 && <span className="block text-[0.75rem] text-ink-muted">Goes to {rows[other].label.trim() || rows[other].name.trim() || `account ${other + 1}`}</span>}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </fieldset>
          </div>
        ))}
        {mains > 1 && <p className="text-amber-700 dark:text-amber-300">Only one account can take “all invoices”. Set the others to “only some kinds of work”.</p>}
        {rows.length > 1 && mains === 0 && <p className="text-amber-700 dark:text-amber-300">No account takes “all invoices”, so invoices for kinds of work nobody takes will show no bank details.</p>}
        <p className="text-[0.75rem] text-ink-muted">You can also pick the account for a single invoice on that invoice's page.</p>
        {canEdit && (
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" disabled={pending || mains > 1} onClick={save}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Save bank accounts</Button>
            {rows.length < 12 && <Button onClick={() => setRows((r) => [...r, blank(r.length === 0)])}><Plus className="h-4 w-4" />Add another account</Button>}
            {msg && <p role="status" className={msg.ok ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300"}>{msg.text}</p>}
          </div>
        )}
      </div>
    </Card>
  );
}
