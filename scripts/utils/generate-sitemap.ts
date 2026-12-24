#!/usr/bin/env node

import { readFile, writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { pathToFileURL } from 'url';

// Use the site's content functions via dynamic import
async function generateSitemapForSite(sitePath: string) {
  const { readdir } = await import('fs/promises');
  
  // Load site config
  const configPath = join(sitePath, 'site-config.json');
  let config: { siteDomain?: string };
  try {
    const configContent = await readFile(configPath, 'utf-8');
    config = JSON.parse(configContent);
  } catch {
    config = { siteDomain: '' };
  }
  
  const baseUrl = config.siteDomain 
    ? `https://${config.siteDomain}` 
    : 'https://example.com';
  
  // Import site's content functions
  // Use pathToFileURL for proper ESM import resolution
  const contentModulePath = pathToFileURL(join(sitePath, 'lib', 'content.ts')).href;
  const contentProcessorModulePath = pathToFileURL(join(sitePath, 'lib', 'content-processor.ts')).href;
  
  // Dynamic import with file:// URL for ESM
  const contentModule = await import(contentModulePath);
  const contentProcessorModule = await import(contentProcessorModulePath);
  
  const { generateStaticPathsForSite, getContentHierarchy } = contentModule;
  const { resolvePathToBaseSlug } = contentProcessorModule;
  
  // Get all static paths (includes all content types dynamically)
  const paths = await generateStaticPathsForSite(sitePath);
  
  // Get hierarchy to extract lastModified dates from content
  const hierarchy = await getContentHierarchy(sitePath);
  
  // Get content type names from config to filter out organizational pages
  let contentTypeNames: Set<string> = new Set();
  try {
    const configContent = await readFile(configPath, 'utf-8');
    const fullConfig = JSON.parse(configContent);
    contentTypeNames = new Set(fullConfig.sheets?.map((sheet: any) => sheet.name) || []);
  } catch {
    // If config can't be read, continue without filtering
  }
  
  // Remove duplicates and ensure root path is included
  // Also filter out organizational pages whose PageSlug matches a content type name
  const uniquePaths = Array.from(new Set([
    '/', // Always include root
    ...paths.filter((p: string) => {
      if (p === '/') return false; // Already included above
      // CMS root row uses PageSlug "home" but the live URL is /
      if (p === '/home' || p === '/home/') return false;
      
      // Filter out organizational pages that match content type names
      // These are pages like "blogcategories" that are just organizational, not actual content.
      // Keep real listing pages such as /episodes even when a sheet is also named episodes.
      const normalizedPath = p.startsWith('/') ? p.slice(1) : p;
      const pathSegments = normalizedPath.split('/');
      const lastSegment = pathSegments[pathSegments.length - 1];

      if (!contentTypeNames.has(lastSegment)) {
        return true;
      }

      try {
        const baseSlug = resolvePathToBaseSlug(hierarchy, p);
        const page = baseSlug ? hierarchy[baseSlug] : null;
        return Boolean(page && page.Status === 'Published' && page.PageTitle);
      } catch {
        return false;
      }
    }),
  ]));
  
  // Generate XML sitemap
  const urls = uniquePaths.map((path) => {
    // Ensure URL ends with trailing slash
    let url = path === '/' ? baseUrl : `${baseUrl}${path}`;
    if (!url.endsWith('/')) {
      url += '/';
    }
    
    // Try to get lastModified from content if available
    let lastModified = new Date().toISOString();
    try {
      const baseSlug = resolvePathToBaseSlug(hierarchy, path);
      if (baseSlug && hierarchy[baseSlug]) {
        const page = hierarchy[baseSlug];
        // Use UpdateDate if available, otherwise PublishDate, otherwise current date
        if (page.UpdateDate) {
          lastModified = new Date(page.UpdateDate).toISOString();
        } else if (page.PublishDate) {
          lastModified = new Date(page.PublishDate).toISOString();
        }
      }
    } catch {
      // If date parsing fails, use current date
    }
    
    const priority = path === '/' ? '1.0' : '0.8';
    const changeFreq = 'weekly';
    const lastmodDate = lastModified.split('T')[0]; // YYYY-MM-DD format
    
    return `  <url>
    <loc>${escapeXml(url)}</loc>
    <lastmod>${lastmodDate}</lastmod>
    <changefreq>${changeFreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
  }).join('\n');
  
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;
  
  // Save to public directory
  const publicDir = join(sitePath, 'public');
  await mkdir(publicDir, { recursive: true });
  const sitemapPath = join(publicDir, 'sitemap.xml');
  await writeFile(sitemapPath, xml, 'utf-8');
  
  console.log(`  ✓ Generated sitemap.xml with ${uniquePaths.length} URLs`);
  
  return sitemapPath;
}

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export { generateSitemapForSite };

