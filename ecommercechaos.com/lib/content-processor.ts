import { ParsedRow } from './types';

export interface ContentItem extends ParsedRow {
  PageSlug: string;
  Status: string;
  PublishDate?: string | null;
  UpdateDate?: string | null;
  ParentPageSlug?: string | null;
  MetaTitle?: string | null;
  'Meta Description'?: string | null;
  'Robots Meta Tag'?: string | null;
  'Canonical URL'?: string | null;
  'Schema Type'?: string | null;
  'Primary Keyword'?: string | null;
  'Secondary Keywords'?: string | null;
  PageTitle?: string | null;
  MainContent?: string | null;
  AuthorName?: string | null;
  Category?: string | null;
  Tags?: string | null;
  [key: string]: string | null | undefined | any;
}

export interface ContentHierarchy {
  [slug: string]: ContentItem & {
    children: ContentItem[];
  };
}

/**
 * Normalizes a slug to ensure consistent format
 */
function normalizeSlug(slug: string | null | undefined): string | null {
  if (!slug || slug.trim() === '') {
    return null;
  }
  const trimmed = slug.trim();
  if (trimmed === '/' || trimmed === '') {
    return '/';
  }
  // Ensure it starts with /
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

/**
 * Resolves a parent slug to a base slug by checking if it exists in hierarchy
 * If the full path doesn't exist, tries to find the base slug by matching the last segment
 * Example: "/blog/industry-news" -> "/industry-news" if "/industry-news" exists in hierarchy
 */
function resolveParentSlugToBase(
  parentSlug: string | null,
  hierarchy: ContentHierarchy
): string | null {
  if (!parentSlug) {
    return null;
  }
  
  const normalized = normalizeSlug(parentSlug);
  if (!normalized) {
    return null;
  }
  
  // If exact match exists, use it
  if (hierarchy[normalized]) {
    return normalized;
  }
  
  // Try to resolve by matching the last segment
  // Example: "/blog/industry-news" -> try "/industry-news"
  const segments = normalized.split('/').filter(Boolean);
  if (segments.length > 1) {
    // Try matching from the end (most specific to least)
    for (let i = segments.length; i > 0; i--) {
      const candidateSlug = `/${segments.slice(i - 1).join('/')}`;
      if (hierarchy[candidateSlug]) {
        return candidateSlug;
      }
    }
  }
  
  // If no match found, return the normalized slug as-is
  // (might be a parent that doesn't exist yet, or will be created later)
  return normalized;
}

/**
 * Builds hierarchy from flat content array
 * Handles duplicate slugs by keeping the first occurrence and linking both to their parents
 */
export function buildHierarchy(
  content: ContentItem[],
  contentTypeMap?: Map<string, string>
): ContentHierarchy {
  const hierarchy: ContentHierarchy = {};
  const duplicateItems: Array<{ item: ContentItem; normalizedSlug: string; normalizedParent: string | null }> = [];
  
  // First pass: normalize and create all items
  // CRITICAL: Only include items with Status === 'Published'
  // This ensures that all pages in the hierarchy, and therefore all generated paths,
  // rendered pages, and displayed content are only Published items
  content.forEach((item) => {
    if (!item.PageSlug || item.Status !== 'Published') {
      return;
    }
    
    const normalizedSlug = normalizeSlug(item.PageSlug);
    if (!normalizedSlug) {
      return;
    }
    
    const normalizedParent = normalizeSlug(item.ParentPageSlug);
    
    // Check if an item with this slug already exists with a different parent
    // If so, store it separately to link later
    if (hierarchy[normalizedSlug] && hierarchy[normalizedSlug].ParentPageSlug !== normalizedParent) {
      // This is a duplicate slug with different parent - store for later linking
      duplicateItems.push({
        item,
        normalizedSlug,
        normalizedParent,
      });
    } else {
      // Normal case: add to hierarchy
      hierarchy[normalizedSlug] = {
        ...item,
        PageSlug: normalizedSlug,
        ParentPageSlug: normalizedParent,
        children: [],
      };
    }
  });
  
  // Second pass: resolve parent slugs to base slugs and link children to parents
  Object.values(hierarchy).forEach((item) => {
    const parentSlug = item.ParentPageSlug;
    if (parentSlug) {
      // Resolve the parent slug to a base slug that exists in hierarchy
      const resolvedParent = resolveParentSlugToBase(parentSlug, hierarchy);
      if (resolvedParent && hierarchy[resolvedParent]) {
        // Update the item's ParentPageSlug to the resolved base slug
        item.ParentPageSlug = resolvedParent;
        hierarchy[resolvedParent].children.push(item);
      }
    }
  });
  
  // Third pass: handle duplicate slugs by linking them to their parents
  // These items share the same slug but have different parents
  // We need to keep both: one in hierarchy by slug (for lookups), and link both to their parents
  duplicateItems.forEach(({ item, normalizedSlug, normalizedParent }) => {
    const resolvedParent = resolveParentSlugToBase(normalizedParent, hierarchy);
    if (resolvedParent && hierarchy[resolvedParent]) {
      // Create a duplicate item (same slug, different parent)
      // Store it with a composite key so we can look it up later if needed
      const compositeKey = `${resolvedParent}:${normalizedSlug}`;
      const duplicateItem: ContentItem & { children: ContentItem[] } = {
        ...item,
        PageSlug: normalizedSlug,
        ParentPageSlug: resolvedParent,
        children: [],
      };
      // Store in hierarchy with composite key
      hierarchy[compositeKey] = duplicateItem;
      // Also link to parent's children
      hierarchy[resolvedParent].children.push(duplicateItem);
    }
  });
  
  return hierarchy;
}

/**
 * Gets root-level pages (pages with no parent or parent is "/")
 */
export function getRootPages(hierarchy: ContentHierarchy): ContentItem[] {
  return Object.values(hierarchy).filter(
    (item) => !item.ParentPageSlug || item.ParentPageSlug === '/'
  );
}

/**
 * Gets all pages for a specific parent
 */
export function getChildPages(
  hierarchy: ContentHierarchy,
  parentSlug: string
): ContentItem[] {
  const normalizedParent = normalizeSlug(parentSlug) || '/';
  const parent = hierarchy[normalizedParent];
  return parent ? parent.children : [];
}

/**
 * Builds full path for a page by recursively including parent slugs
 * Example: /shopify with parent /portfolio -> /portfolio/shopify
 */
function buildFullPath(
  hierarchy: ContentHierarchy,
  baseSlug: string,
  visited: Set<string> = new Set()
): string {
  // Prevent infinite loops
  if (visited.has(baseSlug)) {
    return baseSlug;
  }
  visited.add(baseSlug);

  const page = hierarchy[baseSlug];
  if (!page) {
    return baseSlug;
  }

  // Root page or no parent
  if (!page.ParentPageSlug || page.ParentPageSlug === '/') {
    return baseSlug;
  }

  // Normalize parent slug before looking it up
  const normalizedParentSlug = normalizeSlug(page.ParentPageSlug);
  if (!normalizedParentSlug) {
    return baseSlug;
  }

  // Recursively build parent path
  const parentPath = buildFullPath(hierarchy, normalizedParentSlug, visited);
  
  // Extract slug segments (remove leading slash)
  const parentSegments = parentPath === '/' ? [] : parentPath.split('/').filter(Boolean);
  const childSegment = baseSlug === '/' ? '' : baseSlug.split('/').filter(Boolean).pop() || '';
  
  // Combine: /parent/child
  const fullPath = parentSegments.length > 0 
    ? `/${parentSegments.join('/')}/${childSegment}`
    : `/${childSegment}`;
  
  return fullPath;
}

/**
 * Resolves a full URL path back to the base PageSlug
 * Example: /portfolio/shopify -> /shopify
 */
export function resolvePathToBaseSlug(
  hierarchy: ContentHierarchy,
  fullPath: string
): string | null {
  const normalizedPath = normalizeSlug(fullPath);
  if (!normalizedPath) {
    return null;
  }

  // Root path
  if (normalizedPath === '/') {
    return '/';
  }

  // Split path into segments
  const segments = normalizedPath.split('/').filter(Boolean);
  
  // Try to find the page by matching from the end
  // This handles nested paths like /portfolio/shopify
  for (let i = segments.length; i > 0; i--) {
    const candidateSlug = `/${segments.slice(i - 1).join('/')}`;
    if (hierarchy[candidateSlug]) {
      return candidateSlug;
    }
  }

  // Fallback: try exact match
  if (hierarchy[normalizedPath]) {
    return normalizedPath;
  }

  return null;
}

/**
 * Gets a page by slug (supports both base slug and full path)
 */
export function getPageBySlug(
  hierarchy: ContentHierarchy,
  slug: string
): (ContentItem & { children: ContentItem[] }) | undefined {
  // First try direct lookup
  const normalizedSlug = normalizeSlug(slug) || '/';
  if (hierarchy[normalizedSlug]) {
    return hierarchy[normalizedSlug];
  }

  // If not found, try resolving as full path
  const baseSlug = resolvePathToBaseSlug(hierarchy, slug);
  if (baseSlug) {
    return hierarchy[baseSlug];
  }

  return undefined;
}

/**
 * Gets the full URL path for a page (including parent slugs)
 */
export function getFullPathForPage(
  hierarchy: ContentHierarchy,
  baseSlug: string
): string {
  return buildFullPath(hierarchy, baseSlug);
}

/**
 * Generates all possible paths from hierarchy (including parent paths)
 */
export function generatePaths(hierarchy: ContentHierarchy): string[] {
  const paths: string[] = [];
  const visited = new Set<string>();

  // Generate full path for each page in hierarchy
  Object.keys(hierarchy).forEach((baseSlug) => {
    const fullPath = buildFullPath(hierarchy, baseSlug, new Set());
    if (!visited.has(fullPath)) {
      paths.push(fullPath);
      visited.add(fullPath);
    }
  });

  // Sort: root first, then by depth
  return paths.sort((a, b) => {
    if (a === '/') return -1;
    if (b === '/') return 1;
    const depthA = a.split('/').filter(Boolean).length;
    const depthB = b.split('/').filter(Boolean).length;
    return depthA - depthB;
  });
}

