"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";
import { replyTicket } from "../actions";

export function PortalReply({ token, ticketId, defaultName, resolved }: { token: string; ticketId: string; defaultName: string; resolved: boolean }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [name, setName] = useState(defaultName);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="rounded-3xl bg-surface p-5 ring-1 ring-line">
      {resolved && <p className="mb-3 text-[0.875rem] text-ink-muted">This was marked resolved. Writing again re-opens it.</p>}
      <label className="block text-[0.9375rem] font-semibold text-ink" htmlFor="rp">Reply</label>
      <textarea id="rp" rows={4} value={msg} onChange={(e) => setMsg(e.target.value)} className="mt-1.5 w-full rounded-xl bg-surface px-4 py-3 text-[1rem] text-ink ring-1 ring-inset ring-line-strong outline-none focus:ring-2 focus:ring-[var(--pb)]" />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <input aria-label="Your name" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} className="h-11 min-w-0 flex-1 rounded-xl bg-surface px-4 text-[0.9375rem] text-ink ring-1 ring-inset ring-line-strong outline-none focus:ring-2 focus:ring-[var(--pb)] sm:max-w-xs" />
        <button type="button" disabled={pending || !msg.trim()} onClick={() => start(async () => { setErr(null); const r = await replyTicket(token, ticketId, msg, name).catch(() => ({ ok: false as const, error: "Couldn't reach us." })); if (!r.ok) setErr(r.error); else { setMsg(""); router.refresh(); } })}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--pb)] px-5 text-[0.9375rem] font-semibold text-white hover:brightness-95 disabled:opacity-50">{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}Send</button>
      </div>
      {err && <p role="alert" className="mt-2 text-[0.875rem] text-rose-700">{err}</p>}
    </div>
  );
}
