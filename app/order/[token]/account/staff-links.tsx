"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Loader2, UserPlus, X } from "lucide-react";
import { createStaffLink, revokeStaffLink } from "./actions";

/** Share ordering with staff: each person gets their own link (orders, history, help — never the contract). */
export function StaffLinks({ token, links }: { token: string; links: { id: string; name: string; token: string; last_used_at: string | null }[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const url = (t: string) => `${typeof window === "undefined" ? "" : window.location.origin}/order/${t}`;
  const copy = async (t: string) => { try { await navigator.clipboard.writeText(url(t)); setCopied(t); setTimeout(() => setCopied(null), 2000); } catch { setErr("Couldn't copy — press and hold the link to copy it."); } };
  return (
    <section className="rounded-3xl bg-surface p-6 ring-1 ring-line md:col-span-2">
      <h2 className="flex items-center gap-2 text-[1.125rem] font-semibold text-ink"><UserPlus className="h-5 w-5 text-ink-muted" />Share ordering with your staff</h2>
      <p className="mt-1 text-[0.9375rem] text-ink-muted">Each person gets their own link to order, see order history and report problems. They can&apos;t see your contract. Remove a link any time.</p>
      {links.length > 0 && (
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {links.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
              <div className="min-w-0 flex-1"><p className="text-[0.9375rem] font-semibold text-ink">{l.name}</p>
                <p className="truncate text-[0.8125rem] text-ink-muted">{l.last_used_at ? `Last used ${new Date(l.last_used_at).toLocaleDateString("en-AU", { day: "numeric", month: "short" })}` : "Not used yet"}</p></div>
              <button type="button" onClick={() => void copy(l.token)} className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-[0.875rem] font-medium text-ink ring-1 ring-inset ring-line-strong hover:bg-zinc-50">{copied === l.token ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}{copied === l.token ? "Copied" : "Copy link"}</button>
              <button type="button" disabled={pending} onClick={() => start(async () => { const r = await revokeStaffLink(token, l.id); if (!r.ok) setErr(r.error); router.refresh(); })} aria-label={`Remove ${l.name}'s link`} className="grid h-10 w-10 place-items-center rounded-xl text-ink-muted hover:bg-zinc-100 hover:text-rose-700"><X className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Staff member's name" aria-label="Staff member's name" className="h-12 min-w-0 flex-1 rounded-xl bg-surface px-4 text-[1rem] text-ink ring-1 ring-inset ring-line-strong outline-none focus:ring-2 focus:ring-[var(--pb)] sm:max-w-xs" />
        <button type="button" disabled={pending || name.trim().length < 2} onClick={() => start(async () => { setErr(null); const r = await createStaffLink(token, name); if (!r.ok) { setErr(r.error); return; } setName(""); router.refresh(); void copy(r.data.token); })}
          className="inline-flex h-12 items-center gap-2 rounded-xl bg-[var(--pb)] px-5 text-[0.9375rem] font-semibold text-white hover:brightness-95 disabled:opacity-50">{pending && <Loader2 className="h-4 w-4 animate-spin" />}Create link</button>
      </div>
      {err && <p role="alert" className="mt-2 text-[0.875rem] text-rose-700">{err}</p>}
    </section>
  );
}
