/**
 * The EventureOS app catalogue: the core every business gets, and the apps that are switched on per business by the
 * platform owner (Platform admin → Clients). One list drives the menus, page locks, the admin ticks, the client's
 * Settings → Apps screen and the public /apps page — so they never disagree.
 */

export const APP_KEYS = ["rentals", "bookings", "learn", "store", "offers", "wholesale", "kitchen", "wages", "website", "franchise", "pricing", "printing", "machines", "roastery", "hosting", "nerdherd", "loans", "sales", "marketing"] as const;
export type AppKey = (typeof APP_KEYS)[number];
export type AppIcon = "tent" | "ticket" | "graduation" | "coffee" | "percent" | "truck" | "chef" | "wallet" | "monitor" | "handshake" | "tag" | "printer" | "server" | "headset" | "wrench" | "flame" | "landmark" | "store" | "megaphone";

export interface AppInfo {
  key: AppKey;
  name: string;
  /** back-end pages that belong to the app */
  paths: string[];
  icon: AppIcon;
  tagline: string;
  description: string;
  features: string[];
  /** the kinds of business it suits */
  for: string;
}

export const APPS: AppInfo[] = [
  {
    key: "rentals", name: "Hire", paths: ["/rentals"], icon: "tent",
    tagline: "Hire out equipment without double-booking it.",
    description: "Your items, stock and rates, with every booking checked live against what's free, including turnaround time between hires.",
    features: [
      "Cheapest rate mix worked out for any hire length (half day, day, week)",
      "Live stock checks, with who has it, when it's free and what to send instead",
      "Packages and items that go together, added for you",
      "Today board: going out, coming back, overdue",
      "Pick lists, delivery dockets, return counts and bonds",
      "Use and earnings per item, so you know what to buy more of",
    ],
    for: "Event hire, party hire, AV, marquees, coffee carts",
  },
  {
    key: "bookings", name: "Classes & courses", paths: ["/bookings"], icon: "ticket",
    tagline: "Sell seats in classes, workshops and courses.",
    description: "Courses and sessions people book and pay for online, with waitlists, gift vouchers, certificates and agency billing.",
    features: [
      "Online booking and card payment for every session",
      "Waitlists that fill themselves when seats free up",
      "Gift vouchers and promo codes",
      "Certificates issued when students finish",
      "Agencies and case managers billed by invoice",
      "Sessions blocked on your calendar when they're full",
    ],
    for: "Training schools, workshops, tastings, experiences",
  },
  {
    key: "learn", name: "Academy", paths: ["/learn"], icon: "graduation",
    tagline: "An online learning app with your name on it.",
    description: "Levels, lessons, quizzes, badges and challenges that students work through on their phone, with an AI coach.",
    features: [
      "Levels, modules and lessons with quizzes",
      "Badges and challenges to keep students going",
      "AI coach and photo feedback",
      "Paid or free access, and venue bookings",
    ],
    for: "Trainers and schools who teach a skill",
  },
  {
    key: "store", name: "Shop", paths: ["/store"], icon: "coffee",
    tagline: "Sell online: products, subscriptions and gift cards.",
    description: "An online shop on your own website, with customer accounts, shipping and subscriptions built in.",
    features: [
      "Products with options and stock",
      "Subscriptions and gift cards",
      "Coupons and website banners",
      "Parcels and shipping",
      "Customer accounts and order history",
    ],
    for: "Anyone with products to sell",
  },
  {
    key: "offers", name: "Offers", paths: ["/offers"], icon: "percent",
    tagline: "Promo codes you can share anywhere.",
    description: "Promo codes for classes, gift certificates and the shop, with a share link, a printable QR poster and a website ribbon.",
    features: ["Promo codes for classes, gift certificates and the shop", "Share links and QR posters", "A ribbon across your website"],
    for: "Businesses running promotions",
  },
  {
    key: "wholesale", name: "Wholesale", paths: ["/wholesale"], icon: "truck",
    tagline: "Take and deliver trade orders.",
    description: "Wholesale customers order from their own link at their own prices. You get packing run sheets and invoices.",
    features: ["Ordering link for each customer", "Price groups and minimum orders", "Delivery run sheets", "Orders imported from email (e.g. Ordermentum)"],
    for: "Producers supplying cafés, offices and venues",
  },
  {
    key: "kitchen", name: "Kitchen", paths: ["/kitchen"], icon: "chef",
    tagline: "From catering orders to a prep list.",
    description: "A run sheet for each day, what to make, and the order list for your suppliers, worked out from upcoming catering and your recipes.",
    features: ["Daily kitchen run sheets", "Recipes with ingredients and nutrition", "Supplier order lists", "Food labels"],
    for: "Caterers and event kitchens",
  },
  {
    key: "wages", name: "Wages", paths: ["/wages", "/roster"], icon: "wallet",
    tagline: "Staff hours and pay, without the spreadsheet.",
    description: "Shifts from your events and roster, extra hours staff add on the day, and what's owed to each person.",
    features: ["Shifts and rosters", "Extra hours for approval", "What's owed and what's paid", "Staff see their own pay"],
    for: "Teams paid by the shift",
  },
  {
    key: "website", name: "Website", paths: ["/website"], icon: "monitor",
    tagline: "Your website, joined to everything else.",
    description: "Pages, menus and SEO on your own domain, with booking, hire, shop and enquiry forms built in.",
    features: ["Pages and menus you edit yourself", "Your own domain", "SEO redirects that keep your Google rankings", "Booking, hire and shop pages built in"],
    for: "Businesses that want one system for site and bookings",
  },
  {
    key: "pricing", name: "Pricing", paths: ["/pricing"], icon: "tag",
    tagline: "Catch price creep before it costs you.",
    description: "Supplier invoices read straight from your email, every line's price tracked over time, and the cheapest supplier for each product when you order.",
    features: ["Invoices read from Gmail automatically", "Price rises and incorrect invoices flagged", "Price history for every product", "Compare suppliers before you order"],
    for: "Anyone buying stock from several suppliers",
  },
  {
    key: "printing", name: "Printing", paths: ["/printing"], icon: "printer",
    tagline: "Print jobs quoted, artwork collected, invoiced.",
    description: "Customers upload their artwork on your website, you quote by the lineal metre with setup and cutting, and turn the job into an invoice.",
    features: ["Artwork uploads from your website", "Quotes priced by the lineal metre", "Customers approve online", "One click to invoice"],
    for: "Sign, banner and sticker printers",
  },
  {
    key: "hosting", name: "Hosting", paths: ["/hosting"], icon: "server",
    tagline: "Hosting clients who pay — or get a reminder.",
    description: "Your WHM and SiteGround hosting accounts matched to their invoices, with overdue notices, suspension when it's earned and automatic switch-back-on when they pay.",
    features: ["Accounts synced from WHM", "Matched to invoices by reference", "Notices from your own templates", "Suspend and unsuspend (dry run first)"],
    for: "Web designers and agencies hosting client sites",
  },
  {
    key: "nerdherd", name: "Nerd Herd", paths: ["/nerd-herd"], icon: "headset",
    tagline: "The IT help desk for web agencies.",
    description: "Support tickets from email and your clients' portal, maintenance plans that bill first and open the job when paid, and every client's websites, hosting, plans and payment record on one page.",
    features: [
      "Tickets from your support inbox, the client portal or a phone call",
      "Maintenance plans: invoice raised, job opened, work starts when it's paid",
      "Maintenance checklists and a history of what was done on each site",
      "Every client's websites, hosting, Ads and maintenance plans in one place",
      "Who owes what, and how reliably each client pays",
      "Clients see their tickets, sites and invoices in their portal",
    ],
    for: "Web designers, agencies and IT support businesses",
  },
  {
    key: "marketing", name: "Marketing", paths: ["/marketing"], icon: "megaphone",
    tagline: "Your clients' Google Ads, run by AI — and the reports that prove it.",
    description: "Connect your Google Ads manager account, GA4 and Search Console. Every day the AI reviews each client's campaigns and adjusts keywords, bids and budgets within the limits you set, logs why, and lets you undo any change. Monthly reports with plain-English commentary go to clients.",
    features: [
      "Google Ads, GA4 and Search Console figures for every client, daily",
      "AI changes within hard limits: monthly cap, small steps, never creates or switches on anything",
      "Every change logged with its reason, and one-click undo",
      "Monthly white-labelled reports with commentary, shared by private link",
    ],
    for: "Web and digital marketing agencies",
  },
  {
    key: "loans", name: "Loan files", paths: ["/loans"], icon: "landmark",
    tagline: "Loan applications your clients fill in while you watch.",
    description: "Send a client a private link: they fill in their application and send their documents — upload, forward by email, pick from Gmail or pull straight from Xero — and you see every answer as they type it, so you can start work and help when they're stuck.",
    features: [
      "One link per client, saves as they type — stop and come back any time",
      "Watch live: what they're on now, every answer as it changes",
      "Message each other on the form when they get stuck",
      "Document checklist per applicant, with re-request and 'doesn't apply'",
      "Xero: profit and loss and balance sheet pulled for the last two years",
      "Gmail: finds tax notices, statements and rates notices — they choose what to share",
      "Your Credit Guide and privacy consent ticked before they send",
    ],
    for: "Mortgage and finance brokers",
  },
  {
    key: "sales", name: "Business Sales", paths: ["/business-sale"], icon: "store",
    tagline: "Get your business — or one part of it — ready to sell.",
    description: "Show a buyer what the business really makes: a year of Square sales by location, day and item, the standard crew it takes to run, its actual suppliers from Xero, and a monthly profit and loss — for the whole business or just one division.",
    features: [
      "Square sales for the last 12 months (or any period), by location, category, weekday and best sellers",
      "Sell the whole business or a division: choose its locations and leave out categories that aren't part of the sale",
      "Standard crew: e.g. Chef $85K a year, 2 baristas at $35/hr × 7-hour shifts, with super",
      "Expenses from your actual Xero suppliers (all or a share), plus anything typed in",
      "Monthly P&L chart, margins and average sale",
    ],
    for: "Café, hospitality and retail owners selling a business",
  },
  {
    key: "machines", name: "Coffee machines", paths: ["/machines"], icon: "wrench",
    tagline: "Sell coffee machines and run your service callouts.",
    description: "Machines for sale with a chooser that matches customers to the right one, a repairs page with an enquiry form, service jobs priced by callout and hourly rate, and quick invoices from your price list.",
    features: [
      "Machine chooser on your website: coffees a day, milk, water, budget",
      "Repairs page with an enquiry form, and the brands you don't service made clear",
      "Service jobs: callout and first hour, then hourly, parts from your price list",
      "Quick sale: choose or add the client, tap items, draft invoice",
      "Invoices go to Xero line by line",
    ],
    for: "Coffee machine dealers, agents and technicians",
  },
  {
    key: "roastery", name: "Roastery", paths: ["/roastery"], icon: "flame",
    tagline: "Green coffee stock, roast log and yield.",
    description: "Green coffee in and out with what it's worth, every roast logged (or imported from the roast recorder), the weight each coffee loses, and the green you need for the roasted coffee you have to make.",
    features: [
      "Green stock on hand and its value at average cost",
      "Roasts take their green off stock",
      "Weight loss and yield per coffee from weighed batches",
      "Green planner: roasted kilos needed → green to load, in batches",
      "Roast log with first crack, drop, DTR and cup scores",
      "Import from the W45A roast recorder",
    ],
    for: "Coffee roasters",
  },
  {
    key: "franchise", name: "Franchise", paths: ["/franchise"], icon: "handshake",
    tagline: "Win and onboard franchisees and licensees.",
    description: "A franchise page that sells the opportunity, and a pipeline from enquiry to approved application.",
    features: ["Franchise landing page", "Application form you can edit", "Pipeline from enquiry to approval"],
    for: "Brands licensing their name",
  },
];

