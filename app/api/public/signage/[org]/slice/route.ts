import { sliceModel } from "@/lib/signage/slicer";
import { json, preflight, readBody } from "@/lib/signage/api";

export const dynamic = "force-dynamic";
export const maxDuration = 120;
export const OPTIONS = async (req: Request, { params }: { params: Promise<{ org: string }> }) => preflight(req, (await params).org);

/** Public: 3D printing — slice a model for the chosen printer, material, quality and infill (cached). */
export async function POST(req: Request, { params }: { params: Promise<{ org: string }> }) {
  const { org } = await params;
  const b = await readBody(req);
  if (!b) return json(req, org, { ok: false, error: "Bad request" }, 400);
  try { return json(req, org, await sliceModel(org, b)); }
  catch (e) { return json(req, org, { ok: false, error: e instanceof Error ? e.message : "Couldn't do that — please try again." }); }
}
