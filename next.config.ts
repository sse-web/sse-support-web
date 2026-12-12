import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["mongodb"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "cdn.discordapp.com" },
      { protocol: "https", hostname: "media.discordapp.net" },
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      { protocol: "https", hostname: "sse-account.vercel.app" },
    ],
  },
  outputFileTracingIncludes: {
    "/api/endpoints": ["./src/app/api/**/route.ts"],
  },
};

export default nextConfig;
