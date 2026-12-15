"use client";

import Image from "next/image";
import { NavLink as Link } from "./nav-link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard, Inbox, Workflow, FileText, CalendarCheck2, CalendarDays, Users, Receipt,
  CreditCard, Ticket, Wallet, Globe, BarChart3, Settings, ShieldCheck, Briefcase, ListTodo, Coffee, BadgePercent, ChefHat, MonitorSmartphone, Truck, GraduationCap, Handshake, Tent, Tag, Banknote, Printer, Server, Headset, Landmark, Store, Megaphone, Wrench, CalendarClock, Flame, CalendarHeart, PlugZap, Tv, ChevronRight,
  Boxes, Sparkles, Gift } from "lucide-react";
import { cn } from "@/lib/cn";
import { canOpen } from "@/lib/access";
import { BusinessRail, type OrgChip } from "./business-rail";
import type { OrgRole } from "@/lib/types";

type CountKey = "todo" | "enquiries";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  countKey?: CountKey;
  flag?: "hire" | "franchise";
  staffOnly?: boolean;
};

type NavGroup = {
  key: string;         // stable id for localStorage
  label: string;
  icon: LucideIcon;
  items: NavItem[];
};

// Items that stay pinned at the top — the stuff Shaun opens every day. No collapsing.
const PINNED: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/tasks", label: "To-do", icon: ListTodo, countKey: "todo" },
  { href: "/enquiries", label: "Enquiries", icon: Inbox, countKey: "enquiries" },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
];

// Everything else lives in a collapsible group. Order inside matches how often each is reached for.
const GROUPS: NavGroup[] = [
  {
    key: "sales",
    label: "Sales",
    icon: Workflow,
    items: [
      { href: "/crm", label: "CRM", icon: Workflow },
      { href: "/quotes", label: "Quotes", icon: FileText },
      { href: "/events", label: "Events", icon: CalendarCheck2 },
      { href: "/clients", label: "Clients", icon: Users },
    ],
  },
  {
    key: "ops",
    label: "Operations",
    icon: ChefHat,
    items: [
      { href: "/kitchen", label: "Kitchen", icon: ChefHat },
      { href: "/bookings", label: "Bookings", icon: Ticket },
      { href: "/cart-club", label: "Cart Club", icon: CalendarHeart },
      { href: "/rentals", label: "Hire", icon: Tent, flag: "hire" },
      { href: "/franchise", label: "Franchise", icon: Handshake, flag: "franchise" },
      { href: "/roster", label: "Roster", icon: CalendarClock },
      { href: "/test-tag", label: "Test & Tag", icon: PlugZap },
      { href: "/my-jobs", label: "My jobs", icon: Briefcase, staffOnly: true },
    ],
  },
  {
    key: "shop",
    label: "Shop & wholesale",
    icon: Store,
    items: [
      { href: "/store", label: "Shop", icon: Coffee },
      { href: "/wholesale", label: "Wholesale", icon: Truck },
      { href: "/gift-cards", label: "Gift card accounts", icon: CreditCard },
      { href: "/pricing", label: "Pricing", icon: Tag },
      { href: "/offers", label: "Offers", icon: BadgePercent },
      { href: "/printing", label: "Printing", icon: Printer },
    ],
  },
  {
    key: "coffee",
    label: "Coffee",
    icon: Flame,
    items: [
      { href: "/roastery", label: "Roastery", icon: Flame },
      { href: "/machines", label: "Coffee machines", icon: Wrench },
    ],
  },
  {
    key: "marketing",
    label: "Signage & marketing",
    icon: Megaphone,
    items: [
      { href: "/screens", label: "Screens", icon: Tv },
      { href: "/website", label: "Website", icon: MonitorSmartphone },
      { href: "/marketing", label: "Marketing", icon: Megaphone },
      { href: "/portal", label: "Customer Portal", icon: Globe },
    ],
  },
  {
    key: "finance",
    label: "Finance",
    icon: Receipt,
    items: [
      { href: "/invoices", label: "Invoices", icon: Receipt },
      { href: "/payments", label: "Payments", icon: CreditCard },
      { href: "/accounts", label: "Accounts", icon: Banknote },
      { href: "/wages", label: "Wages", icon: Wallet },
      { href: "/business-sale", label: "Business Sales", icon: Store },
      { href: "/loans", label: "Loan files", icon: Landmark },
      { href: "/reports", label: "Reports", icon: BarChart3 },
    ],
  },
  {
    key: "other",
    label: "Other",
    icon: Boxes,
    items: [
      { href: "/santa", label: "Secret Santa", icon: Gift },
      { href: "/learn", label: "Learn", icon: GraduationCap },
      { href: "/hosting", label: "Hosting", icon: Server },
      { href: "/nerd-herd", label: "Nerd Herd", icon: Headset },
    ],
  },
];

// Bottom-pinned items (always one click away regardless of group state).
const BOTTOM: NavItem[] = [
  { href: "/settings", label: "Settings", icon: Settings },
];

