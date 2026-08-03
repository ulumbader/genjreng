import type { NextConfig } from "next";

const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8001/api/v1";
const storageBaseUrl = apiBaseUrl.replace(/\/api\/v1\/?$/, "/storage");

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/storage/:path*",
        destination: `${storageBaseUrl}/:path*`,
      },
    ];
  },
};

export default nextConfig;
