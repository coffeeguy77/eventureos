"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { inputClass } from "@/components/ui/form";
import { cn } from "@/lib/cn";

/** Which bank account this one invoice shows (when the business has more than one). "Usual" follows Settings → Bank accounts. */
export function PayInto({ invoiceId, chosen, usual, accounts, canEdit }: { invoiceId: string; chosen: string | null; usual: string | null; accounts: { id: string; label: string }[]; canEdit: boolean }) {
  const router = useRouter();
  const [val, setVal] = useState(chosen && accounts.some((a) => a.id === chosen) ? chosen : "");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const save = (v: string) => start(async () => {
    setErr(null); setVal(v);
    const { setInvoiceBank } = await import("@/app/(app)/accounts/actions");
    const r = await setInvoiceBank(invoiceId, v || null).catch(() => ({ ok: false as const, error: "Couldn't reach the server." }));
    if (!r.ok) setErr(r.error); else router.refresh();
  });
  return (
    <div className="px-5 pb-5">
      <select aria-label="Bank account for this invoice" value={val} disabled={!canEdit || pending} onChange={(e) => save(e.target.value)} className={cn(inputClass, "h-10 w-full sm:h-9")}>
        <option value="">Usual account{usual ? ` (${usual})` : ""}</option>
        {accounts.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
      </select>
      <p className="mt-1.5 text-[0.75rem] text-ink-muted">The bank details on this invoice's PDF, pay page and emails.</p>
      {err && <p className="mt-1 text-[0.75rem] text-rose-700">{err}</p>}
    </div>
  );
}
