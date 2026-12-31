import createMDX from '@next/mdx';
import type { NextConfig } from 'next';
import imageHosts from './src/lib/imageHosts.json';

const nextConfig: NextConfig = {
  pageExtensions: ['js', 'jsx', 'ts', 'tsx', 'md', 'mdx'],
  async headers() {
    const headers = [
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'same-origin' },
      { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
    ];
    return [
      { source: '/admin/:path*', headers },
      { source: '/api/admin/:path*', headers },
    ];
  },
  images: {
    // Shared with the admin screen so it only accepts image URLs next/image can render.
    remotePatterns: imageHosts.map((pattern) => ({ ...pattern, protocol: 'https' as const })),
    unoptimized: false,
    formats: ['image/webp', 'image/avif'],
  },
};


const withMDX = createMDX({});

export default withMDX(nextConfig);
