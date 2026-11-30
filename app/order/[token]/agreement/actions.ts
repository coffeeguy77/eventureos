"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/integrations/runtime";
import { customerByToken } from "@/lib/wholesale/orders";

/**
 * The customer switches their own renewal reminder on or off (from their portal). Off by default — the business
 * never turns it on for them. Matched to the customer by their private link.
 */
export async function setRenewalReminder(token: string, contractId: string, on: boolean, days: number, email: string): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    if (!/^[0-9a-f-]{36}$/i.test(contractId)) return { ok: false, error: "Refresh the page and try again." };
    const db = createServiceClient();
    const found = await customerByToken(db, token);
    if (!found) return { ok: false, error: "This link isn't active — please contact us." };
    const to = String(email ?? "").trim().toLowerCase().slice(0, 200);
    if (on && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return { ok: false, error: "Enter the email address the reminder should go to." };
    const d = [30, 60, 90].includes(Number(days)) ? Number(days) : 60;
    const { data, error } = await db.from("wholesale_contracts")
      .update({ reminder_opt_in: !!on, reminder_days: d, reminder_email: on ? to : null, reminder_opted_at: on ? new Date().toISOString() : null, updated_at: new Date().toISOString() })
      .eq("id", contractId).eq("customer_id", found.customer.id).eq("visible_to_customer", true).select("id").maybeSingle();
    if (error || !data) return { ok: false, error: "Couldn't save that — please try again." };
    revalidatePath(`/order/${token}/agreement`);
    return { ok: true };
  } catch (e) {
    console.error("[wholesale] renewal reminder:", e);
    return { ok: false, error: "Couldn't save that — please try again." };
  }
}
