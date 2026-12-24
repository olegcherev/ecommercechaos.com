import { readFile } from 'fs/promises';
import { join } from 'path';
import {
  buildHierarchy,
  getPageBySlug,
  getRootPages,
  getChildPages,
  generatePaths,
  getFullPathForPage,
  type ContentHierarchy,
  type ContentItem,
} from './content-processor';
import { getDateForSorting, isDateInPast } from './date-utils';

let cachedHierarchy: ContentHierarchy | null = null;
let cachedDataDir: string | null = null;
let cachedContentTypeMap: Map<string, string> | null = null;

/**
 * Loads and caches content hierarchy from data files
 * Also tracks which content type (sheet) each item came from
 */
async function loadContentHierarchy(dataDir: string): Promise<{
  hierarchy: ContentHierarchy;
  contentTypeMap: Map<string, string>;
}> {
  // Return cached if same data directory
  if (cachedHierarchy && cachedDataDir === dataDir && cachedContentTypeMap) {
    return { hierarchy: cachedHierarchy, contentTypeMap: cachedContentTypeMap };
  }

  const { readdir } = await import('fs/promises');
  const files = await readdir(dataDir);
  const jsonFiles = files.filter((f) => f.endsWith('.json'));

  // Combine all content types into one hierarchy
  const allContent: ContentItem[] = [];
  const contentTypeMap = new Map<string, string>();

  for (const file of jsonFiles) {
    // Skip non-content JSON files (like devactivity-comparison-data.json)
    // Characters are homepage/about sections only — not routed pages
    if (
      file === 'devactivity-comparison-data.json' ||
      file === 'characters.json'
    ) {
      continue;
    }
    
    const contentType = file.replace('.json', ''); // e.g., "pages" from "pages.json"
    const filePath = join(dataDir, file);
    const content = await readFile(filePath, 'utf-8');
    const parsed = JSON.parse(content);
    
    // Ensure parsed content is an array
    if (!Array.isArray(parsed)) {
      console.warn(`Skipping ${file}: expected array, got ${typeof parsed}`);
      continue;
    }
    
    const items: ContentItem[] = parsed;
    
    // Tag each item with its content type
    items.forEach((item) => {
      if (item.PageSlug) {
        // Store content type with both original slug and normalized slug
        contentTypeMap.set(item.PageSlug, contentType);
        // Also store with parent slug to handle duplicates (blogcategories vs helpcategories)
        if (item.ParentPageSlug) {
          const keyWithParent = `${item.ParentPageSlug}:${item.PageSlug}`;
          contentTypeMap.set(keyWithParent, contentType);
        }
      }
      allContent.push(item);
    });
  }

  const hierarchy = buildHierarchy(allContent, contentTypeMap);
  cachedHierarchy = hierarchy;
  cachedDataDir = dataDir;
  cachedContentTypeMap = contentTypeMap;
  
  return { hierarchy, contentTypeMap };
}

/**
 * Gets content hierarchy for a site
 */
export async function getContentHierarchy(
  sitePath: string
): Promise<ContentHierarchy> {
  const dataDir = join(sitePath, 'data');
  const { hierarchy } = await loadContentHierarchy(dataDir);
  return hierarchy;
}

/**
 * Gets content type for a page slug
 */
export async function getContentTypeForPage(
  sitePath: string,
  slug: string
): Promise<string | null> {
  const dataDir = join(sitePath, 'data');
  const { contentTypeMap } = await loadContentHierarchy(dataDir);
  
  // Try exact match first
  let contentType = contentTypeMap.get(slug);
  if (contentType) return contentType;
  
  // Try without leading slash (contentTypeMap uses original slugs without leading slash)
  const slugWithoutSlash = slug.startsWith('/') ? slug.slice(1) : slug;
  contentType = contentTypeMap.get(slugWithoutSlash);
  if (contentType) return contentType;
  
  // Try with leading slash
  const slugWithSlash = slug.startsWith('/') ? slug : `/${slug}`;
  return contentTypeMap.get(slugWithSlash) || null;
}

