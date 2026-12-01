import type { ContentItem } from '@/lib/content-processor';

interface SchemaGenerationParams {
  page: ContentItem;
  siteDomain: string;
  basePath: string;
}

/**
 * Generates Schema.org JSON-LD structured data based on Schema Type
 * Supports: WebSite, WebPage, Blog, ContactPage, and other Schema.org types
 */
export function generateSchemaOrgData({ page, siteDomain, basePath }: SchemaGenerationParams): object | null {
  if (!page['Schema Type']) {
    return null;
  }

  const schemaType = page['Schema Type'];
  const baseUrl = siteDomain ? `https://${siteDomain}` : '';
  const pathForUrl = basePath || page.PageSlug || '/';
  const pageUrl = baseUrl ? `${baseUrl}${pathForUrl}` : pathForUrl;
  
  const baseSchema: any = {
    '@context': 'https://schema.org',
    '@type': schemaType,
    name: page.PageTitle || page.MetaTitle || '',
    description: page['Meta Description'] || undefined,
  };

  if (baseUrl) {
    baseSchema.url = pageUrl;
  }

  const commonAuthorFields = page.AuthorName ? {
    author: {
      '@type': 'Person',
      name: page.AuthorName,
    }
  } : {};

  const commonDateFields = {
    ...(page.PublishDate && { datePublished: page.PublishDate }),
    ...(page.UpdateDate && { dateModified: page.UpdateDate }),
  };

  const commonKeywordFields = page.Tags ? {
    keywords: page.Tags.split(',').map(t => t.trim()).filter(Boolean).join(', '),
  } : {};

  switch (schemaType) {
    case 'WebSite':
      return {
        ...baseSchema,
        ...(baseUrl && { url: baseUrl }),
        ...(page['Meta Description'] && { description: page['Meta Description'] }),
      };

    case 'WebPage':
      return {
        ...baseSchema,
        ...(pageUrl && { url: pageUrl }),
        ...commonDateFields,
        ...commonAuthorFields,
      };

    case 'Blog':
      return {
        ...baseSchema,
        '@type': 'Blog',
        ...(pageUrl && { url: pageUrl }),
        ...commonDateFields,
      };

    case 'BlogPosting':
    case 'BlogPost':
      return {
        ...baseSchema,
        '@type': 'BlogPosting',
        ...(pageUrl && { url: pageUrl }),
        headline: page.PageTitle || page.MetaTitle || '',
        ...commonDateFields,
        ...commonAuthorFields,
        ...commonKeywordFields,
      };

    case 'ContactPage':
      return {
        ...baseSchema,
        '@type': 'ContactPage',
        ...(pageUrl && { url: pageUrl }),
        ...(page['Meta Description'] && { description: page['Meta Description'] }),
      };

    default:
      return {
        ...baseSchema,
        ...(pageUrl && { url: pageUrl }),
        ...commonDateFields,
        ...commonAuthorFields,
        ...commonKeywordFields,
      };
  }
}

/**
 * Generates BreadcrumbList schema.org data
 */
export function generateBreadcrumbSchema(
  breadcrumbs: Array<{ name: string; url: string }>,
  siteDomain: string
): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: siteDomain 
        ? `https://${siteDomain}${crumb.url}`
        : crumb.url,
    })),
  };
}

