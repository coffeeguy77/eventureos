"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { AtSign, Bot, Landmark, Building2, LayoutGrid, CalendarRange, Code2, FlaskConical, Globe, Palette, PenLine, PlugZap, Tags, Users, Zap } from "lucide-react";
import { cn } from "@/lib/cn";

const ITEMS = [
  { href: "/settings", label: "Organisation", icon: Building2, exact: true },
  { href: "/settings/apps", label: "Apps", icon: LayoutGrid },
  { href: "/settings/branding", label: "Branding & portal", icon: Palette },
  { href: "/settings/team", label: "Team", icon: Users },
  { href: "/settings/signatures", label: "Email signatures", icon: PenLine },
  { href: "/settings/pricing", label: "Services & pricing", icon: Tags },
  { href: "/settings/bank", label: "Bank accounts", icon: Landmark },
  { href: "/settings/calendars", label: "Calendars & resources", icon: CalendarRange },
  { href: "/settings/automations", label: "Automations", icon: Zap },
  { href: "/settings/website-form", label: "Website enquiry form", icon: Code2 },
  { href: "/settings/integrations", label: "Integrations", icon: PlugZap },
  { href: "/settings/ai-connector", label: "AI connector", icon: Bot },
  { href: "/settings/domain", label: "Domain & email", icon: Globe },
  { href: "/settings/email", label: "Email forwarding & sending", icon: AtSign },
  { href: "/settings/testing", label: "Testing", icon: FlaskConical },
];

export function SettingsNav() {
  const pathname = usePathname();
  const ref = useRef<HTMLElement>(null);
  // On phones the menu is a sideways-scrolling row: keep the current section in view
  useEffect(() => {
    const nav = ref.current;
    const el = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && el && nav.scrollWidth > nav.clientWidth) nav.scrollLeft += el.getBoundingClientRect().left - nav.getBoundingClientRect().left - 16;
  }, [pathname]);
  return (
    <nav ref={ref} aria-label="Settings" className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
      {ITEMS.map((item) => {
        const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/");
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg px-2.5 py-2.5 text-[0.8125rem] lg:py-[7px] font-medium transition-colors",
              active ? "bg-surface text-ink shadow-card ring-1 ring-line" : "text-ink-muted hover:bg-surface/70 hover:text-ink"
            )}
          >
            <Icon className={cn("h-4 w-4", active ? "text-brand-600" : "text-ink-faint")} strokeWidth={1.8} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
