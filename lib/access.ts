import type { OrgRole } from "@/lib/types";

/**
 * What each role may open in the business app. The database enforces the real limits (row-level security);
 * this keeps the menus and pages consistent with them.
 *  - owner / admin / manager: everything
 *  - sales: enquiries, clients, events, quotes, calendar — no invoices, payments, reports or settings
 *  - staff (field staff): only My jobs
 */
const SALES_BLOCKED = ["/marketing", "/invoices", "/payments", "/reports", "/settings", "/wages", "/roster", "/website", "/learn", "/franchise", "/pricing", "/accounts", "/printing", "/hosting"];
const STAFF_ALLOWED = ["/my-jobs", "/my-signature", "/my-security", "/screens"];

const under = (path: string, base: string) => path === base || path.startsWith(base + "/");

/**
 * Apps an outside advisor (e.g. a business broker) can be given. Each one is opened to advisors in the database
 * (see migration 0155) — an app not listed here can't be ticked for an advisor, because the database would still
 * keep them out of it. Add an app here only together with its database rules.
 */
export const ADVISOR_SECTIONS = ["/business-sale"];
/** Pages an advisor always has: their own sign-in security and profile. Never the dashboard, alerts or other apps. */
const ADVISOR_ALWAYS = ["/my-security", "/profile"];
export const isAdvisor = (role: OrgRole) => role === "advisor";
/** An advisor's ticked apps that advisors can actually have. */
export const advisorSections = (access?: string[] | null) => (access ?? []).filter((x) => ADVISOR_SECTIONS.includes(x));

export function isFieldStaff(role: OrgRole) { return role === "staff"; }

/**
 * Back-end sections a person can be limited to (Settings → Team). Someone with a list only sees those sections
 * (plus the dashboard and their own profile); no list = everything their role allows.
 */
export const SECTIONS: { key: string; label: string; group: string }[] = [
  { key: "/enquiries", label: "Enquiries", group: "Sales" }, { key: "/crm", label: "CRM", group: "Sales" }, { key: "/quotes", label: "Quotes", group: "Sales" },
  { key: "/clients", label: "Clients", group: "Sales" }, { key: "/tasks", label: "To-do", group: "Sales" },
  { key: "/events", label: "Events", group: "Operations" }, { key: "/cart-club", label: "Cart Club", group: "Operations" }, { key: "/test-tag", label: "Test & Tag", group: "Operations" }, { key: "/calendar", label: "Calendar", group: "Operations" }, { key: "/rentals", label: "Hire", group: "Operations" },
  { key: "/kitchen", label: "Kitchen", group: "Operations" }, { key: "/bookings", label: "Bookings", group: "Operations" }, { key: "/wages", label: "Wages", group: "Operations" }, { key: "/roster", label: "Café roster", group: "Operations" }, { key: "/printing", label: "Printing", group: "Operations" }, { key: "/machines", label: "Coffee machines", group: "Operations" }, { key: "/roastery", label: "Roastery", group: "Operations" },
  { key: "/accounts", label: "Accounts (money owing)", group: "Money" }, { key: "/invoices", label: "Invoices", group: "Money" }, { key: "/payments", label: "Payments", group: "Money" },
  { key: "/nerd-herd", label: "Nerd Herd (tickets & websites)", group: "Operations" },
  { key: "/marketing", label: "Marketing (Google Ads & reports)", group: "Operations" },
  { key: "/loans", label: "Loan files", group: "Sales" },
  { key: "/business-sale", label: "Business Sales", group: "Money" },
  { key: "/pricing", label: "Pricing", group: "Money" }, { key: "/hosting", label: "Hosting", group: "Money" }, { key: "/reports", label: "Reports", group: "Money" },
  { key: "/store", label: "Shop", group: "Selling online" }, { key: "/wholesale", label: "Wholesale", group: "Selling online" }, { key: "/gift-cards", label: "Gift card accounts", group: "Selling online" }, { key: "/offers", label: "Offers", group: "Selling online" },
  { key: "/learn", label: "Learn", group: "Selling online" }, { key: "/website", label: "Website", group: "Selling online" }, { key: "/franchise", label: "Franchise", group: "Selling online" },
  { key: "/portal", label: "Customer Portal", group: "Selling online" }, { key: "/settings", label: "Settings", group: "Admin" },
];
/** Ready-made sets of sections for common jobs. */
export const ACCESS_PRESETS: { key: string; label: string; sections: string[] }[] = [
  { key: "accounts", label: "Accounts", sections: ["/accounts", "/invoices", "/payments", "/clients"] },
  { key: "sales", label: "Sales", sections: ["/enquiries", "/crm", "/quotes", "/clients", "/calendar", "/tasks"] },
  { key: "operations", label: "Operations", sections: ["/events", "/calendar", "/rentals", "/kitchen", "/wages", "/roster", "/tasks"] },
  { key: "web_designer", label: "Web designer", sections: ["/nerd-herd", "/quotes", "/invoices", "/clients", "/tasks", "/calendar"] },
  { key: "business_broker", label: "Business broker", sections: ["/business-sale"] },
];
const ALWAYS = ["/dashboard", "/my-signature", "/my-security", "/my-bonuses", "/notifications", "/profile"];
const SECTION_KEYS = new Set(SECTIONS.map((x) => x.key));
export const cleanAccess = (raw: unknown): string[] | null => {
  if (!Array.isArray(raw)) return null;
  const list = [...new Set(raw.filter((x): x is string => typeof x === "string" && SECTION_KEYS.has(x)))];
  return list.length ? list : null;
};

export function canOpen(role: OrgRole, path: string, access?: string[] | null): boolean {
  if (role === "advisor") return ADVISOR_ALWAYS.some((b) => under(path, b)) || advisorSections(access).some((b) => under(path, b));
  if (role === "staff") return STAFF_ALLOWED.some((b) => under(path, b));
  if (role === "sales" && SALES_BLOCKED.some((b) => under(path, b))) return false;
  // owners always see everything; anyone else with a section list sees only those sections (and the dashboard)
  if (role !== "owner" && access?.length) return ALWAYS.some((b) => under(path, b)) || access.some((b) => under(path, b));
  return true;
}

export function homeFor(role: OrgRole, access?: string[] | null) {
  if (role === "advisor") return advisorSections(access)[0] ?? "/my-security";
  return role === "staff" ? "/my-jobs" : "/dashboard";
}

export const ROLE_SUMMARY: Record<Exclude<OrgRole, "customer">, string> = {
  owner: "Everything, including billing and the team.",
  admin: "Everything, including settings and the team.",
  manager: "Everything day to day: enquiries, quotes, events, invoices and payments.",
  sales: "Enquiries, clients, events and quotes. No invoices, payments, reports or settings.",
  staff: "Only the jobs they're rostered on. Never sees prices or invoices.",
  advisor: "An outside adviser, such as a business broker. Only the apps you tick — the database keeps them out of everything else.",
};

/** The sections this business actually has: drops apps it hasn't got (pass a path → allowed check) and Events if it doesn't run events. */
export function businessSections(hasPath: (path: string) => boolean, usesEvents: boolean) {
  return SECTIONS.filter((x) => (x.key !== "/events" || usesEvents) && hasPath(x.key));
}
