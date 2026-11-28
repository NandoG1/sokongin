import path from "node:path";
import type { NextConfig } from "next";

// FastAPI backend. The browser never calls it directly: /api/* is rewritten to it, so
// the session cookie and Google OAuth redirects all live on this app's origin.
const API_INTERNAL_URL = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:8010";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Pin the project root: a stray package-lock.json in the user's home folder
  // would otherwise make Turbopack guess the wrong workspace root.
  turbopack: {
    root: path.join(__dirname),
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_INTERNAL_URL}/api/:path*` }];
  },
};

export default nextConfig;
