"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileSignature, Gift, History, LifeBuoy, Repeat, ShoppingCart, UserRound } from "lucide-react";
import { cn } from "@/lib/cn";

const ICONS = { order: ShoppingCart, holiday: Gift, standard: Repeat, history: History, help: LifeBuoy, agreement: FileSignature, account: UserRound } as const;
export type PortalNavKey = keyof typeof ICONS;

/** The wholesale customer's portal menu: a sidebar on wide screens, a scrolling tab row on phones. */
export function PortalNav({ token, items, variant }: { token: string; items: { key: PortalNavKey; label: string; badge?: number }[]; variant: "side" | "top" }) {
  const path = usePathname();
  const base = `/order/${token}`;
  const href = (k: PortalNavKey) => (k === "order" ? base : `${base}/${k}`);
  const on = (k: PortalNavKey) => (k === "order" ? path === base : path.startsWith(`${base}/${k}`));
  if (variant === "top") {
    return (
      <nav aria-label="Account" className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4">
        {items.map((i) => {
          const I = ICONS[i.key];
          return (
            <Link key={i.key} href={href(i.key)} aria-current={on(i.key) ? "page" : undefined}
              className={cn("inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[0.875rem] font-medium", on(i.key) ? "bg-white/15 text-white" : "text-white/70 hover:text-white")}>
              <I className="h-4 w-4" />{i.label}{i.badge ? <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[var(--pb)] px-1.5 text-[0.6875rem] font-bold text-white">{i.badge}</span> : null}
            </Link>
          );
        })}
      </nav>
    );
  }
  return (
    <nav aria-label="Account" className="space-y-1">
      {items.map((i) => {
        const I = ICONS[i.key];
        return (
          <Link key={i.key} href={href(i.key)} aria-current={on(i.key) ? "page" : undefined}
            className={cn("flex h-12 items-center gap-3.5 rounded-xl px-4 text-[1rem] font-medium transition-colors", on(i.key) ? "bg-white/[0.14] text-white" : "text-white/75 hover:bg-white/[0.07] hover:text-white")}>
            <I className="h-5 w-5" />{i.label}{i.badge ? <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-[var(--pb)] px-1.5 text-[0.6875rem] font-bold text-white">{i.badge}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}
