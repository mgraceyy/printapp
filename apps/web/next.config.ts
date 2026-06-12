import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@printapp/types"],
};

export default nextConfig;