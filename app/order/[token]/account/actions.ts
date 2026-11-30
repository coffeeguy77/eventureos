"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/integrations/runtime";
import { customerByToken } from "@/lib/wholesale/orders";

type R<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

/** The account holder shares ordering with a staff member — a separate link (no contract). Owner link only. */
export async function createStaffLink(token: string, name: string): Promise<R<{ token: string }>> {
  try {
    const db = createServiceClient();
    const found = await customerByToken(db, token);
    if (!found) return { ok: false, error: "This link isn't active — please contact us." };
    if (found.access.role !== "owner") return { ok: false, error: "Only the account holder can share ordering." };
    const who = String(name ?? "").trim().slice(0, 80);
    if (who.length < 2) return { ok: false, error: "Type the staff member's name." };
    const { count } = await db.from("wholesale_customer_access").select("id", { count: "exact", head: true }).eq("customer_id", found.customer.id).is("revoked_at", null);
    if ((count ?? 0) >= 30) return { ok: false, error: "That's the most staff links an account can have — remove one first." };
    const { data, error } = await db.from("wholesale_customer_access").insert({ organisation_id: found.org.id, customer_id: found.customer.id, name: who }).select("token").single();
    if (error || !data) return { ok: false, error: /wholesale_customer_access|does not exist/i.test(error?.message ?? "") ? "Staff links aren't switched on yet — please contact us." : "Couldn't make the link — please try again." };
    revalidatePath(`/order/${token}/account`);
    return { ok: true, data: { token: data.token as string } };
  } catch (e) { console.error("[wholesale] staff link:", e); return { ok: false, error: "Couldn't make the link — please try again." }; }
}

export async function revokeStaffLink(token: string, id: string): Promise<R> {
  try {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: "Refresh and try again." };
    const db = createServiceClient();
    const found = await customerByToken(db, token);
    if (!found || found.access.role !== "owner") return { ok: false, error: "Only the account holder can do that." };
    await db.from("wholesale_customer_access").update({ revoked_at: new Date().toISOString() }).eq("id", id).eq("customer_id", found.customer.id);
    revalidatePath(`/order/${token}/account`);
    return { ok: true, data: undefined };
  } catch { return { ok: false, error: "Couldn't remove it — please try again." }; }
}

/** Open Stripe's card page to save (or replace) the card that's charged on each order. Account holder only. */
export async function addCard(token: string): Promise<R<string>> {
  try {
    const db = createServiceClient();
    const found = await customerByToken(db, token);
    if (!found) return { ok: false, error: "This link isn't active — please contact us." };
    if (found.access.role !== "owner") return { ok: false, error: "Only the account holder can change the card." };
    const { startCardSetup } = await import("@/lib/wholesale/card");
    return { ok: true, data: await startCardSetup(db, token, found.customer, found.org) };
  } catch (e) { console.error("[wholesale] add card:", e); return { ok: false, error: e instanceof Error ? e.message : "Couldn't open the card page — please try again." }; }
}