const STORAGE_KEY = "eos:sidebar:open-groups:v1";

function useOpenGroups(initialAutoOpenKey: string | null): [Set<string>, (key: string) => void] {
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [loaded, setLoaded] = useState(false);

  // Load the persisted set from localStorage on first mount.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setOpen(new Set(JSON.parse(raw) as string[]));
    } catch {
      /* ignore */
    }
    setLoaded(true);
  }, []);

  // Make sure the group that contains the currently active route is open — helps the user see
  // where they are without having to re-click a chevron.
  useEffect(() => {
    if (!initialAutoOpenKey) return;
    setOpen((prev) => (prev.has(initialAutoOpenKey) ? prev : new Set([...prev, initialAutoOpenKey])));
  }, [initialAutoOpenKey]);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...open]));
    } catch {
      /* ignore */
    }
  }, [open, loaded]);

  const toggle = (key: string) => {
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return [open, toggle];
}

/** Does the current route live inside this item? Treats "/foo/bar" as living under "/foo". */
function matches(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(href + "/");
}

export function Sidebar({
  orgName,
  counts,
  isSuperAdmin = false,
  role,
  flags = {},
  orgs = [],
  currentOrgId = "",
}: {
  orgName: string;
  counts: { enquiries: number; todo?: number };
  isSuperAdmin?: boolean;
  role: OrgRole;
  /** sections only some businesses use */
  flags?: { franchise?: boolean; hire?: boolean; locked?: string[]; sections?: string[] | null; labels?: Record<string, string> };
  orgs?: OrgChip[];
  currentOrgId?: string;
}) {
  const pathname = usePathname();

  // Shared role/flag/lock filter — same predicate for pinned items and group items.
  function visible(i: NavItem): boolean {
    if (!canOpen(role, i.href, flags.sections)) return false;
    if (i.staffOnly && role !== "staff") return false;
    if (i.flag && !flags[i.flag]) return false;
    if ((flags.locked ?? []).includes(i.href)) return false;
    return true;
  }

  const pinned = PINNED.filter(visible);
  const bottom = BOTTOM.filter(visible);
  const groups = useMemo(
    () =>
      GROUPS.map((g) => ({ ...g, items: g.items.filter(visible) })).filter((g) => g.items.length > 0),
    // The filter depends on role/flags; recompute when those change. Pathname doesn't affect which
    // groups exist, only which one is auto-open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [role, flags.sections, flags.locked?.join("|"), flags.franchise, flags.hire],
  );

  // Which group (if any) contains the active route? Auto-open it.
  const activeGroupKey = useMemo(() => {
    for (const g of groups) {
      if (g.items.some((i) => matches(pathname, i.href))) return g.key;
    }
    return null;
  }, [groups, pathname]);

  const [open, toggle] = useOpenGroups(activeGroupKey);

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[232px] flex-col border-r border-line bg-surface lg:flex">
      <div className="flex h-14 items-center gap-2.5 px-5">
        <Link href={role === "staff" ? "/my-jobs" : "/dashboard"} aria-label="EventureOS home" className="flex items-center gap-2">
          <Logo size={34} />
          <Wordmark height={20} />
        </Link>
      </div>
      {orgs.length > 1 && <BusinessRail orgs={orgs} currentOrgId={currentOrgId} />}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3">
        {pinned.map((item) => (
          <ItemLink
            key={item.href}
            item={item}
            active={matches(pathname, item.href)}
            count={item.countKey ? counts[item.countKey] ?? 0 : 0}
            label={flags.labels?.[item.href] ?? item.label}
          />
        ))}

        {pinned.length > 0 && groups.length > 0 && <div className="my-1.5 border-t border-line/60" />}

        {groups.map((g) => {
          const isOpen = open.has(g.key);
          const Icon = g.icon;
          const groupHasActive = g.items.some((i) => matches(pathname, i.href));
          // Add up any badge counts belonging to items inside — so a collapsed group still tells
          // Shaun there's something waiting (e.g. new enquiries sitting inside "Sales" when he's
          // moved Enquiries into a group).
          const groupCount = g.items.reduce((acc, i) => acc + (i.countKey ? counts[i.countKey] ?? 0 : 0), 0);
          return (
            <div key={g.key} className="pt-0.5">
              <button
                type="button"
                onClick={() => toggle(g.key)}
                aria-expanded={isOpen}
                className={cn(
                  "group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-left text-[0.8125rem] font-semibold transition-colors",
                  groupHasActive ? "text-ink" : "text-ink-muted hover:bg-zinc-50 hover:text-ink",
                )}
              >
                <Icon
                  className={cn(
                    "h-[16px] w-[16px] shrink-0",
                    groupHasActive ? "text-brand-600" : "text-ink-faint group-hover:text-ink-muted",
                  )}
                  strokeWidth={1.8}
                />
                <span className="flex-1 truncate uppercase tracking-wide text-[0.6875rem]">{g.label}</span>
                {groupCount > 0 && !isOpen && (
                  <span className="rounded-full bg-brand-500 px-1.5 py-px text-[0.6562rem] font-semibold text-on-brand">
                    {groupCount}
                  </span>
                )}
                <ChevronRight
                  className={cn(
                    "h-[14px] w-[14px] shrink-0 transition-transform",
                    isOpen ? "rotate-90 text-ink" : "text-ink-faint group-hover:text-ink-muted",
                  )}
                  strokeWidth={1.8}
                />
              </button>
              {isOpen && (
                <div className="mt-0.5 space-y-0.5 pl-3">
                  {g.items.map((item) => (
                    <ItemLink
                      key={item.href}
                      item={item}
                      active={matches(pathname, item.href)}
                      count={item.countKey ? counts[item.countKey] ?? 0 : 0}
                      label={flags.labels?.[item.href] ?? item.label}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {bottom.length > 0 && (groups.length > 0 || pinned.length > 0) && <div className="my-1.5 border-t border-line/60" />}
        {bottom.map((item) => (
          <ItemLink
            key={item.href}
            item={item}
            active={matches(pathname, item.href)}
            count={item.countKey ? counts[item.countKey] ?? 0 : 0}
            label={flags.labels?.[item.href] ?? item.label}
          />
        ))}

        {isSuperAdmin && (
          <Link
            href="/admin"
            className="mt-3 flex items-center gap-2.5 rounded-lg border-t border-line px-2.5 pb-[7px] pt-3 text-[0.8125rem] font-medium text-ink-muted hover:text-ink"
          >
            <ShieldCheck className="h-[16px] w-[16px] text-ink-faint" strokeWidth={1.8} /> Platform admin
          </Link>
        )}
      </nav>
      <div className="border-t border-line px-5 py-3 text-[0.7188rem] text-ink-faint">
        <span className="block truncate font-medium text-ink-muted">{orgName}</span>
        <span className="mt-0.5 block italic">{SLOGAN}</span>
      </div>
    </aside>
  );
}

/** One nav item link — shared between pinned items, group children and bottom items. */
function ItemLink({
  item,
  active,
  count,
  label,
}: {
  item: NavItem;
  active: boolean;
  count: number;
  label: string;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className={cn(
        "group flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[0.8125rem] font-medium transition-colors",
        active ? "bg-brand-50 text-brand-800" : "text-ink-muted hover:bg-zinc-50 hover:text-ink",
      )}
    >
      <Icon
        className={cn(
          "h-[16px] w-[16px] shrink-0",
          active ? "text-brand-600" : "text-ink-faint group-hover:text-ink-muted",
        )}
        strokeWidth={1.8}
      />
      <span className="flex-1 truncate">{label}</span>
      {count > 0 && (
        <span className="rounded-full bg-brand-500 px-1.5 py-px text-[0.6562rem] font-semibold text-on-brand">
          {count}
        </span>
      )}
    </Link>
  );
}

// Mark Sparkles as used so tree-shaking doesn't surprise us if a future group wants it.
void Sparkles;

/** The EventureOS mascot (the early bird) — the whole bird, no tile. `size` is its height in px. */
export function Logo({ size = 26 }: { size?: number }) {
  const width = Math.round((size * 900) / 759);
  return (
    <Image
      src="/brand/mascot.png"
      width={width}
      height={size}
      alt=""
      aria-hidden="true"
      priority
      className="shrink-0 drop-shadow-[0_2px_4px_rgba(76,29,149,0.25)]"
    />
  );
}

/** The EventureOS slogan — shown only to the event business's own team, never to their clients. */
export const SLOGAN = "The early bird gets the booking.";

/**
 * The EventureOS wordmark. "Eventure" is an image; "OS" is painted in the workspace's accent colour (it follows the
 * colour picked in Appearance) through a mask of the original letters. `tone="light"` is for dark backgrounds.
 */
export function Wordmark({ height = 22, tone = "auto", className }: { height?: number; tone?: "auto" | "dark" | "light"; className?: string }) {
  const width = Math.round((height * 720) / 109);
  const img = (src: string, cls?: string) => (
    <Image src={src} width={width} height={height} alt="" aria-hidden="true" priority className={cn("block h-full w-full", cls)} />
  );
  const mask = "url(/brand/eventureos-wordmark-os-mask.png)";
  const os = tone === "light" ? "bg-brand-300" : "bg-brand-600";
  return (
    <span role="img" aria-label="EventureOS" className={cn("relative inline-block shrink-0", className)} style={{ width, height }}>
      {tone === "light" ? img("/brand/eventureos-wordmark-eventure-white.png")
        : tone === "dark" ? img("/brand/eventureos-wordmark-eventure.png")
          : <>{img("/brand/eventureos-wordmark-eventure.png", "dark:hidden")}{img("/brand/eventureos-wordmark-eventure-white.png", "hidden dark:block")}</>}
      <span aria-hidden="true" className={cn("absolute inset-0", os)}
        style={{ WebkitMaskImage: mask, maskImage: mask, WebkitMaskSize: "100% 100%", maskSize: "100% 100%", WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat" }} />
    </span>
  );
}
