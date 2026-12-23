const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ['@ruang-digital/ui', '@ruang-digital/types', '@ruang-digital/config', '@ruang-digital/business'],
  headers: async () => [
    { source: '/:path*', headers: securityHeaders },
    // Invoice links are secrets: keep them out of other sites' logs, search engines and shared caches.
    { source: '/bayar/:path*', headers: [{ key: 'Referrer-Policy', value: 'same-origin' }, { key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Cache-Control', value: 'private, no-store' }] },
  ],
  // Packages and portfolio return once approved content exists (MASTER_PRD §18, §29).
  redirects: async () => ['/packages', '/portfolio'].map(source => ({ source, destination: '/services', permanent: false })),
};

export default nextConfig;
