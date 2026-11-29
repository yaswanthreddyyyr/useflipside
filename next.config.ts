import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets a second dev server (scripts/dev-local.sh) run alongside `npm run dev`.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  devIndicators: false,
  // lib/place-index.ts reads the US places dataset from disk; ship it with the routes that search it.
  outputFileTracingIncludes: {
    "/api/places": ["./lib/data/us-places.json"],
    "/request": ["./lib/data/us-places.json"],
    "/demand": ["./lib/data/us-places.json"],
  },
};

export default nextConfig;
