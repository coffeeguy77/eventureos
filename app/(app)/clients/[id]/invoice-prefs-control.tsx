"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form";
import { setCustomerInvoicePrefs } from "./actions";

/**
 * For clients whose accounts-payable team has rules (government, schools, large companies): a plain black-and-white
 * invoice their scanner can read, the mailbox invoices must go to, and the person each invoice is marked for.
 */
export function InvoicePrefsControl({ customerId, prefs, canEdit }: { customerId: string; prefs: { plain: boolean; apEmail: string; attention: string }; canEdit: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [plain, setPlain] = useState(prefs.plain);
  const [apEmail, setApEmail] = useState(prefs.apEmail);
  const [attention, setAttention] = useState(prefs.attention);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const changed = plain !== prefs.plain || apEmail.trim() !== prefs.apEmail || attention.trim() !== prefs.attention;
  const save = () => start(async () => {
    setMsg(null);
    const r = await setCustomerInvoicePrefs(customerId, { plain, apEmail, attention }).catch(() => ({ ok: false as const, error: "Couldn't reach the server." }));
    if (!r.ok) setMsg({ ok: false, text: r.error }); else { setMsg({ ok: true, text: "Saved." }); router.refresh(); }
  });
  return (
    <div className="space-y-3 px-5 pb-5">
      <label className="flex items-start gap-3">
        <input type="checkbox" className="mt-1 h-4 w-4 shrink-0" checked={plain} disabled={!canEdit || pending} onChange={(e) => setPlain(e.target.checked)} />
        <span className="min-w-0">
          <span className="block text-[0.875rem] font-medium text-ink">Plain black-and-white invoice</span>
          <span className="block text-[0.75rem] text-ink-muted">No logo, colour or shading, and no online pay link — for accounts teams that scan invoices (government).</span>
        </span>
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><Label htmlFor="ip-ap" hint="where invoices must be sent">Accounts payable email</Label>
          <Input id="ip-ap" type="email" inputMode="email" autoComplete="off" value={apEmail} disabled={!canEdit || pending} onChange={(e) => setApEmail(e.target.value)} placeholder="accounts@example.gov.au" /></div>
        <div><Label htmlFor="ip-att" hint="printed on every invoice">Attention</Label>
          <Input id="ip-att" value={attention} maxLength={80} disabled={!canEdit || pending} onChange={(e) => setAttention(e.target.value)} placeholder="Their contact's full name" /></div>
      </div>
      {canEdit && (
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary" size="sm" disabled={pending || !changed} onClick={save}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}Save</Button>
          {msg && <p className={`text-[0.8125rem] ${msg.ok ? "text-emerald-700" : "text-rose-700"}`} role="status">{msg.text}</p>}
        </div>
      )}
    </div>
  );
}
