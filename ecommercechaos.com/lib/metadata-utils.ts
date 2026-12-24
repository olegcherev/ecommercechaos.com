import type { Metadata } from 'next';
import type { ContentItem } from '@/lib/content-processor';
import { getSiteConfig } from './config-utils';
import { SITE } from './site';

/**
 * Generates metadata for a page
 */
export async function generatePageMetadata(
  sitePath: string,
  pageSlug: string,
  page: ContentItem | null
): Promise<Metadata> {
  if (!page) {
    return {
      title: 'Page Not Found',
    };
  }

  const config = await getSiteConfig(sitePath);
  const siteDomain = config.siteDomain || '';
  const baseUrl = siteDomain ? `https://${siteDomain}` : '';
  const normalizedPath = pageSlug.endsWith('/') || pageSlug === '/' ? pageSlug : `${pageSlug}/`;
  const pageUrl = page['Canonical URL']
    || (baseUrl ? `${baseUrl}${normalizedPath}` : normalizedPath);

  const title = page.MetaTitle || page.PageTitle || 'Page';
  const description = page['Meta Description'] || undefined;

  // Prefer page Featured Image; fall back to site OG art
  const featuredImage = page['Featured Image'] || null;
  const ogImage = featuredImage
    ? featuredImage.startsWith('http')
      ? featuredImage
      : `${baseUrl}${featuredImage.startsWith('/') ? featuredImage : `/${featuredImage}`}`
    : baseUrl
    ? `${baseUrl}${SITE.ogImagePath}`
    : SITE.ogImagePath;

  return {
    title,
    description,
    robots: page['Robots Meta Tag'] || undefined,
    alternates: page['Canonical URL']
      ? {
          canonical: page['Canonical URL'],
        }
      : undefined,
    openGraph: {
      title,
      description,
      url: pageUrl,
      siteName: siteDomain || 'Site',
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 210,
          alt: title,
        },
      ],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  };
}