/**
 * Gets a page by slug
 */
export async function getPage(
  sitePath: string,
  slug: string
): Promise<(ContentItem & { children: ContentItem[] }) | undefined> {
  const hierarchy = await getContentHierarchy(sitePath);
  return getPageBySlug(hierarchy, slug);
}

/**
 * Gets the root page for a site
 * First tries to find a page with PageSlug === '/'
 * If not found, looks for any page with no ParentPageSlug (or ParentPageSlug === '/')
 * Returns the root page even if its PageSlug isn't exactly '/'
 */
export async function getRootPage(
  sitePath: string
): Promise<(ContentItem & { children: ContentItem[] }) | undefined> {
  const hierarchy = await getContentHierarchy(sitePath);
  
  // First try to find a page with PageSlug === '/'
  const rootBySlug = getPageBySlug(hierarchy, '/');
  if (rootBySlug) {
    return rootBySlug;
  }
  
  // This site stores the homepage as PageSlug "home"
  const homePage = getPageBySlug(hierarchy, 'home');
  if (homePage) {
    return homePage;
  }

  // If not found, look for any page with no ParentPageSlug (or ParentPageSlug === '/')
  const rootPages = getRootPages(hierarchy);
  if (rootPages.length > 0) {
    // Return the first root page found from hierarchy (which includes children)
    const firstRootPage = rootPages[0];
    const rootPageFromHierarchy = hierarchy[firstRootPage.PageSlug];
    if (rootPageFromHierarchy) {
      return rootPageFromHierarchy;
    }
  }
  
  return undefined;
}

/**
 * Gets root pages
 */
export async function getRootPagesForSite(
  sitePath: string
): Promise<ContentItem[]> {
  const hierarchy = await getContentHierarchy(sitePath);
  return getRootPages(hierarchy);
}

/**
 * Gets child pages for a parent
 */
export async function getChildPagesForParent(
  sitePath: string,
  parentSlug: string
): Promise<ContentItem[]> {
  const hierarchy = await getContentHierarchy(sitePath);
  return getChildPages(hierarchy, parentSlug);
}

/**
 * Generates all static paths
 */
export async function generateStaticPathsForSite(
  sitePath: string
): Promise<string[]> {
  const hierarchy = await getContentHierarchy(sitePath);
  return generatePaths(hierarchy);
}

/**
 * Gets the full URL path for a page (including parent slugs)
 */
export async function getFullPathForPageSlug(
  sitePath: string,
  baseSlug: string
): Promise<string> {
  const hierarchy = await getContentHierarchy(sitePath);
  return getFullPathForPage(hierarchy, baseSlug);
}

/**
 * Gets breadcrumbs for a page (dynamic - works for all content types)
 * Returns array of { name, url } starting from home to current page
 * Uses the current page's full path to build breadcrumbs correctly, handling duplicate slugs
 */
