"use client";

import { useState } from "react";
import { BellRing, ChevronDown, FileSignature, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ContractEditor } from "@/components/wholesale/contract-editor";
import { contractState, type ContractRow } from "@/lib/wholesale/contracts";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/cn";

/** A customer's supply agreements — newest first, the current one open. */
export function ContractPanel({ orgId, customerId, contracts, today, canEdit, defaults, rowLabels }: {
  orgId: string; customerId: string; contracts: ContractRow[]; today: string; canEdit: boolean; rowLabels: string[];
  defaults: { contact_name: string | null; contact_email: string | null };
}) {
  const [open, setOpen] = useState<string | null>(contracts[0]?.id ?? null);
  const [adding, setAdding] = useState(contracts.length === 0 && canEdit);
  return (
    <div className="space-y-4">
      {contracts.map((c) => {
        const s = contractState(c, today);
        const isOpen = open === c.id;
        return (
          <section key={c.id} className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
            <button type="button" onClick={() => setOpen(isOpen ? null : c.id)} aria-expanded={isOpen}
              className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 text-left hover:bg-zinc-50/70">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600"><FileSignature className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2 text-[0.9375rem] font-semibold text-ink">{c.title}<Badge tone={s.tone}>{s.label}</Badge>{c.status === "sent" && c.customer_signature && !c.supplier_signature && <Badge tone="amber">Customer signed — your turn</Badge>}{!c.signed && c.status === "active" && <Badge tone="amber">Not signed</Badge>}{!c.visible_to_customer && <Badge tone="slate">Hidden from customer</Badge>}</span>
                <span className="mt-0.5 block text-[0.8125rem] text-ink-muted">
                  {s.end ? `Term ends ${fmtDate(s.end, "long")}` : "No end date"}{s.notice ? ` · notice by ${fmtDate(s.notice, "long")}` : ""}{c.contact_name ? ` · ${c.contact_name}` : ""}
                </span>
              </span>
              {c.reminder_opt_in && <span className="inline-flex items-center gap-1 text-[0.75rem] text-emerald-700"><BellRing className="h-3.5 w-3.5" />Customer reminder on</span>}
              <ChevronDown className={cn("h-4 w-4 shrink-0 text-ink-muted transition", isOpen && "rotate-180")} />
            </button>
            {isOpen && <div className="border-t border-line px-5 py-5"><ContractEditor orgId={orgId} customerId={customerId} contract={c} defaults={defaults} canEdit={canEdit} rowLabels={rowLabels} /></div>}
          </section>
        );
      })}
      {adding
        ? <section className="rounded-2xl bg-surface p-5 ring-1 ring-line">
            <h3 className="mb-4 text-[0.9375rem] font-semibold text-ink">New supply agreement</h3>
            <ContractEditor orgId={orgId} customerId={customerId} contract={null} defaults={defaults} canEdit={canEdit} rowLabels={rowLabels} onDone={() => setAdding(false)} />
            {contracts.length > 0 && <Button variant="ghost" className="mt-2" onClick={() => setAdding(false)}>Cancel</Button>}
          </section>
        : canEdit && <Button onClick={() => setAdding(true)}><Plus className="h-4 w-4" />Add an agreement</Button>}
      {contracts.length === 0 && !canEdit && <p className="text-[0.8125rem] text-ink-muted">No agreement on file.</p>}
    </div>
  );
}
