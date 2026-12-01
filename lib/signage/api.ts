import "server-only";
import { NextResponse } from "next/server";
import { publicOrg } from "@/lib/bookings/server";
import { readSignage } from "./catalogue";

/**
 * The public signage API is shared by the business's own showroom and by other sites the business allows (e.g. a
 * LeadPages signage site, listed in Catalogue → Showroom settings). Browsers on any other site are refused.
 */
export async function corsFor(req: Request, slug: string): Promise<Record<string, string>> {
  const origin = req.headers.get("origin");
  if (!origin) return {};
  const org = await publicOrg(slug).catch(() => null);
  const allowed = org ? readSignage(org.rawSettings).origins : [];
  return allowed.includes(origin.replace(/\/+$/, "")) ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "content-type", Vary: "Origin" } : { Vary: "Origin" };
}
export const preflight = async (req: Request, slug: string) => new NextResponse(null, { status: 204, headers: await corsFor(req, slug) });
export async function json(req: Request, slug: string, body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: await corsFor(req, slug) });
}
export async function readBody(req: Request): Promise<Record<string, unknown> | null> {
  try { const b = await req.json(); return b && typeof b === "object" ? (b as Record<string, unknown>) : null; } catch { return null; }
}
