import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sends the saved chatbots online with the project.
  outputFileTracingIncludes: { "/api/**": ["./data/sites.json"] },
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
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
};

export default nextConfig;
