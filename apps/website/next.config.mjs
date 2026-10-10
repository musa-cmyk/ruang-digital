/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    '@ruang-digital/ui',
    '@ruang-digital/types',
    '@ruang-digital/config',
  ],
};

export default nextConfig;
