import type { ContentItem } from '@/lib/content-processor';
import { getContentTypeForPage } from '@/lib/content';
import { isBlogPost } from '@/lib/content-utils';
import { getSiteConfig } from '@/lib/config-utils';

/**
 * Determines the display content type for a page
 * Uses children's content type if available, otherwise falls back to page's content type
 */
export async function determineDisplayContentType(
  sitePath: string,
  page: ContentItem,
  children: ContentItem[],
  pageContentType: string | null
): Promise<string | null> {
  if (children.length === 0) {
    return pageContentType;
  }

  const firstChild = children[0];
  
  // If page is a helpcategory, its children are helparticles
  if (pageContentType === 'helpcategories') {
    try {
      const config = await getSiteConfig(sitePath);
      if (config.sheets?.some((sheet) => sheet.name === 'helparticles')) {
        return 'helparticles';
      }
    } catch {
      // If config can't be read, continue with content type lookup
    }
  }
  
  // If page is a video category, its children are episodes
  if (pageContentType === 'videocategories') {
    try {
      const config = await getSiteConfig(sitePath);
      if (config.sheets?.some((sheet) => sheet.name === 'episodes')) {
        return 'episodes';
      }
    } catch {
      // If config can't be read, continue with content type lookup
    }
  }

  // If page is a blogcategory, its children are blogposts
  if (pageContentType === 'blogcategories') {
    try {
      const config = await getSiteConfig(sitePath);
      if (config.sheets?.some((sheet) => sheet.name === 'blogposts')) {
        return 'blogposts';
      }
    } catch {
      // If config can't be read, continue with content type lookup
    }
  }
  
  // Check if children are blog posts by their properties
  if (isBlogPost(firstChild)) {
    // Check if "blogposts" exists in config
    try {
      const config = await getSiteConfig(sitePath);
      if (config.sheets?.some((sheet) => sheet.name === 'blogposts')) {
        return 'blogposts';
      }
    } catch {
      // If config can't be read, continue with content type lookup
    }
  }
  
  // Try to get content type from the first child (regardless of pageContentType)
  // This ensures we can detect helpcategories, blogcategories, etc. even when pageContentType is null
  const baseSlugForLookup = (firstChild as any)._baseSlug || firstChild.PageSlug;
  const normalizedSlugForLookup = baseSlugForLookup.startsWith('/') 
    ? baseSlugForLookup.slice(1) 
    : baseSlugForLookup;
  
  // Try multiple slug formats
  let firstChildContentType = await getContentTypeForPage(sitePath, normalizedSlugForLookup);
  
  if (!firstChildContentType) {
    const slugWithSlash = `/${normalizedSlugForLookup}`;
    firstChildContentType = await getContentTypeForPage(sitePath, slugWithSlash);
  }
  
  if (!firstChildContentType && baseSlugForLookup !== normalizedSlugForLookup) {
    firstChildContentType = await getContentTypeForPage(sitePath, baseSlugForLookup);
  }
  
  if (firstChildContentType) {
    // If we found 'helparticles', verify it exists in config and return it
    if (firstChildContentType === 'helparticles') {
      try {
        const config = await getSiteConfig(sitePath);
        if (config.sheets?.some((sheet) => sheet.name === 'helparticles')) {
          return 'helparticles';
        }
      } catch {
        // If config can't be read, continue with the found content type
      }
    }
    // If we found 'helpcategories', verify it exists in config and return it
    if (firstChildContentType === 'helpcategories') {
      try {
        const config = await getSiteConfig(sitePath);
        if (config.sheets?.some((sheet) => sheet.name === 'helpcategories')) {
          return 'helpcategories';
        }
      } catch {
        // If config can't be read, continue with the found content type
      }
    }
    // If we found 'blogcategories', verify it exists in config and return it
    if (firstChildContentType === 'blogcategories') {
      try {
        const config = await getSiteConfig(sitePath);
        if (config.sheets?.some((sheet) => sheet.name === 'blogcategories')) {
          return 'blogcategories';
        }
      } catch {
        // If config can't be read, continue with the found content type
      }
    }
    return firstChildContentType;
  }
  
  // Fallback: Check if child's path includes '/help/' to identify as help article or help category
  const childPath = (firstChild as any)._baseSlug || firstChild.PageSlug || '';
  if (childPath.includes('/help/')) {
    try {
      const config = await getSiteConfig(sitePath);
      const pathSegments = childPath.split('/').filter(Boolean);
      
      // Help categories are typically direct children of /help (2 segments: help + category)
      if (pathSegments.length === 2 && pathSegments[0] === 'help') {
        if (config.sheets?.some((sheet) => sheet.name === 'helpcategories')) {
          return 'helpcategories';
        }
      }
      
      // Help articles are nested deeper (3+ segments: help + category + article)
      // Or if the pageContentType is 'helpcategories', the children are likely helparticles
      if (pathSegments.length >= 3 && pathSegments[0] === 'help') {
        if (config.sheets?.some((sheet) => sheet.name === 'helparticles')) {
          return 'helparticles';
        }
      }
      
      // Also check if pageContentType is 'helpcategories' - then children are helparticles
      if (pageContentType === 'helpcategories') {
        if (config.sheets?.some((sheet) => sheet.name === 'helparticles')) {
          return 'helparticles';
        }
      }
      
      // General fallback: if path includes /help/ and it's not a category, assume it's an article
      if (config.sheets?.some((sheet) => sheet.name === 'helparticles')) {
        return 'helparticles';
      }
    } catch {
      // If config can't be read, continue with pageContentType
    }
  }
  
  return pageContentType;
}

