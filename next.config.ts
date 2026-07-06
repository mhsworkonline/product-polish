import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Heavy audit tooling must run from node_modules at runtime, not be
  // bundled: Playwright resolves browser binaries relative to its install
  // and Lighthouse is ESM-only.
  serverExternalPackages: ["playwright", "lighthouse", "axe-core"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

export default nextConfig;
