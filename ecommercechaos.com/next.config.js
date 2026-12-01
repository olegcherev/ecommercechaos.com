/** @type {import('next').NextConfig} */
const nextConfig = {
  // Avoid Next 14 next-dev false positive:
  // "missing generateStaticParams" when output:export + dynamic routes.
  ...(process.env.NODE_ENV === 'production' ? { output: 'export' } : {}),
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
};

module.exports = nextConfig;
