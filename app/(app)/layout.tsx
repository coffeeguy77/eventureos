import { readHosting } from "@/lib/hosting/core";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getContext, requireOrg, isSuperAdmin } from "@/lib/context";
import { canOpen, homeFor } from "@/lib/access";
import { SupportBanner } from "@/components/shell/support-banner";
import { Sidebar } from "@/components/shell/sidebar";
import { MobileTabBar } from "@/components/shell/mobile-nav";
import { Topbar } from "@/components/shell/topbar";
import { PrefsSync } from "@/components/shell/personalise";
import { readSite } from "@/lib/site/site";
import { APPS, appAllowed, appForPath } from "@/lib/apps";
import { hireOn, orgAppAccess } from "@/lib/apps-server";

/** The business's square icon (Settings → Branding → App icon & favicon), if it has one. */
const appIcon = (settings: unknown): string | null => {
  const v = (settings as { app_icon?: unknown } | null)?.app_icon;
  return typeof v === "string" && /^https:\/\//.test(v) ? v : null;
};

/** The browser tab shows the current business's icon (the EventureOS bird when it has none). */
export async function generateMetadata(): Promise<import("next").Metadata> {
  try {
    const { current } = await getContext();
    const icon = appIcon(current?.organisation?.settings);
    return icon ? { icons: { icon, apple: icon } } : {};
  } catch { return {}; }
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { supabase, org, realProfile: profile, memberships, isSupportSession, current, role, access: sections } = await requireOrg();
  const path = (await headers()).get("x-pathname") ?? "";
  if (path && !canOpen(role, path, sections)) redirect(homeFor(role, sections));
  // apps EventureOS hasn't given this business are hidden and locked (both lookups at once)
  const endOfToday = new Date(Date.now() + 86_400_000).toISOString();
  const [admin, access, notif, unread, openEnquiries, dueTasks] = await Promise.all([isSuperAdmin(), orgAppAccess(org.id),
    supabase
      .from("notifications")
      .select("id, title, body, link, created_at, read_at, type")
      .eq("organisation_id", org.id)
      .order("created_at", { ascending: false })
      .limit(15),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("organisation_id", org.id)
      .is("read_at", null),
    supabase
      .from("enquiries")
      .select("id", { count: "exact", head: true })
      .eq("organisation_id", org.id)
      .in("status", ["new", "needs_review"]),
    // To-do badge: open tasks due by tomorrow (overdue included)
    supabase.from("tasks").select("id", { count: "exact", head: true }).eq("organisation_id", org.id).neq("status", "done").lte("due_at", endOfToday),
  ]);
  const app = path ? appForPath(path) : null;
  if (app && !appAllowed(access, app)) redirect(`/settings/apps?locked=${app}`);
  const flags = {
    franchise: appAllowed(access, "franchise") && readSite((org as unknown as { settings: unknown }).settings).pages.some((p) => p.layout === "franchise" || p.form === "franchise"),
    hire: hireOn(access, org.settings),
    // apps this business doesn't have — and Events when it doesn't run events (Settings → Enquiries)
    locked: [...APPS.filter((a) => !appAllowed(access, a.key)).flatMap((a) => a.paths), ...(((org.settings ?? {}) as { uses_events?: unknown }).uses_events === false ? ["/events", "/cart-club"] : [])],
    sections,
    labels: { "/hosting": readHosting(org.settings).menuLabel },
  };
  if (notif.error) throw new Error(`Could not load notifications: ${notif.error.message}`);

  // the other businesses this person works in: a dot when something's new there (unread notifications or new enquiries)
  const others = memberships.filter((m) => m.organisation.id !== org.id).map((m) => m.organisation.id);
  const fresh = new Set<string>();
  if (others.length) {
    const [n, e] = await Promise.all([
      supabase.from("notifications").select("organisation_id").in("organisation_id", others).is("read_at", null).limit(500),
      supabase.from("enquiries").select("organisation_id").in("organisation_id", others).in("status", ["new", "needs_review"]).limit(500),
    ]);
    for (const r of [...(n.data ?? []), ...(e.data ?? [])] as { organisation_id: string }[]) fresh.add(r.organisation_id);
  }
  const orgList = memberships.map((m) => ({ id: m.organisation.id, name: m.organisation.name, role: m.role, logo: appIcon(m.organisation.settings) ?? m.organisation.logo_url ?? null, icon: !!appIcon(m.organisation.settings), colour: m.organisation.brand_colour ?? null, fresh: fresh.has(m.organisation.id) }));

  return (
    <div className="min-h-screen">
      <PrefsSync saved={(profile as { ui_prefs?: unknown }).ui_prefs ?? null} />
      {isSupportSession && <SupportBanner orgId={org.id} orgName={org.name} expiresAt={current?.expires_at} />}
      {/* Printing (run sheets, kitchen lists): only the page itself */}
      <div className="print:hidden"><Sidebar orgName={org.name} counts={{ enquiries: openEnquiries.count ?? 0, todo: dueTasks.count ?? 0 }} isSuperAdmin={admin} role={role} flags={flags} orgs={orgList} currentOrgId={org.id} /></div>
      <div className="app-column lg:pl-[232px] print:!pl-0">
        <div className="print:hidden"><Topbar
          role={role}
          user={{ name: profile.full_name ?? profile.email, email: profile.email }}
          orgs={orgList}
          currentOrgId={org.id}
          notifications={notif.data ?? []}
          unread={unread.count ?? 0}
        /></div>
        <main className="mx-auto max-w-[var(--page-max)] px-4 pb-[calc(env(safe-area-inset-bottom)+6rem)] pt-5 sm:px-6 lg:px-8 lg:py-8 print:max-w-none print:p-0">{children}</main>
      </div>
      <div className="print:hidden"><MobileTabBar
        role={role}
        enquiries={openEnquiries.count ?? 0}
        isSuperAdmin={admin}
        flags={flags}
        orgs={orgList}
        currentOrgId={org.id}
        user={{ name: profile.full_name ?? profile.email, email: profile.email }}
      /></div>
    </div>
  );
}
