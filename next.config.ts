import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    optimizePackageImports: ["@reduxjs/toolkit", "@tanstack/react-query"],
  },
  sassOptions: {
    includePaths: ["src"],
  },
  output: 'standalone',
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  // // Disable Link prefetch by default
  // async rewrites() {
  //   return [];
  // },
  // // Disable automatic static optimization for dynamic pages
  // poweredByHeader: false,
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
