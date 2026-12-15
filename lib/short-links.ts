/**
 * Short business addresses: eventureos.com.au/<business> opens that business's classes page.
 * Every top-level folder in app/ is a real route and is never treated as a business (a test checks this list).
 */
export const RESERVED = [
  "admin", "api", "auth", "book", "cafe", "crew", "hire", "jobs", "meet", "onboarding", "ticket", "p", "pay", "q", "shop", "suspended",
  "login", "signup",
  "bookings", "calendar", "clients", "crm", "dashboard", "enquiries", "events", "history", "invoices", "kitchen", "my-jobs", "my-signature", "my-security", "offers",
  "order", "payments", "portal", "quotes", "reports", "settings", "store", "tasks", "wages", "website", "wholesale", "xero-quotes", "rentals", "franchise", "apps", "pricing", "accounts", "printing", "machines", "roastery", "hosting", "nerd-herd", "my-bonuses", "roster", "cart-club", "club", "test-tag", "tag",
  "print", "academy", "learn", "site", "classes", "privacy", "terms", "business-sale", "loans", "marketing", "broker", "apply", "for-sale", "marketing-report", "unsubscribe", "screens", "santa", "gift-cards", "giftcard",
  "robots.txt", "sitemap.xml", "manifest.webmanifest", "favicon.ico", "embed.js", "downloads", "fonts", "media",
];

/** A path like "/beanculture" that could be a business's short address. */
export function isShortLink(path: string) {
  // /<business>, and a wholesale customer's friendly address: /<business>/<customer> or /<business>/wholesale/<customer>
  const m = path.match(/^\/([a-z0-9-]{2,80})(?:\/wholesale)?(?:\/([a-z0-9-]{2,60}))?\/?$/);
  return !!m && !RESERVED.includes(m[1]);
}
