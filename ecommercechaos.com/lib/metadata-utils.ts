import type { Metadata } from 'next';
import type { ContentItem } from '@/lib/content-processor';
import { getSiteConfig } from './config-utils';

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
  const pageUrl = baseUrl ? `${baseUrl}${pageSlug}` : pageSlug;

  const title = page.MetaTitle || page.PageTitle || 'Page';
  const description = page['Meta Description'] || undefined;

  // Get Featured Image (for blog posts)
  const featuredImage = page['Featured Image'] || null;
  const ogImage = featuredImage
    ? featuredImage.startsWith('http')
      ? featuredImage
      : `${baseUrl}${featuredImage.startsWith('/') ? featuredImage : `/${featuredImage}`}`
    : baseUrl
    ? `${baseUrl}/favicon-96x96.png`
    : '/favicon-96x96.png';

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
          height: 630,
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

