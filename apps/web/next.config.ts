import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Allow Cloudflare quick tunnels (and similar) to load /_next assets in dev
  allowedDevOrigins: ['*.trycloudflare.com', 'localhost', '127.0.0.1'],
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
