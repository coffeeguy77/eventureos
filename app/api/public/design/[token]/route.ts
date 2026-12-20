import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient, serviceRoleConfigured } from "@/lib/integrations/runtime";
import { designTokenValid, readDesignToken } from "@/lib/nerdherd/design-token";
import { makeZip } from "@/lib/nerdherd/design-zip";

export const dynamic = "force-dynamic";

/** A site design as a ZIP, for the site itself to download while it installs it. The token is signed with that site's key. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const t = readDesignToken((await params).token.replace(/\.zip$/i, ""));
  if (!t || !serviceRoleConfigured()) return new NextResponse("Not found", { status: 404 });
  const db = createServiceClient();
  const { data: d } = await db.from("website_designs").select("id, website_id, version, files").eq("id", t.designId).maybeSingle();
  if (!d || d.version !== t.version) return new NextResponse("Not found", { status: 404 });
  const { data: k } = await db.from("website_connector_keys").select("key").eq("website_id", d.website_id).maybeSingle();
  if (!k?.key || !designTokenValid(t, k.key as string)) return new NextResponse("Not found", { status: 404 });
  const { data: assets } = await db.from("website_design_assets").select("path, data").eq("design_id", d.id).limit(500);
  const entries = [
    ...Object.entries((d.files ?? {}) as Record<string, string>).map(([path, text]) => ({ path, data: Buffer.from(text, "utf8") })),
    ...((assets ?? []) as { path: string; data: string }[]).map((a) => ({ path: a.path, data: Buffer.from(a.data, "base64") })),
  ].sort((a, b) => a.path.localeCompare(b.path));
  const zip = makeZip(entries);
  return new NextResponse(new Uint8Array(zip), { headers: { "Content-Type": "application/zip", "Content-Length": String(zip.length), "Cache-Control": "no-store" } });
}
