import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/integrations/runtime";
import { customerByToken } from "@/lib/wholesale/orders";

export const dynamic = "force-dynamic";

/** Download the customer's agreement file: checked against their private link, then a 5-minute signed link. */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string; id: string }> }) {
  const { token, id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse("Not found", { status: 404 });
  const db = createServiceClient();
  const found = await customerByToken(db, token);
  if (!found || found.access.role !== "owner") return new NextResponse("Not found", { status: 404 });
  const { data: c } = await db.from("wholesale_contracts").select("document_path, document_name").eq("id", id).eq("customer_id", found.customer.id)
    .eq("visible_to_customer", true).neq("status", "draft").maybeSingle();
  if (!c?.document_path) return new NextResponse("This agreement file isn't available.", { status: 404 });
  const { data, error } = await db.storage.from("documents").createSignedUrl(c.document_path as string, 300, { download: (c.document_name as string) || "agreement.pdf" });
  if (error || !data) return new NextResponse("Couldn't open the file — please try again.", { status: 500 });
  return NextResponse.redirect(data.signedUrl, { status: 302 });
}
