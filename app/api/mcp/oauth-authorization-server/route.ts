import { authIssuer } from "@/lib/mcp/oauth";
import { supabaseEnv } from "@/lib/env";

/**
 * Fallback for MCP clients that look for the sign-in server's details on this site instead of following the
 * protected-resource metadata: passes through Supabase Auth's own OAuth 2.1 metadata unchanged.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const url = `${supabaseEnv().url.replace(/\/+$/, "")}/.well-known/oauth-authorization-server/auth/v1`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    return Response.json({ error: "unavailable", error_description: `The EventureOS sign-in server isn't switched on yet (${res.status}). Issuer: ${authIssuer()}` }, { status: 503 });
  }
  return new Response(await res.text(), {
    headers: { "content-type": "application/json", "access-control-allow-origin": "*", "cache-control": "public, max-age=300" },
  });
}
