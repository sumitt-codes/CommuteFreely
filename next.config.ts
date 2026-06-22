import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname),
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "bengalurumetro.in",
        pathname: "/assets/images/**",
      },
      {
        protocol: "https",
        hostname: "delhimetrorail.org",
        pathname: "/images/**",
      },
      {
        protocol: "https",
        hostname: "bharatmetrolocator.com",
        pathname: "/assets/**",
      },
    ],
  },
};

export default nextConfig;