/** What every business gets. */
export const CORE: { name: string; text: string }[] = [
  { name: "Enquiries", text: "Website forms and Gmail in one inbox, sorted by AI." },
  { name: "Clients & CRM", text: "Every client's history, jobs, emails and money." },
  { name: "Quotes", text: "Price lists and rules, accepted online." },
  { name: "Events & calendar", text: "Jobs, rosters and Google Calendar." },
  { name: "Invoices & payments", text: "Card payments with Stripe, synced to Xero." },
  { name: "Customer portal", text: "Clients see quotes, invoices and receipts." },
  { name: "To-do & reports", text: "What needs doing, and how the business is going." },
];

export const isAppKey = (k: unknown): k is AppKey => typeof k === "string" && (APP_KEYS as readonly string[]).includes(k);
export const appInfo = (k: AppKey) => APPS.find((a) => a.key === k)!;

/**
 * null = every app except the ones only given on request (businesses set up before app access existed);
 * otherwise exactly these apps.
 */
export type AppAccess = Set<AppKey> | null;
/** Apps a business only gets when EventureOS gives them (never by default, even with no app list). */
export const ON_REQUEST: AppKey[] = ["hosting", "nerdherd", "loans", "sales", "marketing"];
/**
 * `off` = apps the business has switched off for itself (Settings → Apps, kept in settings.apps_off). They're taken
 * out of whatever EventureOS gave it, so the menus hide them and their pages are closed.
 */
