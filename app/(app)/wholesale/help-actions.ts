"use server";

import { revalidatePath } from "next/cache";
import { requireOrg } from "@/lib/context";
import { actorName } from "@/lib/activity";
import { addTicketMessage } from "@/lib/wholesale/tickets";

type R = { ok: true } | { ok: false; error: string };
const UUID = /^[0-9a-f-]{36}$/i;

/** Reply to a customer's help request — it shows in their portal (no email). */
export async function replyAsStaff(ticketId: string, message: string, resolve: boolean): Promise<R> {
  try {
    const { supabase, org, user, profile } = await requireOrg();
    if (!UUID.test(ticketId)) return { ok: false, error: "Refresh and try again." };
    const { data: t } = await supabase.from("wholesale_tickets").select("id").eq("id", ticketId).eq("organisation_id", org.id).maybeSingle();
    if (!t) return { ok: false, error: "That request wasn't found." };
    if (message.trim()) {
      const r = await addTicketMessage(supabase, { orgId: org.id, ticketId, from: "staff", authorName: `${actorName(profile)} (${org.name})`, authorId: user.id, message });
      if (!r.ok) return r;
    }
    if (resolve) await supabase.from("wholesale_tickets").update({ status: "resolved", resolved_at: new Date().toISOString(), customer_unread: true }).eq("id", ticketId).eq("organisation_id", org.id);
    if (resolve) await supabase.from("wholesale_ticket_messages").insert({ organisation_id: org.id, ticket_id: ticketId, author_kind: "system", author_name: null, body: `Marked resolved by ${actorName(profile)}` });
    revalidatePath(`/wholesale/help/${ticketId}`); revalidatePath("/wholesale/help");
    return { ok: true };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : String(e) }; }
}

export async function reopenTicket(ticketId: string): Promise<R> {
  try {
    const { supabase, org } = await requireOrg();
    if (!UUID.test(ticketId)) return { ok: false, error: "Refresh and try again." };
    await supabase.from("wholesale_tickets").update({ status: "open", resolved_at: null }).eq("id", ticketId).eq("organisation_id", org.id);
    revalidatePath(`/wholesale/help/${ticketId}`); revalidatePath("/wholesale/help");
    return { ok: true };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : String(e) }; }
}
