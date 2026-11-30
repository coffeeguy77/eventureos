"use server";

import { createServiceClient } from "@/lib/integrations/runtime";
import { customerBySlug } from "@/lib/wholesale/friendly";
import { emailOrderingLink } from "@/lib/wholesale/orders";

/**
 * "Email me my link" on the friendly address. Only sends to an email already on the account, and always gives the
 * same answer, so it can't be used to find out which emails a business has.
 */
export async function emailMyLink(orgSlug: string, custSlug: string, email: string): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const e = String(email ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return { ok: false, error: "Enter your email address." };
  const same = { ok: true as const, message: "If that email is on the account, your ordering link is on its way — check your inbox (and junk folder)." };
  try {
    const db = createServiceClient();
    const f = await customerBySlug(db, orgSlug, custSlug);
    if (!f) return same;
    const on = [f.customer.email, f.customer.billing_email].filter(Boolean).map((x) => String(x).toLowerCase());
    if (on.includes(e)) await emailOrderingLink(db, f.customer.id, { welcome: false });
  } catch (err) { console.error("[wholesale] email my link:", err); }
  return same;
}
