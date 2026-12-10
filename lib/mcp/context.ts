import "server-only";
import { createClient as createSupabaseClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { supabaseEnv } from "@/lib/env";

/**
 * EventureOS MCP connector — who is calling and which businesses they may work with.
 *
 * Sign-in: Claude (or any MCP client) gets an access token from Supabase Auth's OAuth 2.1 server after the person
 * signs in to EventureOS and approves the connection on /oauth/consent. That token is an ordinary Supabase user JWT,
 * so every query below runs AS THAT PERSON and Row Level Security applies exactly as it does in the app.
 * No service-role key is ever used here.
 */

/** Only the people who run a business can connect an AI assistant to it (not casual staff, customers or advisors). */
export const MCP_ROLES = ["owner", "admin", "manager"] as const;

export interface McpOrg {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  currency: string;
  contact_email: string | null;
  role: string;
}

export interface McpContext {
  db: SupabaseClient;
  /** The signed-in Supabase user (the token's owner) */
  user: User;
  userId: string;
  email: string;
  name: string;
  /** The OAuth client the token was issued to (e.g. Claude), when the token came from the OAuth server */
  clientId: string | null;
  orgs: McpOrg[];
}

/** The token is missing, expired or not allowed — the HTTP layer answers 401 so the client signs in again. */
export class AuthFailure extends Error {}

function claimsOf(token: string): Record<string, unknown> {
  try {
    const part = token.split(".")[1];
    return JSON.parse(Buffer.from(part.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8")) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export async function authenticate(token: string): Promise<McpContext> {
  if (!token || token.split(".").length !== 3) throw new AuthFailure("Sign in to EventureOS to use this connector.");
  const { url, key } = supabaseEnv();
  const db = createSupabaseClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  // Asks Supabase Auth itself, so an expired, revoked or forged token is refused here.
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) throw new AuthFailure("Your EventureOS sign-in has expired. Reconnect the connector.");
  const user = data.user;
  const claims = claimsOf(token);

  const { data: rows, error: mErr } = await db
    .from("organisation_users")
    .select("role, expires_at, organisation:organisations(id, name, slug, timezone, currency, contact_email, status)")
    .eq("user_id", user.id)
    .eq("status", "active");
  if (mErr) throw new Error(`Could not load your businesses: ${mErr.message}`);
  const now = Date.now();
  const orgs: McpOrg[] = [];
  for (const r of (rows ?? []) as unknown as { role: string; expires_at: string | null; organisation: (Omit<McpOrg, "role"> & { status: string }) | null }[]) {
    if (!r.organisation || r.organisation.status !== "active") continue;
    if (r.expires_at && Date.parse(r.expires_at) <= now) continue;
    if (!(MCP_ROLES as readonly string[]).includes(r.role)) continue;
    const { status: _s, ...o } = r.organisation;
    orgs.push({ ...o, role: r.role });
  }
  if (!orgs.length) {
    throw new AuthFailure("This EventureOS login isn't an owner, admin or manager of any active business, so it can't use the connector.");
  }
  orgs.sort((a, b) => a.name.localeCompare(b.name));

  const { data: profile } = await db.from("users").select("full_name, email").eq("id", user.id).maybeSingle();
  return {
    db,
    user,
    userId: user.id,
    email: profile?.email ?? user.email ?? "",
    name: profile?.full_name ?? user.email ?? "EventureOS user",
    clientId: typeof claims.client_id === "string" ? claims.client_id : null,
    orgs,
  };
}

/** Find the business a tool call means: by id, slug or name. With only one business, it's that one. */
export function resolveOrg(ctx: McpContext, ref: unknown): McpOrg {
  const r = typeof ref === "string" ? ref.trim() : "";
  const list = () => ctx.orgs.map((o) => `${o.name} (${o.slug})`).join(", ");
  if (!r) {
    if (ctx.orgs.length === 1) return ctx.orgs[0];
    throw new Error(`Say which business: ${list()}. Pass its slug as "organisation".`);
  }
  const low = r.toLowerCase();
  const byId = ctx.orgs.find((o) => o.id === r);
  if (byId) return byId;
  const bySlug = ctx.orgs.find((o) => o.slug.toLowerCase() === low);
  if (bySlug) return bySlug;
  const byName = ctx.orgs.filter((o) => o.name.toLowerCase() === low);
  if (byName.length === 1) return byName[0];
  if (byName.length > 1) throw new Error(`More than one business is called "${r}". Use the slug instead: ${byName.map((o) => o.slug).join(", ")}.`);
  const partial = ctx.orgs.filter((o) => o.name.toLowerCase().includes(low) || o.slug.toLowerCase().includes(low));
  if (partial.length === 1) return partial[0];
  throw new Error(`"${r}" isn't one of your businesses. Choose from: ${list()}.`);
}

/** The label the audit trail shows for changes made through the connector. */
export const actorLabel = (ctx: McpContext) => `${ctx.name} (via Claude)`;
