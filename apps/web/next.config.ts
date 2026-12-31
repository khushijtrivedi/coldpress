import type { NextConfig } from "next";
const API_URL = process.env.API_URL ?? "http://localhost:4000";
const INGESTION_URL = process.env.INGESTION_URL ?? "http://localhost:4001";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Compression holds text back, so replies would show up all at once.
  compress: false,
  // The browser only talks to this site, so the visitor cookie just works.
  rewrites: async () => [
    { source: "/api/dashboard/:path*", destination: `${INGESTION_URL}/api/dashboard/:path*` },
    { source: "/api/:path*", destination: `${API_URL}/api/:path*` },
  ],
};

export default nextConfig;
