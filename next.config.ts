import type { NextConfig } from "next";
import path from "path";

// GitHub Pages serves the site from /<repo>; the deploy workflow sets BASE_PATH.
const basePath = process.env.BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  outputFileTracingRoot: path.join(__dirname),
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};
export default nextConfig;