export async function getBreadcrumbsForPage(
  sitePath: string,
  pageSlug: string
): Promise<Array<{ name: string; url: string }>> {
  const hierarchy = await getContentHierarchy(sitePath);
  const { getFullPathForPage } = await import('./content-processor');
  const breadcrumbs: Array<{ name: string; url: string }> = [];
  
  // Always start with home
  breadcrumbs.push({
    name: 'Root',
    url: '/',
  });
  
  // If pageSlug is root, return early
  if (pageSlug === '/') {
    return breadcrumbs;
  }
  
  // Build breadcrumbs by walking through the path segments
  // This ensures correct paths even with duplicate slugs
  const pathSegments = pageSlug.split('/').filter(Boolean);
  
  // Build breadcrumbs for each segment of the path
  for (let i = 0; i < pathSegments.length; i++) {
    // Build the path up to this segment
    const segmentPath = '/' + pathSegments.slice(0, i + 1).join('/');
    const segment = pathSegments[i];
    const baseSlug = `/${segment}`;
    
    // Find the page for this segment
    // For the first segment, look it up directly
    // For subsequent segments, find it in the parent's children
    let page: (ContentItem & { children: ContentItem[] }) | undefined;
    
    if (i === 0) {
      // First segment - look up directly in hierarchy
      page = hierarchy[baseSlug];
    } else {
      // Subsequent segments - find in parent's children
      const parentPath = '/' + pathSegments.slice(0, i).join('/');
      const parentBaseSlug = `/${pathSegments[i - 1]}`;
      const parent = hierarchy[parentBaseSlug];
      
      if (parent && parent.children) {
        // Find child with matching slug and correct parent
        page = parent.children.find(
          child => child.PageSlug === baseSlug && child.ParentPageSlug === parentBaseSlug
        ) as (ContentItem & { children: ContentItem[] }) | undefined;
        
        // If not found, try composite key
        if (!page) {
          const compositeKey = `${parentBaseSlug}:${baseSlug}`;
          page = hierarchy[compositeKey] as (ContentItem & { children: ContentItem[] }) | undefined;
        }
      }
    }
    
    // If page found, add to breadcrumbs using the segment path (which is the correct full path)
    if (page) {
      breadcrumbs.push({
        name: page.PageTitle || segment,
        url: segmentPath,
      });
    } else {
      // Fallback: if page not found, use segment path and segment name
      breadcrumbs.push({
        name: segment,
        url: segmentPath,
      });
    }
  }
  
  return breadcrumbs;
}

/**
 * Gets navigation items with children for header
 * Excludes root page (/) from navigation
 */
export async function getNavigationItems(sitePath: string) {
  const hierarchy = await getContentHierarchy(sitePath);
  const rootPages = getRootPages(hierarchy);
  
  // Filter out root page and map to nav items (without children dropdowns)
  const navItems = rootPages
    .filter((page) => {
      const slug = page.PageSlug || '/';
      return slug !== '/' && slug !== '';
    })
    .map((page) => ({
      slug: page.PageSlug || '/',
      PageTitle: page.PageTitle || null,
      children: [], // No dropdowns
    }));

  // Compute full paths for navigation items
  return Promise.all(navItems.map(async (item) => {
    const fullPath = await getFullPathForPageSlug(sitePath, item.slug);
    return {
      ...item,
      slug: fullPath,
    };
  }));
}

/**
 * Gets all blog categories from blogcategories.json and counts posts in each
 * Ensures all published categories are shown, even if they have 0 posts
 */
export async function getBlogCategories(sitePath: string): Promise<Array<{ category: string; slug: string; count: number }>> {
  const dataDir = join(sitePath, 'data');
  const { readFile } = await import('fs/promises');
  
  try {
    // First, load all published categories from blogcategories.json
    const blogcategoriesPath = join(dataDir, 'blogcategories.json');
    const categoryMap = new Map<string, { categoryName: string; count: number }>();
    
    try {
      const categoriesContent = await readFile(blogcategoriesPath, 'utf-8');
      const categories: ContentItem[] = JSON.parse(categoriesContent);
      
      // Initialize all published categories with 0 count
      categories.forEach((cat) => {
        if (cat.Status === 'Published' && cat.PageSlug) {
          const slug = `blogcategories/${cat.PageSlug}`;
          const categoryName = cat.PageTitle || cat.PageSlug;
          categoryMap.set(slug, { categoryName, count: 0 });
        }
      });
    } catch {
      // If blogcategories.json doesn't exist, we'll build from posts only
    }
    
    // Load blog posts and count posts per category
    const blogpostsPath = join(dataDir, 'blogposts.json');
    const content = await readFile(blogpostsPath, 'utf-8');
    const posts: ContentItem[] = JSON.parse(content);
    
    // Count posts by ParentPageSlug
    posts.forEach((post) => {
      if (post.Status === 'Published' && post.ParentPageSlug) {
        // Normalize the slug
        let categorySlug = post.ParentPageSlug;
        categorySlug = categorySlug.startsWith('/') ? categorySlug.slice(1) : categorySlug;
        
        // Only process blog category slugs
        if (categorySlug.startsWith('blogcategories/')) {
          // If category doesn't exist in map yet (from blogcategories.json), generate name from slug
          if (!categoryMap.has(categorySlug)) {
            // Generate category name from slug as fallback
            const categoryName = categorySlug.replace('blogcategories/', '').replace(/-/g, ' ').split(' ').map(word => 
              word.charAt(0).toUpperCase() + word.slice(1)
            ).join(' ');
            categoryMap.set(categorySlug, { categoryName, count: 0 });
          }
          categoryMap.get(categorySlug)!.count++;
        }
      }
    });
    
    return Array.from(categoryMap.entries()).map(([slug, data]) => ({
      category: data.categoryName,
      slug: slug,
      count: data.count,
    }));
  } catch {
    return [];
  }
}

