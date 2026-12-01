import { finishPrintJob } from "@/lib/printing/server";
import { json, preflight, readBody } from "@/lib/signage/api";

export const dynamic = "force-dynamic";
export const OPTIONS = async (req: Request, { params }: { params: Promise<{ org: string }> }) => preflight(req, (await params).org);

/** Public: the artwork has been uploaded (or there was none) — record the files on the print job and tell the business. */
export async function POST(req: Request, { params }: { params: Promise<{ org: string }> }) {
  const { org } = await params;
  const b = await readBody(req);
  if (!b) return json(req, org, { ok: false, error: "Bad request" }, 400);
  try {
    return json(req, org, await finishPrintJob(String(b.jobId ?? ""), String(b.token ?? ""), (b.files ?? []) as never));
  } catch (e) {
    return json(req, org, { ok: false, error: e instanceof Error ? e.message : "Couldn't finish — please contact us." });
  }
}
