"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Printer, Send, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { clearSupplierSignature, sendForSigning, withdrawSigning } from "@/app/(app)/wholesale/contract-actions";

/** Send for signing / take back / clear your signature / print — on the office agreement page. */
export function SigningActions({ id, status, customerSigned, supplierSigned, missing, sentAt }: { id: string; status: string; customerSigned: boolean; supplierSigned: boolean; missing: string[]; sentAt: string | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, ok: string) => start(async () => { const r = await fn().catch(() => ({ ok: false, error: "Couldn't reach the server." })); setMsg(r.ok ? { ok: true, text: ok } : { ok: false, text: r.error ?? "Something went wrong." }); if (r.ok) router.refresh(); });
  return (
    <div className="rounded-2xl bg-surface p-4 ring-1 ring-line sm:p-5 print:hidden">
      {status === "draft" && missing.length > 0 && (
        <div className="mb-3 rounded-xl bg-amber-50 p-3 text-[0.8125rem] text-amber-900 ring-1 ring-inset ring-amber-200">
          <p className="font-semibold">Fill these in before sending (customer&apos;s Agreement tab → Edit):</p>
          <ul className="mt-1 list-disc pl-5">{missing.map((m) => <li key={m}>{m}</li>)}</ul>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {status === "draft" && <Button variant="primary" disabled={pending || missing.length > 0} onClick={() => run(() => sendForSigning(id), "Sent — it's in the customer's portal under Agreement, ready to sign.")}><Send className="h-4 w-4" />Send to customer to sign</Button>}
        {status === "sent" && !customerSigned && <><span className="text-[0.875rem] text-ink">Waiting for the customer to sign{sentAt ? ` (sent ${sentAt})` : ""}.</span><Button variant="ghost" disabled={pending} onClick={() => run(() => withdrawSigning(id), "Taken back to a draft.")}><Undo2 className="h-4 w-4" />Take back to draft</Button></>}
        {supplierSigned && !customerSigned && <Button variant="ghost" disabled={pending} onClick={() => run(() => clearSupplierSignature(id), "Your signature was removed.")}>Remove my signature</Button>}
        {customerSigned && !supplierSigned && <span className="text-[0.875rem] font-medium text-amber-700">The customer has signed — sign below to complete it.</span>}
        <Button variant="ghost" className="ml-auto" onClick={() => window.print()}><Printer className="h-4 w-4" />Print or save as PDF</Button>
      </div>
      {msg && <p role="status" className={msg.ok ? "mt-2 text-[0.8125rem] text-emerald-700" : "mt-2 text-[0.8125rem] text-rose-700"}>{msg.text}</p>}
    </div>
  );
}
