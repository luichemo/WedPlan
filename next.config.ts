import type { NextConfig } from "next";
import path from "path";
const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  serverExternalPackages: ["better-sqlite3", "archiver"],
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
};
export default nextConfig;
