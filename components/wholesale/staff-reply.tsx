"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/form";
import { reopenTicket, replyAsStaff } from "@/app/(app)/wholesale/help-actions";

export function StaffReply({ ticketId, resolved }: { ticketId: string; resolved: boolean }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const go = (resolve: boolean) => start(async () => { setErr(null); const r = await replyAsStaff(ticketId, msg, resolve).catch(() => ({ ok: false as const, error: "Couldn't reach the server." })); if (!r.ok) setErr(r.error); else { setMsg(""); router.refresh(); } });
  return (
    <div className="rounded-2xl bg-surface p-4 ring-1 ring-line sm:p-5">
      <label htmlFor="sr" className="text-[0.875rem] font-semibold text-ink">Reply to the customer</label>
      <Textarea id="sr" rows={4} className="mt-1.5" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="They'll see this in their portal under Help." />
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="primary" disabled={pending || !msg.trim()} onClick={() => go(false)}><Send className="h-4 w-4" />Send reply</Button>
        {!resolved && <Button disabled={pending} onClick={() => go(true)}><CheckCircle2 className="h-4 w-4" />{msg.trim() ? "Send and mark resolved" : "Mark resolved"}</Button>}
        {resolved && <Button variant="ghost" disabled={pending} onClick={() => start(async () => { await reopenTicket(ticketId); router.refresh(); })}>Re-open</Button>}
      </div>
      {err && <p role="alert" className="mt-2 text-[0.8125rem] text-rose-700">{err}</p>}
    </div>
  );
}
