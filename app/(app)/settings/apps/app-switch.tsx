"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setAppActive } from "./actions";
import { cn } from "@/lib/cn";

/** On/off switch for one app in Settings → Apps. */
export function AppSwitch({ app, name, on, disabled = false }: { app: string; name: string; on: boolean; disabled?: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState(on);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <span className="flex shrink-0 flex-col items-end gap-1">
      <button type="button" role="switch" aria-checked={value} aria-label={`${name} ${value ? "on" : "off"}`} disabled={disabled || pending}
        onClick={() => { const to = !value; setValue(to); setErr(null); start(async () => { const r = await setAppActive(app, to); if (!r.ok) { setValue(!to); setErr(r.error); } router.refresh(); }); }}
        className={cn("relative h-7 w-12 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:opacity-60", value ? "bg-emerald-500" : "bg-ink/20")}>
        <span className={cn("absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-[left]", value ? "left-[1.375rem]" : "left-0.5")} />
      </button>
      {err && <span role="alert" className="max-w-[14rem] text-right text-[0.75rem] text-rose-700 dark:text-rose-300">{err}</span>}
    </span>
  );
}