export function readAppAccess(raw: unknown, off?: unknown): AppAccess {
  const hidden = readAppsOff(off);
  if (!Array.isArray(raw)) {
    if (!hidden.length) return null;
    // no app list (an older business): everything that isn't on request, minus what it switched off
    const s = new Set(APP_KEYS.filter((k) => !ON_REQUEST.includes(k) && !hidden.includes(k))) as Set<AppKey> & { byDefault?: boolean };
    s.byDefault = true;
    return s;
  }
  return new Set(raw.filter(isAppKey).filter((k) => !hidden.includes(k)));
}
/** The apps a business switched off itself. Takes the list, or the whole settings object. */
export function readAppsOff(raw: unknown): AppKey[] {
  const list = Array.isArray(raw) ? raw : raw && typeof raw === "object" ? (raw as { apps_off?: unknown }).apps_off : null;
  return Array.isArray(list) ? [...new Set(list.filter(isAppKey))] : [];
}
/** Switch one app off or back on in the list a business keeps. */
export function toggleAppOff(off: AppKey[], key: AppKey, on: boolean): AppKey[] {
  const rest = off.filter((k) => k !== key);
  return on ? rest : [...rest, key];
}
export const appAllowed = (access: AppAccess, k: AppKey) => (access === null ? !ON_REQUEST.includes(k) : access.has(k));

/** The app a back-end page belongs to (null = core). */
export function appForPath(path: string): AppKey | null {
  for (const a of APPS) if (a.paths.some((p) => path === p || path.startsWith(p + "/"))) return a.key;
  return null;
}

export const PLAN_KEYS = ["trial", "starter", "growth", "scale"] as const;
export type PlanKey = (typeof PLAN_KEYS)[number];
export const PLAN_NAMES: Record<PlanKey, string> = { trial: "Trial", starter: "Starter", growth: "Growth", scale: "Scale" };

/** Which apps each plan includes (set in Platform admin → Plans). Until it's set, every plan includes every app. */
export function readPlanApps(raw: unknown): Record<PlanKey, AppKey[]> {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out = {} as Record<PlanKey, AppKey[]>;
  for (const p of PLAN_KEYS) out[p] = Array.isArray(o[p]) ? (o[p] as unknown[]).filter(isAppKey) : [...APP_KEYS];
  return out;
}

export function cleanAppList(raw: unknown): AppKey[] {
  return Array.isArray(raw) ? [...new Set(raw.filter(isAppKey))] : [];
}
