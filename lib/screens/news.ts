/**
 * Local news fetcher for the screen bottom band. Pulls an RSS or Atom feed, extracts the top
 * headlines, caches for 10 minutes so hundreds of 7-second polls don't hammer the source.
 *
 * Returns null on error — the viewer just hides the news half of the band rather than showing
 * a loud failure.
 */

export interface NewsItem {
  title: string;
  source: string;
  url: string;
  published_at: string | null;
}

export interface NewsResult {
  source_label: string;
  items: NewsItem[];
  fetched_at: string;
}

type CacheEntry = { at: number; v: NewsResult | null };
const CACHE = new Map<string, CacheEntry>();
const TTL_MS = 10 * 60 * 1000;
const MAX_ITEMS = 10;

/**
 * Canonical preset list — Canberra-local news + national headlines. The admin UI uses these
 * as a dropdown; the user can also paste a custom RSS URL.
 */
export const NEWS_PRESETS: { value: string; label: string; url: string }[] = [
  { value: "abc_canberra", label: "ABC News — Canberra", url: "https://www.abc.net.au/news/feed/52498/rss.xml" },
  { value: "abc_national", label: "ABC News — Top stories", url: "https://www.abc.net.au/news/feed/45910/rss.xml" },
  { value: "abc_business", label: "ABC News — Business", url: "https://www.abc.net.au/news/feed/51892/rss.xml" },
  { value: "riotact", label: "Riotact — Canberra", url: "https://the-riotact.com/feed" },
  { value: "bom_act", label: "BOM — ACT warnings", url: "http://www.bom.gov.au/fwo/IDZ00054.warnings_act.xml" },
];

export function presetToUrl(preset: string): string | null {
  const row = NEWS_PRESETS.find((p) => p.value === preset);
  return row ? row.url : null;
}

export function presetToLabel(preset: string): string {
  const row = NEWS_PRESETS.find((p) => p.value === preset);
  return row ? row.label : "News";
}

/** Rough-and-ready strip of HTML entities and tags for a plain headline string. */
function stripXml(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Pull the inside of a single element `<tag>…</tag>` from a block of RSS. */
function pickTag(block: string, tag: string): string | null {
  const m = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "i"));
  return m ? stripXml(m[1]) : null;
}

/** Pull an attribute off an element, e.g. href from <link href="…"/> in Atom. */
function pickAttr(block: string, tag: string, attr: string): string | null {
  const m = block.match(new RegExp(`<${tag}[^>]*\\s${attr}="([^"]+)"`, "i"));
  return m ? m[1] : null;
}

/**
 * Parse RSS 2.0 or Atom 1.0 feeds. Handles both common shapes without pulling in a dependency.
 * For Atom, uses <entry> blocks and <link href="…"/>.
 */
function parseFeed(xml: string, sourceLabel: string): NewsItem[] {
  const out: NewsItem[] = [];
  // RSS 2.0 items
  const itemRe = /<item\b[\s\S]*?<\/item>/gi;
  let match: RegExpExecArray | null;
  while ((match = itemRe.exec(xml))) {
    const block = match[0];
    const title = pickTag(block, "title");
    if (!title) continue;
    const link = pickTag(block, "link") ?? "";
    const pub = pickTag(block, "pubDate") ?? pickTag(block, "dc:date");
    out.push({
      title: title.slice(0, 180),
      url: link.slice(0, 2048),
      source: sourceLabel,
      published_at: pub,
    });
    if (out.length >= MAX_ITEMS) return out;
  }
  if (out.length > 0) return out;

  // Atom entries
  const entryRe = /<entry\b[\s\S]*?<\/entry>/gi;
  while ((match = entryRe.exec(xml))) {
    const block = match[0];
    const title = pickTag(block, "title");
    if (!title) continue;
    const href = pickAttr(block, "link", "href") ?? pickTag(block, "link") ?? "";
    const pub = pickTag(block, "updated") ?? pickTag(block, "published");
    out.push({
      title: title.slice(0, 180),
      url: href.slice(0, 2048),
      source: sourceLabel,
      published_at: pub,
    });
    if (out.length >= MAX_ITEMS) return out;
  }
  return out;
}

export async function fetchNews(feedUrl: string | null, sourceLabel: string): Promise<NewsResult | null> {
  if (!feedUrl) return null;
  const url = feedUrl.trim();
  if (!/^https?:\/\//i.test(url)) return null;

  const now = Date.now();
  const hit = CACHE.get(url);
  if (hit && now - hit.at < TTL_MS) return hit.v;

  try {
    const r = await fetch(url, {
      signal: AbortSignal.timeout(6000),
      headers: {
        // ABC and some sites return 403 to default fetch UA; a realistic one gets through.
        "User-Agent": "Mozilla/5.0 (compatible; EventureOS-Screens/1.0; +https://eventureos.com.au)",
        "Accept": "application/rss+xml, application/atom+xml, application/xml;q=0.9, */*;q=0.8",
      },
    });
    if (!r.ok) {
      CACHE.set(url, { at: now, v: null });
      return null;
    }
    const xml = await r.text();
    const items = parseFeed(xml, sourceLabel);
    if (items.length === 0) {
      CACHE.set(url, { at: now, v: null });
      return null;
    }
    const result: NewsResult = {
      source_label: sourceLabel,
      items,
      fetched_at: new Date().toISOString(),
    };
    CACHE.set(url, { at: now, v: result });
    return result;
  } catch {
    CACHE.set(url, { at: now, v: null });
    return null;
  }
}

/** Fetch news using the stored preset + custom URL on a screen, respecting the preset dropdown. */
export async function fetchScreenNews(
  bandNewsSource: string | null,
  bandNewsCustomUrl: string | null,
): Promise<NewsResult | null> {
  if (!bandNewsSource) return null;
  if (bandNewsSource === "custom") {
    return fetchNews(bandNewsCustomUrl, "Local news");
  }
  const url = presetToUrl(bandNewsSource);
  if (!url) return null;
  return fetchNews(url, presetToLabel(bandNewsSource));
}
