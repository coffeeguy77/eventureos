import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/** A wholesale customer's friendly address: /<business>/<customer> (and <business domain>/wholesale/<customer>). */
export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/&/g, "and").replace(/[^a-z0-9]+/g, "").slice(0, 40);
export const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,59}$/;

export async function customerBySlug(db: SupabaseClient, orgSlug: string, custSlug: string) {
  if (!/^[a-z0-9-]{2,80}$/.test(orgSlug) || !SLUG_RE.test(custSlug)) return null;
  const { data: org } = await db.from("organisations").select("id, name, slug, brand_colour, logo_url, contact_email, settings").eq("slug", orgSlug).maybeSingle();
  if (!org) return null;
  const { data: c, error } = await db.from("wholesale_customers").select("id, name, email, billing_email, order_token, active").eq("organisation_id", org.id).eq("slug", custSlug).maybeSingle();
  if (error || !c || !c.active) return null;
  return { org: org as { id: string; name: string; slug: string; brand_colour: string | null; logo_url: string | null; contact_email: string | null; settings: Record<string, unknown> | null }, customer: c as { id: string; name: string; email: string | null; billing_email: string | null; order_token: string; active: boolean } };
}

/** The link this phone/computer already has for this customer (remembered when their ordering link was opened), if any. */
export async function rememberedToken(db: SupabaseClient, customer: { id: string; order_token: string }, cookie: string | undefined): Promise<string | null> {
  const toks = (cookie ?? "").split(".").filter((t) => /^[0-9a-f]{64}$/.test(t));
  if (!toks.length) return null;
  if (toks.includes(customer.order_token)) return customer.order_token;
  const { data } = await db.from("wholesale_customer_access").select("token").eq("customer_id", customer.id).is("revoked_at", null).in("token", toks).limit(1);
  return (data?.[0]?.token as string | undefined) ?? null;
}
