import "server-only";
import { runActingAs } from "@/lib/context";
import { appBaseUrl } from "@/lib/integrations/registry";
import { actorLabel, type McpContext, type McpOrg } from "./context";

/**
 * Run one of the app's own server actions (quote builder, Auto quote, Send quote…) for a connector call, as the
 * signed-in person in one business. The actions call requireOrg(); here it answers with this person's own
 * Supabase client (their token, so Row Level Security applies exactly as in the app), this business, and a profile
 * whose audit label reads "Name (via Claude)". Nothing here uses the service role.
 */
export async function actAs<T>(ctx: McpContext, org: McpOrg, fn: () => Promise<T>): Promise<T> {
  const { data: o, error } = await ctx.db.from("organisations")
    .select("id, name, slug, business_type, contact_email, brand_colour, logo_url, timezone, currency, plan, settings")
    .eq("id", org.id).single();
  if (error || !o) throw new Error(`Couldn't load ${org.name}: ${error?.message ?? "not found"}`);
  const { data: me } = await ctx.db.from("users").select("id, email, full_name, ui_prefs").eq("id", ctx.userId).maybeSingle();
  const base = me ?? { id: ctx.userId, email: ctx.email, full_name: ctx.name, ui_prefs: null };
  const profile = { ...base, email: base.email || ctx.email, full_name: base.full_name || ctx.name, actorLabel: actorLabel(ctx) };
  const current = { role: org.role, title: null, expires_at: null, access: null, organisation: o };
  const acting = {
    supabase: ctx.db,
    user: ctx.user,
    profile,
    realProfile: profile,
    memberships: [current],
    portalOrgs: [],
    suspended: false,
    current,
    isSupportSession: false,
    org: o,
    role: org.role,
    access: null,
  };
  return runActingAs(acting, fn);
}

/** The app's own address for a page, e.g. a quote in the builder. */
export function appLink(path: string): string {
  return `${appBaseUrl()}${path}`;
}
