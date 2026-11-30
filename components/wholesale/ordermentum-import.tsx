"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form";

interface Result { inFile: number; alreadyHere: number; orders: number; lines: number; newCustomers: number; newProducts: number; noCustomer: number; problems: string[] }

/** Upload Ordermentum's Order Summary + Order Line Items exports to bring in the full order history. */
export function OrdermentumImport({ canEdit }: { canEdit: boolean }) {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<Result | null>(null);
  const go = async () => {
    setBusy(true); setErr(null); setRes(null);
    try {
      const fd = new FormData();
      for (const f of files) fd.append("files", f);
      const r = await fetch("/api/wholesale/ordermentum-import", { method: "POST", body: fd });
      const j = await r.json().catch(() => ({ error: `The import stopped (${r.status}).` }));
      if (!r.ok || j.error) setErr(j.error ?? `The import stopped (${r.status}).`); else { setRes(j as Result); setFiles([]); router.refresh(); }
    } catch { setErr("Couldn't reach EventureOS — check your connection and try again."); }
    finally { setBusy(false); }
  };
  return (
    <section className="space-y-3">
      <h2 className="text-[0.9375rem] font-semibold text-ink">Import order history from Ordermentum</h2>
      <p className="text-[0.8125rem] text-ink-muted">In Ordermentum: Orders → tick the top box → &ldquo;Select all&rdquo; → Export, and download both <b className="font-medium text-ink">Order Summary (CSV)</b> and <b className="font-medium text-ink">Order Line Items (CSV)</b>. Add both here. Orders already in EventureOS are skipped, so it&apos;s safe to run again.</p>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <label className="flex min-h-[44px] flex-1 cursor-pointer items-center gap-2 rounded-lg bg-surface px-3 text-[0.8125rem] text-ink ring-1 ring-inset ring-line-strong">
          <Upload className="h-4 w-4 shrink-0 text-ink-faint" />
          <span className="truncate">{files.length ? files.map((f) => f.name).join(", ") : "Choose the two CSV files"}</span>
          <input type="file" accept=".csv,text/csv" multiple className="sr-only" disabled={!canEdit || busy} aria-label="Ordermentum export files"
            onChange={(e) => { setFiles([...(e.target.files ?? [])]); setRes(null); setErr(null); }} />
        </label>
        <Button type="button" onClick={go} disabled={!canEdit || busy || files.length < 2}>{busy ? "Importing… this can take a minute" : "Import"}</Button>
      </div>
      <FormError message={err} />
      {res && (
        <div className="rounded-lg bg-surface p-3 text-[0.8125rem] text-ink ring-1 ring-inset ring-line">
          <p><b>{res.orders.toLocaleString()}</b> orders and <b>{res.lines.toLocaleString()}</b> lines imported. {res.alreadyHere.toLocaleString()} of the {res.inFile.toLocaleString()} orders in the file were already here.</p>
          {(res.newCustomers > 0 || res.newProducts > 0) && <p className="mt-1 text-ink-muted">Added {res.newCustomers} past customers and {res.newProducts} old products, both marked inactive.</p>}
          {res.noCustomer > 0 && <p className="mt-1 text-amber-700 dark:text-amber-400">{res.noCustomer} orders couldn&apos;t be matched to a customer.</p>}
          {res.problems.length > 0 && <ul className="mt-1 list-disc pl-5 text-amber-700 dark:text-amber-400">{res.problems.map((p) => <li key={p}>{p}</li>)}</ul>}
        </div>
      )}
    </section>
  );
}
