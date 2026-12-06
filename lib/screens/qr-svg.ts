/**
 * Server-side QR code renderer. Generates an SVG string that can be inlined into the viewer page or
 * poll response, so the kiosk doesn't need a QR library in its browser bundle. Falls back to null
 * on any error (bad URL, library glitch) — the viewer just hides the block.
 */
import { toString as qrToString } from "qrcode";

export async function qrSvg(url: string | null | undefined): Promise<string | null> {
  if (!url) return null;
  const clean = url.trim();
  if (!clean || clean.length > 2048) return null;
  try {
    const svg = await qrToString(clean, {
      type: "svg",
      errorCorrectionLevel: "M",
      margin: 1,
      color: { dark: "#1a1410", light: "#f4ecdc" },
      width: 256,
    });
    return svg;
  } catch {
    return null;
  }
}
