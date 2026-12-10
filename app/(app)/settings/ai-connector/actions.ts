"use server";

import { revalidatePath } from "next/cache";
import { requireOrg } from "@/lib/context";
import { logActivity } from "@/lib/activity";

/** Disconnect an AI app (e.g. Claude) from your EventureOS login: its access stops on its next request. */
export async function revokeAiApp(form: FormData) {
  const clientId = String(form.get("client_id") ?? "");
  if (!clientId) return;
  const { supabase, org, user } = await requireOrg();
  const { error } = await supabase.auth.oauth.revokeGrant({ clientId });
  if (error) throw new Error(`Couldn't disconnect it: ${error.message}`);
  await logActivity(supabase, { orgId: org.id, actorId: user.id, action: "ai_connector.revoked", entityType: "user", entityId: user.id, summary: `Disconnected an AI app (${String(form.get("client_name") ?? clientId)}) from EventureOS` });
  revalidatePath("/settings/ai-connector");
}
