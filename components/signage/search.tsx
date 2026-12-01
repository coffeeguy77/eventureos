"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { SignageIcon } from "@/lib/signage/icons";

export interface SearchItem { href: string; name: string; category: string; icon: string; text: string }

/** Search the catalogue as you type (every word must match a product, its category or its search words). */
export function CatalogueSearch({ items }: { items: SearchItem[] }) {
  const [q, setQ] = useState("");
  const hits = useMemo(() => {
    const words = q.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w.length > 1).map((w) => w.replace(/s$/, ""));
    if (!words.length) return [];
    return items.map((i) => ({ i, s: words.every((w) => i.text.includes(w)) ? words.reduce((a, w) => a + (i.name.toLowerCase().includes(w) ? 2 : 1), 0) : 0 }))
      .filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 10).map((x) => x.i);
  }, [q, items]);
  return (
    <div className="relative mx-auto max-w-[640px]">
      <form role="search" onSubmit={(e) => { e.preventDefault(); if (hits[0]) window.location.href = hits[0].href; }} className="flex overflow-hidden rounded-xl bg-[var(--paper)] ring-1 ring-[var(--line)] focus-within:ring-2 focus-within:ring-[var(--or)]">
        <label htmlFor="sg-search" className="sr-only">Search products</label>
        <Search className="ml-4 h-5 w-5 self-center text-[var(--muted)]" aria-hidden />
        <input id="sg-search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" placeholder="Search products — vinyl, banners, 3D printing, stickers…" className="h-14 min-w-0 flex-1 bg-transparent px-3 text-[1rem] text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none" />
        <button type="submit" className="bg-[var(--or)] px-5 text-[0.9375rem] font-semibold text-white hover:bg-[var(--or-deep)] sm:px-7">Search</button>
      </form>
      {q.trim().length > 1 && (
        <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-xl bg-[var(--paper)] text-left shadow-[0_24px_60px_-20px_rgba(0,0,0,.35)] ring-1 ring-[var(--line)]">
          {hits.length ? <ul>{hits.map((h) => <li key={h.href}><Link href={h.href} className="flex items-center gap-3 px-4 py-3 hover:bg-[var(--mist)]"><SignageIcon name={h.icon} className="h-5 w-5 shrink-0 text-[var(--or)]" /><span className="min-w-0"><span className="block truncate text-[0.9375rem] font-semibold text-[var(--ink)]">{h.name}</span><span className="block truncate text-[0.8125rem] text-[var(--muted)]">{h.category}</span></span></Link></li>)}</ul>
            : <p className="px-4 py-4 text-[0.9375rem] text-[var(--muted)]">Nothing matches &ldquo;{q}&rdquo;. Try another word, or <Link className="font-semibold text-[var(--or-deep)] underline" href="#custom">ask about a custom project</Link>.</p>}
        </div>
      )}
    </div>
  );
}
