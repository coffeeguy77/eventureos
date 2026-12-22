// Site notices — shared types and helpers for the scheduled announcement bar.
// Kept free of server-only imports so both the page (server) and the editor (client) can use it.
// The connector calls themselves live in the server action (app/(app)/nerd-herd/notices/actions.ts).

export const NOTICES_MIN = "1.6.0";

export type NoticeStyle = "navy" | "gold" | "red" | "green" | "light";

export type Notice = {
  id: string;
  enabled: boolean;
  title: string;
  body: string;
  start: string; // YYYY-MM-DD, or "" for no start bound
  end: string; // YYYY-MM-DD, or "" for no end bound
  style: NoticeStyle;
  link_text: string;
  link_url: string;
  dismissible: boolean;
};

export type NoticePreset = {
  key: string;
  label: string;
  title: string;
  body: string;
  style: NoticeStyle;
  month: number; // 1-12
  day: number; // 1-31
  lead: number; // days before the date to start showing
  trail: number; // days after the date to keep showing
  solemn: boolean; // days of remembrance: no dismiss, no sales line
};

export type NoticesData = {
  notices: Notice[];
  presets: NoticePreset[];
  styles: string[];
  today: string;
  timezone: string;
};

export const STYLE_LABEL: Record<NoticeStyle, string> = {
  navy: "Navy",
  gold: "Gold",
  red: "Red",
  green: "Green",
  light: "Light",
};

// Preview swatches (match the connector's styles() colours).
export const STYLE_SWATCH: Record<NoticeStyle, { bg: string; fg: string; link: string }> = {
  navy: { bg: "#0b2545", fg: "#ffffff", link: "#ffd166" },
  gold: { bg: "#c8a24a", fg: "#1a1a1a", link: "#0b2545" },
  red: { bg: "#8a1c1c", fg: "#ffffff", link: "#ffd166" },
  green: { bg: "#1f5134", fg: "#ffffff", link: "#ffe08a" },
  light: { bg: "#f4f1ea", fg: "#1a1a1a", link: "#0b2545" },
};

export const vNum = (v: string) => v.split(".").map((x) => Number(x) || 0).reduce((a, b, i) => a + b / 1000 ** i, 0);

const randId = () => "n" + Math.random().toString(36).slice(2, 12);
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const addDays = (ms: number, n: number) => ms + n * 86_400_000;

export function blankNotice(): Notice {
  return { id: randId(), enabled: true, title: "", body: "", start: "", end: "", style: "navy", link_text: "", link_url: "", dismissible: true };
}

/** Turn a preset into a ready notice with its dates set for the next time the occasion comes round. */
export function presetToNotice(p: NoticePreset, today: string): Notice {
  const year = Number(today.slice(0, 4)) || new Date().getUTCFullYear();
  let y = year;
  // If this year's window has already finished, jump to next year.
  const endThisYear = iso(addDays(Date.UTC(y, p.month - 1, p.day), p.trail));
  if (endThisYear < today) y += 1;
  const base = Date.UTC(y, p.month - 1, p.day);
  return {
    id: randId(),
    enabled: true,
    title: p.title,
    body: p.body,
    start: iso(addDays(base, -p.lead)),
    end: iso(addDays(base, p.trail)),
    style: p.style,
    link_text: "",
    link_url: "",
    dismissible: !p.solemn,
  };
}

/** Is a notice live right now (enabled and today within its window)? Mirrors the connector's rule. */
export function isActive(n: Notice, today: string): boolean {
  if (!n.enabled) return false;
  if (n.start && today < n.start) return false;
  if (n.end && today > n.end) return false;
  return true;
}

/** A short plain-English description of when a notice shows. */
export function scheduleLabel(n: Notice, today: string): string {
  if (!n.enabled) return "Off";
  if (isActive(n, today)) return n.end ? `Showing now · until ${n.end}` : "Showing now";
  if (n.start && today < n.start) return `Scheduled · ${n.start}${n.end ? ` to ${n.end}` : ""}`;
  if (n.end && today > n.end) return `Finished · ${n.end}`;
  return "Ready";
}
