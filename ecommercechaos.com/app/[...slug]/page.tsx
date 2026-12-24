import { getPage, getBreadcrumbsForPage } from '@/lib/content';
import { ContentDisplay } from '@/components/ContentDisplay';
import { CharactersSection } from '@/components/CharactersSection';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getLayoutForContentType } from '@/lib/content-types';
import { layouts } from '@/components/layouts';
import { generateAllStaticParams } from '@/lib/static-params-utils';
import { generatePageMetadata } from '@/lib/metadata-utils';
import { parsePagination, shouldExcludePath } from '@/lib/path-utils';
import { processChildren } from '@/lib/child-processing-utils';
import { determineDisplayContentType } from '@/lib/content-type-utils';
import { getItemsPerPage, getSiteConfig } from '@/lib/config-utils';
import { isBlogPost } from '@/lib/content-utils';
import { isDateInPast } from '@/lib/date-utils';
import type { ContentItem } from '@/lib/content-processor';
import { VideoCategoryPage } from '@/components/VideoCategoryPage';

// Do not export dynamicParams with output:'export' — Next 14 next-dev
// falsely reports generateStaticParams as missing (vercel/next.js#56253).
// Production static export still uses generateStaticParams below.

interface PageProps {
  params: { slug: string[] };
}

export async function generateStaticParams(): Promise<Array<{ slug: string[] }>> {
  return generateAllStaticParams();
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = params;
  const slugArray = slug || [];
  const pageSlug = slug ? `/${slug.join('/')}` : '/';
  const sitePath = process.cwd();
  
  // Early validation - if path should be excluded, return basic metadata
  if (shouldExcludePath(pageSlug, slugArray)) {
    return {
      title: '404 - Page Not Found',
      description: 'The page you are looking for does not exist.',
    };
  }
  
  const page = await getPage(sitePath, pageSlug);
  return generatePageMetadata(sitePath, pageSlug, page || null);
}

export default async function DynamicPage({ params }: PageProps) {
  const { slug } = params;
  const slugArray = slug || [];
  const sitePath = process.cwd();
  
  // Early validation - check if path should be excluded before processing
  const tentativeSlug = slug ? `/${slug.join('/')}` : '/';
  if (shouldExcludePath(tentativeSlug, slugArray)) {
    notFound();
  }
  
  // Parse pagination from slug
  const pagination = parsePagination(slugArray);
  const currentPage = pagination?.currentPage ?? 1;
  const pageSlug = pagination?.pageSlug ?? tentativeSlug;
  
  // Validate path again after pagination parsing
  if (shouldExcludePath(pageSlug, slugArray)) {
    notFound();
  }
  
  // Get page
  const page = await getPage(sitePath, pageSlug);
  
  // Validate page exists and is published
  if (!page || page.Status !== 'Published') {
    notFound();
  }
  
  // Check if this is a scheduled blog post (future publish date)
  if (isBlogPost(page) && !isDateInPast(page.PublishDate)) {
    notFound();
  }

  // Get content type and layout
  const { getContentTypeForPage } = await import('@/lib/content');
  const contentType = await getContentTypeForPage(sitePath, page.PageSlug);
  const layoutName = contentType ? getLayoutForContentType(contentType) : 'default';
  const Layout = layouts[layoutName as keyof typeof layouts] || layouts.default;

  // Transform competitor pages to the format expected by CompetitorsLayout
  let transformedPage: ContentItem & { competitor?: any; children?: ContentItem[] } = page;
  if (layoutName === 'competitors') {
    const { transformCompetitorPage } = await import('@/lib/competitor-transform');
    transformedPage = transformCompetitorPage(page);
  }

  // Use hierarchy to determine and display children
  // Children are already linked in page.children via ParentPageSlug relationships
  // page.PageSlug is the base slug from hierarchy (e.g., /our-updates), not the full path
  const pageBaseSlug = page.PageSlug.startsWith('/') ? page.PageSlug : `/${page.PageSlug}`;
  
  let displayChildren: ContentItem[] = [];
  if (page.children && page.children.length > 0) {
    const { 
      computeFullPathsForChildren, 
      filterOrganizationalPages,
      filterChildrenByParent,
      filterFutureBlogPosts,
      sortBlogPosts
    } = await import('@/lib/child-processing-utils');
    const { getContentHierarchy } = await import('@/lib/content');
    
    const hierarchy = await getContentHierarchy(sitePath);
    let hierarchyChildren = page.children;
    
    // Filter to only children that actually belong to this parent (handles duplicate slugs)
    // Use pageBaseSlug (base slug from hierarchy) not pageSlug (full path from URL)
    hierarchyChildren = filterChildrenByParent(hierarchyChildren, pageBaseSlug, hierarchy);
    
    // Filter organizational pages
    hierarchyChildren = await filterOrganizationalPages(sitePath, hierarchyChildren);
    
    // Use the current page's full path from URL as parent path
    // This ensures correct paths even with duplicate slugs (we already know the correct path from URL)
    // pageSlug is the full path from URL (e.g., /help/our-updates), not the base slug
    const parentFullPath = pageSlug;
    
    // Compute full paths using parent's full path (ensures correct paths with duplicate slugs)
    hierarchyChildren = computeFullPathsForChildren(hierarchyChildren, hierarchy, parentFullPath, pageBaseSlug);
    
    // Filter future blog posts
    hierarchyChildren = filterFutureBlogPosts(hierarchyChildren);
    
    // Sort blog posts
    hierarchyChildren = sortBlogPosts(hierarchyChildren);
    
    displayChildren = hierarchyChildren;
  } else {
    // Fallback to retrieving children if not in hierarchy
    // Use pageSlug (full path from URL) as parent path
    displayChildren = await processChildren(sitePath, pageBaseSlug, pageSlug);
  }

  // Determine display content type
  const displayContentType = await determineDisplayContentType(
    sitePath,
    transformedPage,
    displayChildren,
    contentType
  );

  // Get pagination and site config
  const itemsPerPage = await getItemsPerPage(sitePath, displayContentType);
  const config = await getSiteConfig(sitePath);
  const siteDomain = config.siteDomain || '';
    
  // Get breadcrumbs
  const breadcrumbs = await getBreadcrumbsForPage(sitePath, pageSlug);

  const isAboutPage =
    page.PageSlug === 'about' ||
    page.PageSlug === '/about' ||
    pageSlug === '/about' ||
    pageSlug === '/about/';

  if (contentType === 'videocategories') {
    const categorySlug = page.PageSlug.replace(/^\//, '');
    return <VideoCategoryPage categorySlug={categorySlug} />;
  }

  return (
    <>
      <Layout page={transformedPage}>
        <ContentDisplay 
          page={transformedPage} 
          children={displayChildren} 
          contentType={displayContentType} 
          breadcrumbs={breadcrumbs}
          siteDomain={siteDomain}
          currentPage={currentPage}
          itemsPerPage={itemsPerPage}
          basePath={pageSlug}
        />
      </Layout>
      {isAboutPage && <CharactersSection sitePath={sitePath} compact />}
    </>
  );
}

