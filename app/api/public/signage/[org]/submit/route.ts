import { submitSignage } from "@/lib/signage/server";
import { json, preflight, readBody } from "@/lib/signage/api";

export const dynamic = "force-dynamic";
export const OPTIONS = async (req: Request, { params }: { params: Promise<{ org: string }> }) => preflight(req, (await params).org);

/** Public: save or submit the quote basket (priced again on the server). Submitting creates the print job and returns
 *  one-time upload links for the artwork; the browser then calls /api/public/printing/done. */
export async function POST(req: Request, { params }: { params: Promise<{ org: string }> }) {
  const { org } = await params;
  const b = await readBody(req);
  if (!b) return json(req, org, { ok: false, error: "Bad request" }, 400);
  try {
    return json(req, org, await submitSignage({ ...(b as Record<string, unknown> as unknown as import("@/lib/signage/server").SubmitInput), slug: org, site: req.headers.get("origin") ?? undefined }));
  } catch (e) {
    return json(req, org, { ok: false, error: e instanceof Error ? e.message : "Couldn't send your quote — please try again." });
  }
}
