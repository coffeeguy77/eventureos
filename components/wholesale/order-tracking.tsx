"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileText, Mail, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form";
import { emailInvoice, saveTracking } from "@/app/(app)/wholesale/tracking-actions";

/** Office: posting date + courier tracking, and the order's tax invoice (open the PDF, or email it). */
export function OrderTracking({ id, invoiceUrl, sentAt, initial, showTracking }: {
  id: string; invoiceUrl: string; sentAt: string | null; showTracking: boolean;
  initial: { carrier: string; number: string; url: string; shipped_at: string };
}) {
  const router = useRouter();
  const [t, setT] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, start] = useTransition();
  const save = () => start(async () => { const r = await saveTracking(id, { ...t, shipped_at: t.shipped_at || null }); setMsg(r.ok ? { ok: true, text: "Saved — the customer sees it on their order." } : { ok: false, text: r.error }); if (r.ok) router.refresh(); });
  const send = () => start(async () => { const r = await emailInvoice(id); setMsg(r.ok ? { ok: true, text: `Invoice emailed to ${r.data}.` } : { ok: false, text: r.error }); if (r.ok) router.refresh(); });
  return (
    <div className="space-y-4">
      <div>
        <p className="flex items-center gap-2 text-[0.9375rem] font-semibold text-ink"><FileText className="h-4 w-4 text-ink-muted" />Tax invoice</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <a href={invoiceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center rounded-lg px-3 text-[0.8125rem] font-semibold text-ink ring-1 ring-line hover:bg-zinc-50">Open PDF</a>
          <Button size="sm" disabled={busy} onClick={send}><Mail className="h-4 w-4" />{sentAt ? "Email it again" : "Email invoice"}</Button>
        </div>
        {sentAt && <p className="mt-1 text-[0.75rem] text-ink-muted">Last emailed {new Date(sentAt).toLocaleString("en-AU", { dateStyle: "medium", timeStyle: "short" })}</p>}
      </div>
      {showTracking && (
        <div className="border-t border-line pt-4">
          <p className="flex items-center gap-2 text-[0.9375rem] font-semibold text-ink"><Package className="h-4 w-4 text-ink-muted" />Posting &amp; tracking</p>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <div><Label htmlFor="tr-date">Posted on</Label><Input id="tr-date" type="date" value={t.shipped_at} onChange={(e) => setT({ ...t, shipped_at: e.target.value })} /></div>
            <div><Label htmlFor="tr-carrier">Courier</Label><Input id="tr-carrier" value={t.carrier} placeholder="e.g. TNT, Australia Post" onChange={(e) => setT({ ...t, carrier: e.target.value })} /></div>
            <div><Label htmlFor="tr-no">Tracking number</Label><Input id="tr-no" value={t.number} onChange={(e) => setT({ ...t, number: e.target.value })} /></div>
            <div><Label htmlFor="tr-url">Tracking link <span className="font-normal text-ink-muted">(optional)</span></Label><Input id="tr-url" value={t.url} placeholder="https://" onChange={(e) => setT({ ...t, url: e.target.value })} /></div>
          </div>
          <Button size="sm" variant="primary" className="mt-3" disabled={busy} onClick={save}>Save tracking</Button>
        </div>
      )}
      {msg && <p role={msg.ok ? "status" : "alert"} className={`text-[0.8125rem] ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>{msg.text}</p>}
    </div>
  );
}
