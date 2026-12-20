import { authenticate, AuthFailure } from "@/lib/mcp/context";
import { handleRpc } from "@/lib/mcp/server";
import { MCP_SCOPES, resourceMetadataUrl } from "@/lib/mcp/oauth";

/** EventureOS MCP server (Streamable HTTP). Add https://www.eventureos.com.au/api/mcp as a custom connector in Claude. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, GET, OPTIONS",
  "access-control-allow-headers": "authorization, content-type, mcp-protocol-version, mcp-session-id",
  "access-control-expose-headers": "www-authenticate, mcp-session-id",
};

function unauthorized(req: Request, message: string) {
  return new Response(JSON.stringify({ error: "invalid_token", error_description: message }), {
    status: 401,
    headers: {
      ...CORS,
      "content-type": "application/json",
      "www-authenticate": `Bearer realm="EventureOS", resource_metadata="${resourceMetadataUrl(req)}", scope="${MCP_SCOPES.join(" ")}", error="invalid_token", error_description="${message.replace(/"/g, "'")}"`,
    },
  });
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "content-type": "application/json" } });

export async function POST(req: Request) {
  const auth = req.headers.get("authorization") ?? "";
  const token = /^Bearer\s+(.+)$/i.exec(auth)?.[1]?.trim();
  if (!token) return unauthorized(req, "Sign in to EventureOS to use this connector.");

  let ctx;
  try {
    ctx = await authenticate(token);
  } catch (e) {
    if (e instanceof AuthFailure) return unauthorized(req, e.message);
    console.error("[mcp] sign-in check failed:", e);
    return json({ jsonrpc: "2.0", id: null, error: { code: -32603, message: e instanceof Error ? e.message : "Sign-in check failed" } }, 500);
  }

  let body: unknown;
  try { body = await req.json(); }
  catch { return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400); }

  if (Array.isArray(body)) {
    const out = (await Promise.all(body.map((m) => handleRpc(m, ctx)))).filter(Boolean);
    return out.length ? json(out) : new Response(null, { status: 202, headers: CORS });
  }
  const out = await handleRpc(body as Parameters<typeof handleRpc>[0], ctx);
  return out ? json(out) : new Response(null, { status: 202, headers: CORS });
}

// Stateless server: no server-to-client stream.
export async function GET() {
  return new Response("Method Not Allowed", { status: 405, headers: { ...CORS, allow: "POST, OPTIONS" } });
}
export async function DELETE() {
  return new Response("Method Not Allowed", { status: 405, headers: { ...CORS, allow: "POST, OPTIONS" } });
}
export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
