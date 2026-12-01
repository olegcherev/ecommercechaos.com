/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  trailingSlash: true,
  images: {
    unoptimized: true
  },
  experimental: {
    newNextLinkBehavior: true,
    scrollRestoration: true
  }
}

module.exports = nextConfig
