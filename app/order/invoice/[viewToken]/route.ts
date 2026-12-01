import { createServiceClient } from "@/lib/integrations/runtime";
import { wholesaleInvoicePdf } from "@/lib/wholesale/invoice";
import { pdfResponse } from "@/lib/payments/receipt";

/** A wholesale order's tax invoice PDF, from its private link. */
export async function GET(req: Request, { params }: { params: Promise<{ viewToken: string }> }) {
  const { viewToken } = await params;
  const r = /^[0-9a-f]{48}$/.test(viewToken) ? await wholesaleInvoicePdf(createServiceClient(), { viewToken }) : null;
  if (!r) return new Response("Invoice not found", { status: 404 });
  return pdfResponse(r, new URL(req.url).searchParams.has("download"));
}
