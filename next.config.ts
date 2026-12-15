import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // NOTE: no "output: standalone" — Vercel handles Next.js output itself and
  // standalone mode breaks its static asset serving (blank page after deploy).
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
};

export default nextConfig;
