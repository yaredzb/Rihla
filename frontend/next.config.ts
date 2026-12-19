import path from "node:path";
import type { NextConfig } from "next";

// The FastAPI backend (api/main.py) stays the source of truth. In development
// and when running `next start`, every /api request is proxied to it so the
// session cookie stays first-party.
const API = process.env.RIHLA_API ?? "http://127.0.0.1:8011";

const nextConfig: NextConfig = {
  // A self-contained server for the Docker image (see ../Dockerfile).
  output: "standalone",
  outputFileTracingRoot: path.resolve(__dirname),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API}/api/:path*` }];
  },
};

export default nextConfig;
