"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { syncShopOrdersNow } from "@/app/(app)/store/actions";

/** Re-reads the last 30 days of WooCommerce order emails and brings in any order that's missing. */
export function SyncOrdersButton() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3">
      {msg && <p role="status" className={`text-[0.8125rem] ${msg.ok ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300"}`}>{msg.text}</p>}
      <Button variant="secondary" disabled={pending} onClick={() => start(async () => { setMsg(null); const r = await syncShopOrdersNow(); setMsg(r.ok ? { ok: true, text: r.data } : { ok: false, text: r.error }); if (r.ok) router.refresh(); })}>
        <RefreshCw className={`h-4 w-4 ${pending ? "animate-spin" : ""}`} />{pending ? "Syncing…" : "Sync WooCommerce orders"}
      </Button>
    </div>
  );
}