/**
 * Gets all blog posts (sorted by date, latest first)
 * Only returns posts whose parent category is actually a blogcategory (not helpcategory)
 */
export async function getAllBlogPosts(sitePath: string, limit?: number): Promise<ContentItem[]> {
  const dataDir = join(sitePath, 'data');
  const { readFile } = await import('fs/promises');
  
  try {
    const blogpostsPath = join(dataDir, 'blogposts.json');
    const content = await readFile(blogpostsPath, 'utf-8');
    const posts: ContentItem[] = JSON.parse(content);
    
    // Get hierarchy to check parent content types
    const hierarchy = await getContentHierarchy(sitePath);
    const { contentTypeMap } = await loadContentHierarchy(dataDir);
    
    // Filter only published posts that are not scheduled for future
    // AND whose parent is a blogcategory (not helpcategory)
    const publishedPosts = posts.filter((post) => {
      if (post.Status !== 'Published') return false;
      // Exclude posts with future PublishDate (scheduled posts)
      if (!isDateInPast(post.PublishDate)) return false;
      
      // Check if parent is a blogcategory
      if (!post.ParentPageSlug) return false;
      
      // Get parent's content type from contentTypeMap
      // contentTypeMap uses original slugs (without leading slash)
      const parentSlug = post.ParentPageSlug.startsWith('/') 
        ? post.ParentPageSlug.slice(1) 
        : post.ParentPageSlug;
      const parentContentType = contentTypeMap.get(parentSlug);
      
      // Only include if parent is a blogcategory
      return parentContentType === 'blogcategories';
    });
    
    // Sort by PublishDate (latest first)
    publishedPosts.sort((a, b) => {
      const dateA = getDateForSorting(a.PublishDate);
      const dateB = getDateForSorting(b.PublishDate);
      const timeA = dateA ? dateA.getTime() : 0;
      const timeB = dateB ? dateB.getTime() : 0;
      return timeB - timeA; // Descending order (newest first)
    });
    
    // Limit results if specified
    return limit ? publishedPosts.slice(0, limit) : publishedPosts;
  } catch {
    return [];
  }
}

/**
 * Gets blog posts for a specific category
 */
export async function getBlogPostsByCategory(sitePath: string, categorySlug: string): Promise<ContentItem[]> {
  const dataDir = join(sitePath, 'data');
  const { readFile } = await import('fs/promises');
  
  try {
    const blogpostsPath = join(dataDir, 'blogposts.json');
    const content = await readFile(blogpostsPath, 'utf-8');
    const posts: ContentItem[] = JSON.parse(content);
    
    // Normalize the category slug (remove leading slash if present)
    const normalizedCategorySlug = categorySlug.startsWith('/') ? categorySlug.slice(1) : categorySlug;
    
    // Filter posts that belong to this category by matching ParentPageSlug
    return posts.filter((post) => {
      if (post.Status !== 'Published') return false;
      if (!post.ParentPageSlug) return false;
      
      // Match by parent slug (normalize both for comparison)
      const postParentSlug = post.ParentPageSlug;
      const normalizedPostParent = postParentSlug.startsWith('/') ? postParentSlug.slice(1) : postParentSlug;
      
      // Direct slug match
      return normalizedPostParent === normalizedCategorySlug;
    });
  } catch {
    return [];
  }
}

