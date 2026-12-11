import { MetadataRoute } from 'next';
import { generateStaticPathsForSite, getContentHierarchy } from '@/lib/content';
import { resolvePathToBaseSlug } from '@/lib/content-processor';
import { readFile } from 'fs/promises';
import { join } from 'path';
import { parseDate, isDateInPast } from '@/lib/date-utils';

async function getSiteConfig() {
  const configPath = join(process.cwd(), 'site-config.json');
  try {
    const config = await readFile(configPath, 'utf-8');
    return JSON.parse(config);
  } catch {
    return { siteDomain: '' };
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const sitePath = process.cwd();
  const config = await getSiteConfig();
  const baseUrl = config.siteDomain 
    ? `https://${config.siteDomain}` 
    : 'https://example.com';
  
  // Get all static paths (includes all content types dynamically)
  // generateStaticPathsForSite already includes all published pages from all content types
  const paths = await generateStaticPathsForSite(sitePath);
  
  // Get hierarchy to extract lastModified dates from content
  const hierarchy = await getContentHierarchy(sitePath);
  
  // Remove duplicates and ensure root path is included
  // Skip CMS root slug "home" (live URL is /) — dedicated routes like /slack-pack/ stay
  const uniquePaths = Array.from(new Set([
    '/', // Always include root
    ...paths.filter((p) => p !== '/' && p !== '/home' && p !== '/home/'),
  ]));
  
  // Generate sitemap entries with actual lastModified dates when available
  // Filter out future-dated blog posts (scheduled posts)
  const entries: MetadataRoute.Sitemap = uniquePaths
    .map((path) => {
      let url = path === '/' ? baseUrl : `${baseUrl}${path}`;
      // Match trailingSlash: true in next.config.js
      if (!url.endsWith('/')) {
        url += '/';
      }
      
      // Try to get lastModified from content if available
      let lastModified = new Date();
      let page: any = null;
      try {
        // Resolve path to base slug to find the page
        const baseSlug = resolvePathToBaseSlug(hierarchy, path);
        if (baseSlug && hierarchy[baseSlug]) {
          page = hierarchy[baseSlug];
          // Use UpdateDate if available, otherwise PublishDate, otherwise current date
          const updateDate = parseDate(page.UpdateDate);
          const publishDate = parseDate(page.PublishDate);
          if (updateDate) {
            lastModified = updateDate;
          } else if (publishDate) {
            lastModified = publishDate;
          }
        }
      } catch {
        // If date parsing fails, use current date
      }
      
      return {
        url,
        lastModified,
        changeFrequency: 'weekly' as const,
        priority: path === '/' ? 1.0 : 0.8,
        page, // Include page for filtering
      };
    })
    .filter((entry) => {
      // Filter out blog posts with future PublishDate
      if (entry.page) {
        const isBlogPost = !!entry.page.AuthorName || (!!entry.page.PublishDate && !!entry.page.Tags);
        if (isBlogPost && !isDateInPast(entry.page.PublishDate)) {
          return false; // Exclude scheduled posts
        }
      }
      return true;
    })
    .map(({ page, ...entry }) => entry); // Remove page from final entries
  
  return entries;
}

