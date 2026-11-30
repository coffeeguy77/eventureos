"use server";

import { createServiceClient } from "@/lib/integrations/runtime";

/** Public: stop (or undo stopping) business-sale emails to this address. */
export async function saleUnsubscribe(token: string, undo = false): Promise<{ ok: boolean }> {
  if (!/^[0-9a-f]{36}$/i.test(token)) return { ok: false };
  const { error } = await createServiceClient().from("sale_prospect_contacts").update({ unsubscribed_at: undo ? null : new Date().toISOString() }).eq("unsubscribe_token", token);
  return { ok: !error };
}
