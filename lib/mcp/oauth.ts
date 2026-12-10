import "server-only";
import { supabaseEnv } from "@/lib/env";

/**
 * Sign-in for the MCP connector uses Supabase Auth's own OAuth 2.1 server (with dynamic client registration),
 * so the AI app receives a normal Supabase user token and Row Level Security applies.
 * Docs: https://supabase.com/docs/guides/auth/oauth-server/mcp-authentication
 */
export const MCP_SCOPES = ["email"];

export function authIssuer() {
  return `${supabaseEnv().url.replace(/\/+$/, "")}/auth/v1`;
}

/** The public address of this deployment, from the request (works on www.eventureos.com.au and preview URLs). */
export function originOf(req: Request) {
  const u = new URL(req.url);
  const host = req.headers.get("x-forwarded-host") ?? u.host;
  const proto = req.headers.get("x-forwarded-proto") ?? u.protocol.replace(":", "");
  return `${proto}://${host}`;
}

export const resourceUrl = (req: Request) => `${originOf(req)}/api/mcp`;
export const resourceMetadataUrl = (req: Request) => `${originOf(req)}/.well-known/oauth-protected-resource/api/mcp`;

/** RFC 9728 Protected Resource Metadata */
export function protectedResourceMetadata(req: Request) {
  return {
    resource: resourceUrl(req),
    authorization_servers: [authIssuer()],
    bearer_methods_supported: ["header"],
    scopes_supported: MCP_SCOPES,
    resource_name: "EventureOS",
    resource_documentation: `${originOf(req)}/settings/ai-connector`,
  };
}
