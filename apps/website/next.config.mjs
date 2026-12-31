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
    // Example pages run inside a frame of this site.
    { source: '/contoh/template/:path*', headers: [{ key: 'X-Frame-Options', value: 'SAMEORIGIN' }] },
    // Invoice links are secrets: keep them out of other sites' logs, search engines and shared caches.
    { source: '/bayar/:path*', headers: [{ key: 'Referrer-Policy', value: 'same-origin' }, { key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Cache-Control', value: 'private, no-store' }] },
    { source: '/demo/:token([0-9a-f]{64})', headers: [{ key: 'Referrer-Policy', value: 'same-origin' }, { key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Cache-Control', value: 'private, no-store' }] },
    { source: '/testimoni/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Cache-Control', value: 'private, no-store' }] },
  ],
  // Packages return once approved content exists (MASTER_PRD §18).
  redirects: async () => [
    // Links sent before 26 December 2026 use the old address. /api stays put: payment notices arrive there.
    { source: '/:path((?!api/).*)', has: [{ type: 'host', value: 'ruang-digital-eta.vercel.app' }], destination: 'https://ruangdigital-id.vercel.app/:path', permanent: false },
    { source: '/packages', destination: '/services', permanent: false },
  ],
};

export default nextConfig;
