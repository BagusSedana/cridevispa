import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Article form = 2 MB cover image + Markdown text + multipart overhead.
  experimental: { serverActions: { bodySizeLimit: '3mb' } },
  async rewrites() {
    return [{ source: '/google0a6bca9b0fd31cf8.html', destination: '/google-verification' }]
  },
  async redirects() {
    return [
      { source: '/artikel/:slug.html', destination: '/artikel/:slug', statusCode: 301 },
      { source: '/index.html', destination: '/', statusCode: 301 },
    ]
  },
  // Content-Security-Policy is set per request in src/proxy.ts (it needs a fresh nonce).
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
        ],
      },
    ]
  },
}

export default nextConfig
