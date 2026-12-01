import type { ContentItem, ContentHierarchy } from '@/lib/content-processor';
import { getFullPathForPage } from '@/lib/content-processor';
import { getChildPagesForParent, getContentHierarchy } from '@/lib/content';
import { isBlogPost } from '@/lib/content-utils';
import { isDateInPast, getDateForSorting } from '@/lib/date-utils';
import { getContentTypeNames } from '@/lib/config-utils';

/**
 * Filters out organizational/container pages that match content type names
 */
export async function filterOrganizationalPages(
  sitePath: string,
  children: ContentItem[]
): Promise<ContentItem[]> {
  try {
    const contentTypeNames = await getContentTypeNames(sitePath);
    
    return children.filter((child) => {
      const childSlug = child.PageSlug || '';
      const normalizedSlug = childSlug.startsWith('/') ? childSlug.slice(1) : childSlug;
      return !contentTypeNames.has(normalizedSlug);
    });
  } catch {
    return children;
  }
}

/**
 * Filters children to only include those that actually belong to the parent
 * Uses hierarchy relationships (ParentPageSlug) to determine correct children
 * This handles duplicate slugs by checking actual parent-child relationships
 */
export function filterChildrenByParent(
  children: ContentItem[],
  parentBaseSlug: string,
  hierarchy: ContentHierarchy
): ContentItem[] {
  // Normalize parent slug
  const normalizedParentSlug = parentBaseSlug.startsWith('/') ? parentBaseSlug : `/${parentBaseSlug}`;
  
  // Filter children to only those whose ParentPageSlug matches the parent
  return children.filter((child) => {
    if (!child.ParentPageSlug) return false;
    
    // Normalize child's ParentPageSlug for comparison
    const normalizedChildParentSlug = child.ParentPageSlug.startsWith('/') 
      ? child.ParentPageSlug 
      : `/${child.ParentPageSlug}`;
    
    // Check if child's ParentPageSlug matches the parent
    // This ensures we only show children that actually belong to this parent
    return normalizedChildParentSlug === normalizedParentSlug;
  });
}

/**
 * Filters out future-dated blog posts
 */
export function filterFutureBlogPosts(children: ContentItem[]): ContentItem[] {
  if (children.length === 0) return children;
  
  const firstChild = children[0];
  if (!isBlogPost(firstChild)) return children;
  
  return children.filter((child) => {
    if (isBlogPost(child)) {
      return isDateInPast(child.PublishDate);
    }
    return true;
  });
}

/**
 * Computes full paths for children by using their ParentPageSlug to build paths
 * This ensures correct paths even with duplicate slugs by using the known parent relationship
 * 
 * @param children - Children to compute paths for
 * @param hierarchy - Content hierarchy
 * @param currentParentFullPath - Full path of the current page (parent of these children)
 * @param currentParentBaseSlug - Base slug of the current page (for matching)
 */
export function computeFullPathsForChildren(
  children: ContentItem[],
  hierarchy: ContentHierarchy,
  currentParentFullPath: string,
  currentParentBaseSlug: string
): ContentItem[] {
  // Normalize current parent base slug for comparison
  const normalizedCurrentParentBaseSlug = currentParentBaseSlug.startsWith('/') 
    ? currentParentBaseSlug 
    : `/${currentParentBaseSlug}`;
  
  return children.map((child) => {
    // Get base slug
    const baseSlug = child.PageSlug || '/';
    const normalizedBaseSlug = baseSlug.startsWith('/') ? baseSlug : `/${baseSlug}`;
    
    // If child's ParentPageSlug matches the current parent's base slug,
    // use the current parent's full path directly (avoids duplicate slug lookup issues)
    // Otherwise, recursively build parent path
    let fullPath: string;
    
    if (child.ParentPageSlug && child.ParentPageSlug !== '/') {
      // Normalize child's parent slug for comparison
      const normalizedChildParentSlug = child.ParentPageSlug.startsWith('/') 
        ? child.ParentPageSlug 
        : `/${child.ParentPageSlug}`;
      
      if (normalizedChildParentSlug === normalizedCurrentParentBaseSlug) {
        // Child's parent is the current page, use current parent's full path directly
        const parentSegments = currentParentFullPath === '/' ? [] : currentParentFullPath.split('/').filter(Boolean);
        const childSegment = normalizedBaseSlug === '/' ? '' : normalizedBaseSlug.split('/').filter(Boolean).pop() || '';
        fullPath = parentSegments.length > 0
          ? `/${parentSegments.join('/')}/${childSegment}`
          : `/${childSegment}`;
      } else {
        // Child's parent is different, recursively build parent path
        const parentFullPathBuilt = getFullPathForPage(hierarchy, normalizedChildParentSlug);
        const parentSegments = parentFullPathBuilt === '/' ? [] : parentFullPathBuilt.split('/').filter(Boolean);
        const childSegment = normalizedBaseSlug === '/' ? '' : normalizedBaseSlug.split('/').filter(Boolean).pop() || '';
        fullPath = parentSegments.length > 0
          ? `/${parentSegments.join('/')}/${childSegment}`
          : `/${childSegment}`;
      }
    } else {
      // No parent, use base slug
      fullPath = normalizedBaseSlug;
    }
    
    return {
      ...child,
      PageSlug: fullPath,
      _baseSlug: normalizedBaseSlug,
    };
  });
}

/**
 * Sorts blog posts by PublishDate (newest first)
 */
export function sortBlogPosts(children: ContentItem[]): ContentItem[] {
  if (children.length === 0) return children;
  
  const firstChild = children[0];
  if (!isBlogPost(firstChild)) return children;
  
  return [...children].sort((a, b) => {
    const dateA = getDateForSorting(a.PublishDate);
    const dateB = getDateForSorting(b.PublishDate);
    const timeA = dateA ? dateA.getTime() : 0;
    const timeB = dateB ? dateB.getTime() : 0;
    return timeB - timeA; // Descending order (newest first)
  });
}

/**
 * Processes children: filters, computes paths, and sorts
 */
export async function processChildren(
  sitePath: string,
  pageBaseSlug: string,
  parentFullPath: string
): Promise<ContentItem[]> {
  const { getChildPagesForParent } = await import('@/lib/content');
  const hierarchy = await getContentHierarchy(sitePath);
  
  let children = await getChildPagesForParent(sitePath, pageBaseSlug);
  
  // Filter to only children that actually belong to this parent
  children = filterChildrenByParent(children, pageBaseSlug, hierarchy);
  
  // Filter organizational pages
  children = await filterOrganizationalPages(sitePath, children);
  
  // Compute full paths using parent's full path (ensures correct paths with duplicate slugs)
  children = computeFullPathsForChildren(children, hierarchy, parentFullPath, pageBaseSlug);
  
  // Filter future blog posts
  children = filterFutureBlogPosts(children);
  
  // Sort blog posts
  children = sortBlogPosts(children);
  
  return children;
}

