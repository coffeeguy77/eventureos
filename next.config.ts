import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // pdf.js (inside unpdf, used to read supplier invoices) must stay a normal Node dependency on the server
  serverExternalPackages: ["unpdf"],
  // Menu-from-photo uploads can be a few MB — Next's default 1 MB cap was rejecting them.
  // The photos get downscaled before upload, so 12 MB is plenty of headroom.
  experimental: {
    serverActions: {
      bodySizeLimit: "12mb",
    },
  },
};

export default nextConfig;
