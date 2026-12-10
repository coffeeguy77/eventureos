import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // pdf.js (inside unpdf, used to read supplier invoices) must stay a normal Node dependency on the server
  serverExternalPackages: ["unpdf"],
  // Menu-from-photo uploads can be a few MB — Next's default 1 MB cap was rejecting them.
  // The photos get downscaled before upload, so 12 MB is plenty of headroom.
  // MCP connector sign-in discovery (RFC 9728 / RFC 8414) — served by app/api/mcp/*
  async rewrites() {
    return [
      { source: "/.well-known/oauth-protected-resource", destination: "/api/mcp/oauth-protected-resource" },
      { source: "/.well-known/oauth-protected-resource/api/mcp", destination: "/api/mcp/oauth-protected-resource" },
      { source: "/.well-known/oauth-authorization-server", destination: "/api/mcp/oauth-authorization-server" },
      { source: "/.well-known/oauth-authorization-server/api/mcp", destination: "/api/mcp/oauth-authorization-server" },
    ];
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "12mb",
    },
  },
};

export default nextConfig;
