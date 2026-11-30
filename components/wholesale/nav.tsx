"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const ITEMS = [
  { href: "/wholesale", label: "Run sheet" },
  { href: "/wholesale/orders", label: "Orders" },
  { href: "/wholesale/customers", label: "Customers" },
  { href: "/wholesale/help", label: "Help" },
  { href: "/wholesale/contracts", label: "Contracts" },
  { href: "/wholesale/products", label: "Products & prices" },
  { href: "/wholesale/settings", label: "Settings" },
];

export function WholesaleNav({ toCheck, helpOpen = 0 }: { toCheck: number; helpOpen?: number }) {
  const path = usePathname();
  return (
    <nav className="no-scrollbar -mx-4 mb-6 flex items-end gap-2 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0 print:hidden" aria-label="Wholesale">
      {ITEMS.map((i) => {
        const on = i.href === "/wholesale" ? path === "/wholesale" : path.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} aria-current={on ? "page" : undefined}
            className={cn("flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-4 pb-3 pt-1.5 text-[0.9375rem]", on ? "border-brand-500 font-semibold text-ink" : "border-transparent font-medium text-ink-muted hover:text-ink")}>
            {i.label}
            {i.href === "/wholesale/help" && helpOpen > 0 && <span className="rounded-full bg-brand-100 px-1.5 text-[0.6875rem] font-semibold text-brand-800" title="Unread help requests">{helpOpen}</span>}
            {i.href === "/wholesale/orders" && toCheck > 0 && <span className="rounded-full bg-amber-100 px-1.5 text-[0.6875rem] font-semibold text-amber-900" title="Imported orders to check">{toCheck}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
