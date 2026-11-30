"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileText, Paperclip, Plus, Trash2, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/form";
import { contractFileUrl, deleteContract, saveContract, setContractDocument, type ContractInput } from "@/app/(app)/wholesale/contract-actions";
import type { ContractEquipment, ContractRow } from "@/lib/wholesale/contracts";
import { cn } from "@/lib/cn";

type Eq = { item: string; qty: string; serial: string; value: string };
const toEq = (e: ContractEquipment[]): Eq[] => e.map((r) => ({ item: r.item, qty: String(r.qty ?? 1), serial: r.serial ?? "", value: r.value == null ? "" : String(r.value) }));
const safe = (n: string) => n.replace(/[^\w.\- ()]+/g, "_").replace(/\s+/g, " ").trim().slice(0, 120) || "agreement.pdf";

/** Add or edit one supply agreement for a wholesale customer. */
export function ContractEditor({ orgId, customerId, contract, defaults, canEdit, onDone }: {
  orgId: string; customerId: string; contract: ContractRow | null; canEdit: boolean;
  defaults: { contact_name: string | null; contact_email: string | null }; onDone?: () => void;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [askDelete, setAskDelete] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const c = contract;
  const [f, setF] = useState({
    title: c?.title ?? "Wholesale Coffee Supply Agreement", status: c?.status ?? "active",
    start_date: c?.start_date ?? "", end_date: c?.end_date ?? "", term_months: String(c?.term_months ?? 24), auto_renew: c?.auto_renew ?? true, notice_days: String(c?.notice_days ?? 30),
    contact_name: c?.contact_name ?? defaults.contact_name ?? "", contact_email: c?.contact_email ?? defaults.contact_email ?? "",
    signed: c?.signed ?? false, signed_on: c?.signed_on ?? "", signed_by: c?.signed_by ?? "",
    price_per_kg: c?.price_per_kg == null ? "" : String(c.price_per_kg), price_note: c?.price_note ?? "", minimum_kg_month: c?.minimum_kg_month == null ? "" : String(c.minimum_kg_month),
    visible_to_customer: c?.visible_to_customer ?? true, notes: c?.notes ?? "",
  });
  const [eq, setEq] = useState<Eq[]>(toEq(c?.equipment ?? []));
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  function save() {
    start(async () => {
      const input: ContractInput = { ...f, id: c?.id ?? null, customer_id: customerId, status: f.status as ContractInput["status"], term_months: Number(f.term_months), notice_days: Number(f.notice_days),
        equipment: eq.map((r) => ({ item: r.item, qty: Number(r.qty || 1), serial: r.serial, value: r.value })) };
      const r = await saveContract(input);
      setMsg(r.ok ? { ok: true, text: "Saved." } : { ok: false, text: r.error });
      if (r.ok) { router.refresh(); if (!c) onDone?.(); }
    });
  }
  async function upload(list: FileList | null) {
    const fl = list?.[0];
    if (!fl || !c) return;
    if (fl.size > 20 * 1024 * 1024) { setMsg({ ok: false, text: "That file is over 20 MB." }); return; }
    setMsg(null);
    start(async () => {
      const path = `${orgId}/contracts/${c.id}-${Date.now()}-${safe(fl.name)}`;
      const { error } = await createClient().storage.from("documents").upload(path, fl, { contentType: fl.type || "application/pdf", upsert: false });
      if (error) { setMsg({ ok: false, text: `Upload failed: ${error.message}` }); return; }
      const r = await setContractDocument(c.id, path, fl.name);
      setMsg(r.ok ? { ok: true, text: "Agreement attached." } : { ok: false, text: r.error });
      if (file.current) file.current.value = "";
      router.refresh();
    });
  }
  const ro = !canEdit;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_11rem]">
        <div><Label htmlFor="ct-title">Agreement</Label><Input id="ct-title" value={f.title} disabled={ro} onChange={(e) => set("title", e.target.value)} /></div>
        <div><Label htmlFor="ct-status">Status</Label>
          <Select id="ct-status" value={f.status} disabled={ro} onChange={(e) => set("status", e.target.value as typeof f.status)}>
            <option value="draft">Draft (not shown)</option><option value="active">Active</option><option value="ended">Ended</option>
          </Select></div>
      </div>

      <fieldset className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <legend className="mb-2 text-[0.8125rem] font-semibold text-ink">Term</legend>
        <div><Label htmlFor="ct-start">Start</Label><Input id="ct-start" type="date" value={f.start_date} disabled={ro} onChange={(e) => set("start_date", e.target.value)} /></div>
        <div><Label htmlFor="ct-end" hint="end of the current term">End</Label><Input id="ct-end" type="date" value={f.end_date} disabled={ro} onChange={(e) => set("end_date", e.target.value)} /></div>
        <div><Label htmlFor="ct-term">Term (months)</Label><Input id="ct-term" type="number" min={1} max={120} value={f.term_months} disabled={ro} onChange={(e) => set("term_months", e.target.value)} /></div>
        <div><Label htmlFor="ct-notice">Notice (days)</Label><Input id="ct-notice" type="number" min={0} max={365} value={f.notice_days} disabled={ro} onChange={(e) => set("notice_days", e.target.value)} /></div>
        <label className="flex items-center gap-2 text-[0.8125rem] text-ink sm:col-span-2 lg:col-span-4"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={f.auto_renew} disabled={ro} onChange={(e) => set("auto_renew", e.target.checked)} />Renews for the same term unless notice is given</label>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <legend className="mb-2 text-[0.8125rem] font-semibold text-ink">Pricing and minimum</legend>
        <div><Label htmlFor="ct-kg">Price per kg (ex GST)</Label><Input id="ct-kg" inputMode="decimal" value={f.price_per_kg} disabled={ro} onChange={(e) => set("price_per_kg", e.target.value)} placeholder="35.00" /></div>
        <div><Label htmlFor="ct-min">Minimum kg a month</Label><Input id="ct-min" inputMode="decimal" value={f.minimum_kg_month} disabled={ro} onChange={(e) => set("minimum_kg_month", e.target.value)} /></div>
        <div className="sm:col-span-2 lg:col-span-3"><Label htmlFor="ct-pnote" hint="shown to the customer">Price note</Label><Textarea id="ct-pnote" rows={2} value={f.price_note} disabled={ro} onChange={(e) => set("price_note", e.target.value)} placeholder="e.g. The per-kg price moves with the global green coffee market, as set out in the agreement." /></div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-[0.8125rem] font-semibold text-ink">Equipment on loan</legend>
        <div className="space-y-2">
          {eq.map((r, i) => (
            <div key={i} className="grid grid-cols-[4.5rem_minmax(0,1fr)_2.25rem] gap-2 sm:grid-cols-[4.5rem_minmax(0,1fr)_10rem_8rem_2.25rem]">
              <Input aria-label="Quantity" inputMode="numeric" value={r.qty} disabled={ro} onChange={(e) => setEq((x) => x.map((y, j) => (j === i ? { ...y, qty: e.target.value } : y)))} />
              <Input aria-label="Item" value={r.item} disabled={ro} placeholder="San Remo Zoe Competition 2-group" onChange={(e) => setEq((x) => x.map((y, j) => (j === i ? { ...y, item: e.target.value } : y)))} />
              <Input aria-label="Serial number" className="col-span-2 sm:col-span-1" value={r.serial} disabled={ro} placeholder="Serial no." onChange={(e) => setEq((x) => x.map((y, j) => (j === i ? { ...y, serial: e.target.value } : y)))} />
              <Input aria-label="Replacement value" inputMode="decimal" value={r.value} disabled={ro} placeholder="Value $" onChange={(e) => setEq((x) => x.map((y, j) => (j === i ? { ...y, value: e.target.value } : y)))} />
              {!ro && <button type="button" aria-label="Remove" onClick={() => setEq((x) => x.filter((_, j) => j !== i))} className="row-start-1 grid h-10 place-items-center rounded-lg text-ink-muted hover:bg-zinc-100 hover:text-rose-700 sm:row-auto"><Trash2 className="h-4 w-4" /></button>}
            </div>
          ))}
          {!ro && <Button size="sm" variant="ghost" onClick={() => setEq((x) => [...x, { item: "", qty: "1", serial: "", value: "" }])}><Plus className="h-4 w-4" />Add equipment</Button>}
        </div>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-[0.8125rem] font-semibold text-ink">Who it&apos;s with</legend>
        <div><Label htmlFor="ct-cn">Contact</Label><Input id="ct-cn" value={f.contact_name} disabled={ro} onChange={(e) => set("contact_name", e.target.value)} /></div>
        <div><Label htmlFor="ct-ce">Contact email</Label><Input id="ct-ce" type="email" value={f.contact_email} disabled={ro} onChange={(e) => set("contact_email", e.target.value)} /></div>
        <label className="flex items-center gap-2 text-[0.8125rem] text-ink sm:col-span-2"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={f.signed} disabled={ro} onChange={(e) => set("signed", e.target.checked)} />Signed</label>
        {f.signed && <>
          <div><Label htmlFor="ct-so">Signed on</Label><Input id="ct-so" type="date" value={f.signed_on} disabled={ro} onChange={(e) => set("signed_on", e.target.value)} /></div>
          <div><Label htmlFor="ct-sb">Signed by</Label><Input id="ct-sb" value={f.signed_by} disabled={ro} onChange={(e) => set("signed_by", e.target.value)} /></div>
        </>}
      </fieldset>

      <div><Label htmlFor="ct-notes" hint="office only — never shown to the customer">Notes</Label><Textarea id="ct-notes" rows={3} value={f.notes} disabled={ro} onChange={(e) => set("notes", e.target.value)} /></div>

      <label className="flex items-start gap-2 text-[0.8125rem] text-ink"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand-600" checked={f.visible_to_customer} disabled={ro} onChange={(e) => set("visible_to_customer", e.target.checked)} />
        <span>Show in the customer&apos;s portal<span className="block text-[0.75rem] text-ink-muted">They see the term, renewal and notice dates, price, minimum, equipment and the agreement file — never your notes.</span></span></label>

      {c && (
        <div className="rounded-xl bg-zinc-50 p-4 ring-1 ring-inset ring-line">
          <p className="mb-2 flex items-center gap-2 text-[0.8125rem] font-semibold text-ink"><Paperclip className="h-4 w-4" />Agreement file</p>
          {c.document_path
            ? <div className="flex flex-wrap items-center gap-2"><FileText className="h-4 w-4 text-ink-muted" /><span className="min-w-0 truncate text-[0.8125rem] text-ink">{c.document_name ?? "Agreement"}</span>
                <Button size="sm" onClick={() => start(async () => { const r = await contractFileUrl(c.id); if (r.ok) window.open(r.data, "_blank", "noopener"); else setMsg({ ok: false, text: r.error }); })}>Open</Button>
                {canEdit && <Button size="sm" variant="ghost" disabled={pending} onClick={() => start(async () => { const r = await setContractDocument(c.id, null, null); setMsg(r.ok ? { ok: true, text: "File removed." } : { ok: false, text: r.error }); router.refresh(); })}>Remove</Button>}</div>
            : <p className="text-[0.8125rem] text-ink-muted">No file yet. Attach the signed PDF so the customer can download it.</p>}
          {canEdit && <label className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-[0.8125rem] font-medium text-ink ring-1 ring-inset ring-line hover:bg-canvas"><Upload className="h-4 w-4" />{c.document_path ? "Replace file" : "Upload PDF"}
            <input ref={file} type="file" accept="application/pdf,.pdf,.doc,.docx" className="sr-only" onChange={(e) => void upload(e.target.files)} /></label>}
        </div>
      )}
      {!c && <p className="text-[0.75rem] text-ink-muted">Save first, then attach the agreement file.</p>}

      {canEdit && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
          <Button variant="primary" disabled={pending} onClick={save}>{c ? "Save agreement" : "Add agreement"}</Button>
          {c && (askDelete
            ? <><span className="text-[0.8125rem] text-ink">Delete this agreement and its file?</span><Button size="sm" disabled={pending} onClick={() => start(async () => { const r = await deleteContract(c.id); if (r.ok) { router.refresh(); onDone?.(); } else setMsg({ ok: false, text: r.error }); })}>Delete</Button><Button size="sm" variant="ghost" onClick={() => setAskDelete(false)}>Cancel</Button></>
            : <Button variant="ghost" onClick={() => setAskDelete(true)}><Trash2 className="h-4 w-4" />Delete</Button>)}
        </div>
      )}
      {msg && <p role="status" className={cn("text-[0.8125rem]", msg.ok ? "text-emerald-700" : "text-rose-700")}>{msg.text}</p>}
    </div>
  );
}
