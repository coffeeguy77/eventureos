"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ChevronDown, Menu, ShoppingCart, X } from "lucide-react";
import { SignageIcon } from "@/lib/signage/icons";
import { readBasket, subscribe } from "./basket-store";

/** "Get a quote" with the number of products in the basket. */
export function BasketButton({ slug, href }: { slug: string; href: string }) {
  const n = useSyncExternalStore(subscribe, () => readBasket(slug).length, () => 0);
  return (
    <Link href={href} className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--or)] px-4 text-[0.9375rem] font-semibold text-white hover:bg-[var(--or-deep)]">
      <ShoppingCart className="h-4 w-4" aria-hidden />
      <span>{n ? `Your quote (${n})` : "Get a quote"}</span>
    </Link>
  );
}

/** Products menu (desktop dropdown) / full menu drawer (phones). Items come from the catalogue. */
export function SignageMenu({ label, items, mobile }: { label: string; items: { href: string; label: string; icon: string }[]; mobile?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => { if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close); document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);
  if (mobile) return (
    <div ref={ref}>
      <button type="button" aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)} className="flex h-10 w-10 items-center justify-center rounded-lg text-white ring-1 ring-white/25">{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
      {open && (
        <div className="fixed inset-x-0 top-[68px] bottom-0 overflow-y-auto bg-[var(--char)] px-4 pb-10 pt-2">
          <ul className="divide-y divide-white/10">{items.map((i) => <li key={i.href}><Link href={i.href} onClick={() => setOpen(false)} className="flex items-center gap-3 py-3.5 text-[1rem] text-white"><SignageIcon name={i.icon} className="h-5 w-5 text-[var(--or)]" />{i.label}</Link></li>)}</ul>
        </div>
      )}
    </div>
  );
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="inline-flex items-center gap-1 rounded-md px-3 py-2 text-white/85 hover:text-white">{label}<ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} /></button>
      {open && (
        <div className="absolute left-0 top-full mt-2 w-[min(760px,90vw)] rounded-xl bg-[var(--paper)] p-3 text-[var(--ink)] shadow-[0_24px_60px_-20px_rgba(0,0,0,.5)] ring-1 ring-black/5">
          <ul className="grid grid-cols-2 gap-1 md:grid-cols-3">{items.map((i) => <li key={i.href}><Link href={i.href} onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[0.875rem] font-medium hover:bg-[var(--mist)]"><SignageIcon name={i.icon} className="h-[18px] w-[18px] shrink-0 text-[var(--or)]" />{i.label}</Link></li>)}</ul>
        </div>
      )}
    </div>
  );
}
