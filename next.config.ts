import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // The factory and supplier workspaces are guarded on the client (the session
    // token lives in localStorage), so their layouts intentionally render a
    // route loader instead of {children} during the server render. Automatic
    // instant-navigation validation would always report those pages as dropped
    // segments; segments can still opt in explicitly with `export const instant = true`.
    instantInsights: {
      validationLevel: "manual-warning",
    },
  },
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
