"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/integrations/runtime";
import { headers } from "next/headers";
import { customerByToken, todayIn } from "@/lib/wholesale/orders";
import { cleanSignatureInput } from "@/lib/wholesale/agreement";
import { SIGN_COLS, agreementText, fullySigned } from "@/lib/wholesale/agreement-server";
import type { ContractRow } from "@/lib/wholesale/contracts";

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
    if (found.access.role !== "owner") return { ok: false, error: "Only the account holder can do that." };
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

/**
 * The customer signs their supply agreement in the portal (drawn or typed). They must tick that they've read it and
 * can sign for the business; `hash` is the exact text they were shown — if it changed since, they're asked to re-read.
 * A guarantor can sign at the same time when the agreement needs one.
 */
export async function signAgreement(token: string, contractId: string, hash: string, input: { signer: unknown; guarantor?: unknown; agree: boolean }): Promise<{ ok: true; complete: boolean } | { ok: false; error: string }> {
  try {
    if (!/^[0-9a-f-]{36}$/i.test(contractId)) return { ok: false, error: "Refresh the page and try again." };
    if (!input?.agree) return { ok: false, error: "Tick the box to confirm you've read the agreement and can sign it." };
    const db = createServiceClient();
    const found = await customerByToken(db, token);
    if (!found) return { ok: false, error: "This link isn't active — please contact us." };
    if (found.access.role !== "owner") return { ok: false, error: "Only the account holder can do that." };
    const { org, customer } = found;
    const { data } = await db.from("wholesale_contracts").select(SIGN_COLS).eq("id", contractId).eq("customer_id", customer.id).eq("visible_to_customer", true).maybeSingle();
    const c = data as unknown as ContractRow | null;
    if (!c || c.status !== "sent") return { ok: false, error: "This agreement isn't ready to sign — please contact us." };
    if (c.customer_signature) return { ok: false, error: "This agreement has already been signed." };
    const signer = cleanSignatureInput(input.signer);
    if (typeof signer === "string") return { ok: false, error: signer };
    let guarantor: ReturnType<typeof cleanSignatureInput> | null = null;
    if (c.guarantor_required && !c.guarantor_signature) {
      guarantor = cleanSignatureInput(input.guarantor);
      if (typeof guarantor === "string") return { ok: false, error: `Guarantor: ${guarantor}` };
    }
    const { data: o } = await db.from("organisations").select("settings").eq("id", org.id).single();
    const a = agreementText(c, o?.settings, org.name);
    if (a.hash !== hash) return { ok: false, error: "The agreement was updated while you were reading it. Please refresh, read it again and then sign." };
    const h = await headers();
    const meta = { ip: (h.get("x-forwarded-for") ?? "").split(",")[0].trim().slice(0, 64) || null, ua: (h.get("user-agent") ?? "").slice(0, 300) || null };
    const at = new Date().toISOString();
    const customerSig = { ...signer, at, ...meta, hash: a.hash };
    const guarantorSig = guarantor ? { ...guarantor, at, ...meta, hash: a.hash } : c.guarantor_signature ?? null;
    const complete = fullySigned({ ...c, customer_signature: customerSig, guarantor_signature: guarantorSig });
    const { data: upd, error } = await db.from("wholesale_contracts").update({
      customer_signature: customerSig, guarantor_signature: guarantorSig, agreement_md: a.md, agreement_hash: a.hash,
      contact_name: c.contact_name || signer.name, contact_email: c.contact_email || signer.email, updated_at: at,
      ...(complete ? { status: "active", signed: true, signed_on: todayIn(org.timezone), signed_by: signer.name } : {}),
    }).eq("id", c.id).eq("customer_id", customer.id).is("customer_signature", null).select("id").maybeSingle();
    if (error || !upd) return { ok: false, error: "Couldn't save your signature — please try again." };
    await db.from("activity_logs").insert({ organisation_id: org.id, actor_type: "system", actor_label: `${signer.name} (customer portal)`, action: "wholesale.contract_signed", entity_type: "wholesale_customer", entity_id: customer.id, summary: `${signer.name} signed "${c.title}" for ${customer.name} in their portal${complete ? " — now fully signed" : ""}` }).then(() => null, () => null);
    revalidatePath(`/order/${token}/agreement`); revalidatePath(`/order/${token}`, "layout");
    return { ok: true, complete };
  } catch (e) {
    console.error("[wholesale] sign agreement:", e);
    return { ok: false, error: "Couldn't save your signature — please try again." };
  }
}
