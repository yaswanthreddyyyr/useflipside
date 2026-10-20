import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets a second dev server (scripts/dev-local.sh) run alongside `npm run dev`.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  devIndicators: false,
};

export default nextConfig;
