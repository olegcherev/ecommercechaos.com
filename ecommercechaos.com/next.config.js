const { readFileSync } = require('fs');
const { join } = require('path');

function videoRedirects() {
  try {
    const episodes = JSON.parse(
      readFileSync(join(__dirname, 'data', 'episodes.json'), 'utf-8')
    );
    if (!Array.isArray(episodes)) return [];
    return episodes.flatMap((episode) => {
      if (!episode || episode.Status !== 'Published' || !episode.PageSlug || !episode.ParentPageSlug) {
        return [];
      }
      const slug = String(episode.PageSlug).replace(/^\/+|\/+$/g, '');
      const parent = String(episode.ParentPageSlug).replace(/^\/+|\/+$/g, '');
      if (!slug || !parent || slug === parent) return [];
      return [
        {
          source: `/${slug}`,
          destination: `/${parent}/${slug}/`,
          permanent: true,
        },
        {
          source: `/${slug}/`,
          destination: `/${parent}/${slug}/`,
          permanent: true,
        },
      ];
    });
  } catch {
    return [];
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Avoid Next 14 next-dev false positive:
  // "missing generateStaticParams" when output:export + dynamic routes.
  ...(process.env.NODE_ENV === 'production' ? { output: 'export' } : {}),
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
  async redirects() {
    return videoRedirects();
  },
};

module.exports = nextConfig;
