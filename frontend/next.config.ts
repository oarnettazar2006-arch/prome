import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_BUILD_TIME: new Date().toISOString() },
  cacheComponents: true,
  // The prepared dataset is read with `fs` (lib/data/index.ts): ship it with every API route.
  outputFileTracingIncludes: {
    "/api/**": ["./lib/data/generated/**/*.json"],
  },
  partialPrefetching: true,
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
