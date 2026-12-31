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
    // The site moved to Cloudflare on 27 December 2026. Old links keep working; /api and /_next stay for pages still open here.
    // Temporary on purpose: remove these lines and deploy to bring the site back to Vercel.
    ...['ruangdigital-id.vercel.app', 'ruang-digital-eta.vercel.app'].map((value) => ({ source: '/:path((?!api/|_next/).*)', has: [{ type: 'host', value }], destination: 'https://ruangdigital-id.pages.dev/:path', permanent: false })),
    { source: '/packages', destination: '/services', permanent: false },
  ],
};

export default nextConfig;
