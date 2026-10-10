/** @type {import('next').NextConfig} */
if (process.env.NEXT_EXPORT === 'true') {
  throw new Error('Owner App FT2 requires a Next.js server runtime; static export cannot run authenticated Server Actions.');
}

const nextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    '@ruang-digital/ui',
    '@ruang-digital/types',
    '@ruang-digital/business',
    '@ruang-digital/config',
  ],
  allowedDevOrigins: [
    '*.run.app',
    '*.asia-southeast1.run.app',
    'localhost:8080',
    'localhost:3000',
  ],
};

export default nextConfig;
