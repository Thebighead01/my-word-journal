import type { NextConfig } from "next";

// Static export: the app is a client-rendered shell that talks to Supabase
// directly, so the same build runs as a PWA and inside Capacitor later.
// Cache Components and Partial Prefetching are not supported with export.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
