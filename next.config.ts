import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next.js 16 defaults from create-next-app. Cache Components makes rendering
  // dynamic unless explicitly cached, which suits the release model: caching
  // must always be a deliberate decision (see docs/TECHNICAL_DECISIONS.md D1).
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
