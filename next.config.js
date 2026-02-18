/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ['lh3.googleusercontent.com'],
  },
  experimental: {
    serverComponentsExternalPackages: ['better-sqlite3'],
  },
  transpilePackages: ['recharts'],
};

module.exports = nextConfig;
