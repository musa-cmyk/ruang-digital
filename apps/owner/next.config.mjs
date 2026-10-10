/** @type {import('next').NextConfig} */
const isExport = process.env.NEXT_EXPORT === 'true';

const nextConfig = {
  ...(isExport ? { output: 'export' } : {}),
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
