import { quoteFor } from "@/lib/signage/server";
import { json, preflight, readBody } from "@/lib/signage/api";

export const dynamic = "force-dynamic";
export const OPTIONS = async (req: Request, { params }: { params: Promise<{ org: string }> }) => preflight(req, (await params).org);

/** Public: a live price for one configured product, worked out on the server from the published price book. */
export async function POST(req: Request, { params }: { params: Promise<{ org: string }> }) {
  const { org } = await params;
  const b = await readBody(req);
  if (!b) return json(req, org, { ok: false, error: "Bad request" }, 400);
  try {
    const { versionId, line } = await quoteFor(org, String(b.product ?? ""), b.selection, b.preview === true);
    return json(req, org, { ok: true, priceBook: versionId, quote: line.quote });
  } catch (e) {
    return json(req, org, { ok: false, error: e instanceof Error ? e.message : "Couldn't price that — please try again." });
  }
}
