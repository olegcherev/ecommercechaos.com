import { generateStaticPathsForSite, getPage, getChildPagesForParent, getContentTypeForPage } from '@/lib/content';
import { getPaginationConfig, getContentTypeNames } from '@/lib/config-utils';
import { shouldExcludePath } from '@/lib/path-utils';
import { isBlogPost } from '@/lib/content-utils';
import { isDateInPast } from '@/lib/date-utils';
import { filterOrganizationalPages, filterFutureBlogPosts } from '@/lib/child-processing-utils';

/**
 * Generates static params for all pages including pagination
 */
export async function generateAllStaticParams(): Promise<Array<{ slug: string[] }>> {
  const sitePath = process.cwd();
  const paths = await generateStaticPathsForSite(sitePath);
  const paginationConfig = await getPaginationConfig(sitePath);
  const params: Array<{ slug: string[] }> = [];

  // Generate base paths - filter out static assets and root path
  const baseParams = paths
    .filter((path) => path !== '/' && !shouldExcludePath(path)) // Exclude root path - handled by app/page.tsx
    .map((path) => {
      const slug = path.replace(/^\//, '').split('/').filter(Boolean);
      return { slug, path };
    })
    .filter(({ slug, path }) => {
      // Final safety check
      if (slug.length > 0 && slug[0] === 'images') {
        return false;
      }
      // Root CMS page uses PageSlug "home" but lives at / via app/page.tsx
      if (slug.length === 1 && slug[0] === 'home') {
        return false;
      }
      // Dedicated route at app/slack-pack/page.tsx — exclude from [...slug]
      if (slug.length === 1 && slug[0] === 'slack-pack') {
        return false;
      }
      // Exclude single-letter slugs (likely typos or invalid routes)
      if (slug.length === 1 && slug[0].length === 1) {
        return false;
      }
      return true;
    });

  params.push(...baseParams.map(({ slug }) => ({ slug })));

  // Root path (/) is handled by app/page.tsx, not by [...slug] route

  // Get all valid paths to check against
  const validPathsSet = new Set(paths.map(p => p.toLowerCase()));
  
  // Add common invalid paths that might be accessed (typos, truncated URLs, etc.)
  // These will be caught by shouldExcludePath and show 404, but need to be in params
  // to prevent build errors with static export
  const commonInvalidPaths = [
    // Single letters
    'p', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'z',
    // Common typos/truncations (add more as needed)
    'shoppin', 'shopp', 'cart', 'migrat', 'migra', 'optio', 'opt', 'pric', 'blo', 'fa', 'contac', 'abou', 'privac', 'term',
  ];
  
  commonInvalidPaths.forEach(invalidPath => {
    // Only add if it's not a valid path
    const pathLower = `/${invalidPath}`.toLowerCase();
    if (!validPathsSet.has(pathLower)) {
      // Check if it should be excluded (will return 404)
      if (shouldExcludePath(`/${invalidPath}`, [invalidPath])) {
        // Add to params to prevent build errors, but page will return 404
        if (!params.some(p => p.slug.length === 1 && p.slug[0] === invalidPath) && 
            !params.some(p => p.slug.join('/') === invalidPath)) {
          params.push({ slug: [invalidPath] });
        }
      }
    }
  });

  // Ensure canonical blog post URLs are generated as `/blog/<category>/<post>`.
  // Blog post rows store `ParentPageSlug` as the category and `PageSlug` as the post slug.
  // Relying on hierarchy alone can miss the `/blog` prefix.
  try {
    const { readFile } = await import('fs/promises');
    const { join } = await import('path');
    const blogpostsPath = join(sitePath, 'data', 'blogposts.json');
    const content = await readFile(blogpostsPath, 'utf-8');
    const posts = JSON.parse(content);
    const existingKeys = new Set(params.map((p) => p.slug.join('/')));

    if (Array.isArray(posts)) {
      for (const post of posts) {
        if (!post || post.Status !== 'Published' || !post.PageSlug) continue;
        if (isBlogPost(post) && !isDateInPast(post.PublishDate)) continue;

        const child = String(post.PageSlug).replace(/^\/+|\/+$/g, '');
        const parentRaw = post.ParentPageSlug ? String(post.ParentPageSlug).replace(/^\/+|\/+$/g, '') : '';
        if (!parentRaw) continue;

        const fullPath = `/blog/${parentRaw}/${child}`;
        if (shouldExcludePath(fullPath)) continue;
        const slug = fullPath.replace(/^\//, '').split('/').filter(Boolean);
        if (slug.length === 0) continue;

        const key = slug.join('/');
        if (!existingKeys.has(key)) {
          params.push({ slug });
          existingKeys.add(key);
        }
      }
    }
  } catch {
    // If blogpost canonical path expansion fails, continue with existing params.
  }

  // Generate pagination pages for pages with children (root page excluded - handled by app/page.tsx)
  for (const { path } of baseParams) {
    try {
      const page = await getPage(sitePath, path);
      if (!page || page.Status !== 'Published') continue;

      // Normalize the page slug to ensure it matches hierarchy keys
      const normalizedPageSlug = page.PageSlug.startsWith('/') ? page.PageSlug : `/${page.PageSlug}`;
      let children = await getChildPagesForParent(sitePath, normalizedPageSlug);
      if (children.length === 0) continue;

      // Filter out organizational/container pages
      children = await filterOrganizationalPages(sitePath, children);
      if (children.length === 0) continue;

      // Filter out future-dated blog posts
      children = filterFutureBlogPosts(children);
      if (children.length === 0) continue;

      // Determine content type from children
      let displayContentType: string | null = null;
      if (children.length > 0) {
        const firstChildSlug = children[0].PageSlug || '';
        const normalizedSlug = firstChildSlug.startsWith('/') ? firstChildSlug.slice(1) : firstChildSlug;
        displayContentType = await getContentTypeForPage(sitePath, normalizedSlug);
      }

      // Fallback to parent's content type
      if (!displayContentType) {
        displayContentType = await getContentTypeForPage(sitePath, page.PageSlug);
      }

      // Check if content type has pagination configured
      // Try exact match first, then case-insensitive match
      let itemsPerPage: number | undefined = paginationConfig[displayContentType || ''];
      if (!itemsPerPage && displayContentType) {
        const contentTypeLower = displayContentType.toLowerCase();
        itemsPerPage = Object.entries(paginationConfig).find(
          ([key]) => key.toLowerCase() === contentTypeLower
        )?.[1];
      }

      if (!displayContentType || !itemsPerPage || itemsPerPage <= 0) continue;
      const totalPages = Math.ceil(children.length / itemsPerPage);

      // Generate up to 10 pages per listing
      const maxPages = Math.min(totalPages, 10);
      for (let pageNum = 2; pageNum <= maxPages; pageNum++) {
        const slug = path.replace(/^\//, '').split('/').filter(Boolean);
        params.push({ slug: [...slug, 'page', pageNum.toString()] });
      }
    } catch {
      // Skip if there's an error
      continue;
    }
  }

  return params;
}

