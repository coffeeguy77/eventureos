/**
 * Screen themes — a small catalogue of looks any screen can pick. Each is a flat palette + font
 * choice; the viewer drops them into CSS variables so one `theme` prop re-skins every component
 * without any conditional rendering. Keep them distinct — users should be able to tell from a
 * glance which theme they're on.
 */

export type ThemeKey = "bean-culture" | "parchment" | "noir" | "terrace" | "neon-night";

export const THEME_KEYS: ThemeKey[] = ["bean-culture", "parchment", "noir", "terrace", "neon-night"];

export interface ScreenTheme {
  key: ThemeKey;
  label: string;
  description: string;
  /** Colours — cited as CSS strings. Both hex and rgba are fine. */
  bg: string;
  bgHigh: string;
  bgLow: string;
  ink: string;
  inkMuted: string;
  inkFaint: string;
  accent: string;
  accentHot: string;
  danger: string;
  success: string;
  /** Section / heading font stack. */
  headingFont: string;
  /** Body font stack. */
  bodyFont: string;
}

export const THEMES: Record<ThemeKey, ScreenTheme> = {
  "bean-culture": {
    key: "bean-culture",
    label: "Bean Culture",
    description: "Warm charcoal with cream type and roast-brown accent. The house theme.",
    bg: "#1a1410",
    bgHigh: "#2a1f17",
    bgLow: "#0f0b08",
    ink: "#f4ecdc",
    inkMuted: "#c8baa0",
    inkFaint: "#8a7a64",
    accent: "#d4a574",
    accentHot: "#e8b981",
    danger: "#c45a5a",
    success: "#8fb37c",
    headingFont: '"Fraunces", "Playfair Display", Georgia, serif',
    bodyFont: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif',
  },
  parchment: {
    key: "parchment",
    label: "Parchment",
    description: "Light, warm cream with deep ink. Looks like an old chalkboard café menu.",
    bg: "#efe6d0",
    bgHigh: "#f7efd9",
    bgLow: "#e2d4b3",
    ink: "#3a2a1c",
    inkMuted: "#6b5541",
    inkFaint: "#9c856a",
    accent: "#8b4a2a",
    accentHot: "#a65a34",
    danger: "#a83a3a",
    success: "#4e7a3a",
    headingFont: '"Playfair Display", "Fraunces", Georgia, serif',
    bodyFont: 'ui-sans-serif, system-ui, "Segoe UI", Helvetica, Arial, sans-serif',
  },
  noir: {
    key: "noir",
    label: "Noir",
    description: "Pure black with ultra-crisp white type. Strong contrast, very modern.",
    bg: "#000000",
    bgHigh: "#0b0b0b",
    bgLow: "#000000",
    ink: "#ffffff",
    inkMuted: "#b8b8b8",
    inkFaint: "#707070",
    accent: "#ffffff",
    accentHot: "#ffe066",
    danger: "#ff5050",
    success: "#4bd16c",
    headingFont: '"Fraunces", "Playfair Display", Georgia, serif',
    bodyFont: 'ui-sans-serif, system-ui, "Segoe UI", Helvetica, Arial, sans-serif',
  },
  terrace: {
    key: "terrace",
    label: "Terrace",
    description: "Sage green with sandstone type. Garden brunch vibes.",
    bg: "#2a3a2e",
    bgHigh: "#334738",
    bgLow: "#1e2b22",
    ink: "#efe3c8",
    inkMuted: "#c9b58c",
    inkFaint: "#8a7b5b",
    accent: "#e4b878",
    accentHot: "#f0cc92",
    danger: "#d16060",
    success: "#9ac58a",
    headingFont: '"Fraunces", "Playfair Display", Georgia, serif',
    bodyFont: 'ui-sans-serif, system-ui, "Segoe UI", Helvetica, Arial, sans-serif',
  },
  "neon-night": {
    key: "neon-night",
    label: "Neon night",
    description: "Deep navy with electric cyan accents. Bar / late-night energy.",
    bg: "#0a0f1e",
    bgHigh: "#111a33",
    bgLow: "#040712",
    ink: "#e6f1ff",
    inkMuted: "#8fa8cf",
    inkFaint: "#5872a4",
    accent: "#4de4ff",
    accentHot: "#79f0ff",
    danger: "#ff5078",
    success: "#52e0a2",
    headingFont: '"Fraunces", "Playfair Display", Georgia, serif',
    bodyFont: 'ui-sans-serif, system-ui, "Segoe UI", Helvetica, Arial, sans-serif',
  },
};

export function getTheme(key: string | null | undefined): ScreenTheme {
  if (key && (THEME_KEYS as string[]).includes(key)) return THEMES[key as ThemeKey];
  return THEMES["bean-culture"];
}
