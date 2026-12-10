import { protectedResourceMetadata } from "@/lib/mcp/oauth";

/** Served at /.well-known/oauth-protected-resource[/api/mcp] (see next.config.ts rewrites). */
export const dynamic = "force-dynamic";

export function GET(req: Request) {
  return Response.json(protectedResourceMetadata(req), {
    headers: { "access-control-allow-origin": "*", "cache-control": "public, max-age=300" },
  });
}
export function OPTIONS() {
  return new Response(null, { status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-methods": "GET, OPTIONS" } });
}
