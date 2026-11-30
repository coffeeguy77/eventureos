"use client";

import { useState, useTransition } from "react";
import { Loader2, Mail } from "lucide-react";
import { emailMyLink } from "./actions";

export function EmailMyLink({ orgSlug, custSlug }: { orgSlug: string; custSlug: string }) {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <form className="mt-6 rounded-3xl bg-surface p-5 ring-1 ring-line" onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await emailMyLink(orgSlug, custSlug, email); setMsg(r.ok ? { ok: true, text: r.message } : { ok: false, text: r.error }); }); }}>
      <label htmlFor="em" className="text-[0.9375rem] font-semibold">Your email</label>
      <input id="em" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1.5 h-12 w-full rounded-xl bg-surface px-4 text-[1rem] text-ink ring-1 ring-inset ring-line-strong outline-none focus:ring-2 focus:ring-[var(--pb)]" />
      <button type="submit" disabled={pending} className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--pb)] px-5 text-[1rem] font-semibold text-white hover:brightness-95 disabled:opacity-50">{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}Email me my link</button>
      {msg && <p role="status" className={msg.ok ? "mt-3 text-[0.875rem] text-emerald-700" : "mt-3 text-[0.875rem] text-rose-700"}>{msg.text}</p>}
    </form>
  );
}
