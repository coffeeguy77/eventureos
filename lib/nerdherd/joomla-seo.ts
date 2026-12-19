/**
 * Search set-up for Joomla sites Web Culture has rebuilt, by domain: redirects from old addresses to the new pages, and the
 * small files search engines and AI assistants read (sitemap.xml, robots.txt, llms.txt). Sent to the site by the
 * "Apply search set-up" button on its Joomla card; sending again updates it.
 */
import { prothaisSeo } from "./joomla-content-prothais";

export type JoomlaSeoPack = { redirects: { from: string; to: string }[]; files: Record<string, string> };

const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function prothais(today: string): JoomlaSeoPack {
  const s = prothaisSeo;
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${s.pages
    .map((p) => `  <url><loc>${xml(s.site + (p.path === "/" ? "/" : p.path))}</loc><lastmod>${today}</lastmod><priority>${p.path === "/" ? "1.0" : p.path.startsWith("/services/") ? "0.8" : "0.6"}</priority></url>`)
    .join("\n")}\n</urlset>\n`;

  // Joomla's standard rules, plus the sitemap and a plain welcome for AI assistants' crawlers
  const robots = [
    "User-agent: *",
    ...["administrator", "api", "bin", "cache", "cli", "components", "includes", "installation", "language", "layouts", "libraries", "logs", "modules", "plugins", "tmp"].map((d) => `Disallow: /${d}/`),
    "",
    ...["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Google-Extended", "Applebot-Extended"].flatMap((a) => [`User-agent: ${a}`, "Allow: /", "Disallow: /administrator/", ""]),
    `Sitemap: ${s.site}/sitemap.xml`,
    "",
  ].join("\n");

  const price = (v: number | null) => (v === null ? "n/a" : `$${v}`);
  const llms = [
    "# Pro Thais Massage",
    "",
    "> Specialist Thai massage business at the Griffith shops in Canberra, Australia. Traditional Thai, remedial, deep tissue, aromatherapy, foot reflexology, full body and sports massage, using organic oils and traditional Thai techniques.",
    "",
    "- Address: 10A Barker Street, Griffith ACT 2603, Australia",
    `- Phone: ${s.phone}`,
    `- Email: ${s.email}`,
    `- Book online: ${s.book}`,
    "- Health fund rebates are available for remedial massage.",
    "- Bookings need at least 24 hours' notice.",
    "- Gift vouchers are sold by phone and are valid for 3 years.",
    "",
    "## Pages",
    "",
    ...s.pages.map((p) => `- [${p.name}](${s.site}${p.path === "/" ? "/" : p.path}): ${p.about}`),
    "",
    "## Prices (AUD)",
    "",
    "| Treatment | 30 min | 60 min | 90 min | 120 min |",
    "| --- | --- | --- | --- | --- |",
    ...s.prices.map((r) => `| ${r.name}${r.note ? ` (${r.note.toLowerCase()})` : ""} | ${r.p.map(price).join(" | ")} |`),
    "",
    "## Packages (AUD)",
    "",
    ...s.packs.map((k) => `- ${k.name}, $${k.price}: ${k.what}`),
    "",
  ].join("\n");

  return {
    redirects: [
      // old menu addresses that no longer answer
      { from: "/booking", to: s.book },
      { from: "/booking2", to: s.book },
      // the pages' own article names, in case anything links to them
      { from: "/services/deep-tissue-massage-canberra", to: "/services/deep-tissue-massage" },
      { from: "/services/traditional-thai-massage-canberra", to: "/services/thai-massage-canberra" },
      { from: "/pro-thais-thai-massage-price-list", to: "/thai-massage-price-list" },
      { from: "/book-a-massage", to: "/contact-us" },
      { from: "/massage-services-canberra", to: "/services" },
      { from: "/pro-thais-massage-gallery", to: "/" },
      ...EXTRA_REDIRECTS,
    ],
    files: { "sitemap.xml": sitemap, "robots.txt": robots, "llms.txt": llms },
  };
}

/** Addresses the site itself recorded as not found, pointed at their new pages (filled in after reading the site's list). */
const EXTRA_REDIRECTS: { from: string; to: string }[] = [];

const PACKS: Record<string, (today: string) => JoomlaSeoPack> = { "thaimassagecanberra.com.au": prothais };
export const joomlaSeoFor = (domain: string, today = new Date().toISOString().slice(0, 10)) => PACKS[domain.toLowerCase().replace(/^www\./, "")]?.(today) ?? null;
export const hasJoomlaSeo = (domain: string) => domain.toLowerCase().replace(/^www\./, "") in PACKS;
