"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MCP_ROLES } from "@/lib/mcp/context";

/**
 * The person's answer on the EventureOS "Allow Claude?" page. Supabase Auth's OAuth server records it and gives
 * back the address to send the browser to (the AI app's callback, with a one-time code or an "access denied").
 */
async function decide(form: FormData, allow: boolean) {
  const id = String(form.get("authorization_id") ?? "");
  if (!/^[A-Za-z0-9_-]{8,200}$/.test(id)) redirect("/oauth/consent?error=missing");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/oauth/consent?authorization_id=${id}`)}`);

  if (allow) {
    // Only owners, admins and managers may connect an AI app (the MCP server checks this again on every call).
    const { data: rows } = await supabase.from("organisation_users").select("role").eq("user_id", user.id).eq("status", "active");
    if (!(rows ?? []).some((r) => (MCP_ROLES as readonly string[]).includes(r.role as string))) {
      redirect(`/oauth/consent?authorization_id=${id}&error=role`);
    }
  }
  const res = allow
    ? await supabase.auth.oauth.approveAuthorization(id, { skipBrowserRedirect: true })
    : await supabase.auth.oauth.denyAuthorization(id, { skipBrowserRedirect: true });
  if (res.error || !res.data?.redirect_url) {
    redirect(`/oauth/consent?authorization_id=${id}&error=${encodeURIComponent(res.error?.message ?? "no_redirect")}`);
  }
  redirect(res.data.redirect_url);
}

export async function approve(form: FormData) { await decide(form, true); }
export async function deny(form: FormData) { await decide(form, false); }
