import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: __dirname,
  serverExternalPackages: ["pino"],
  // A page opened in the last 30 seconds shows again without a request.
  experimental: { staleTimes: { dynamic: 30 } },
};

export default nextConfig;
