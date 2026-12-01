'use client';

import type { ContentItem } from '@/lib/content-processor';
import { ContentCard } from './cards/ContentCard';
import { Pagination } from './Pagination';
import { usePagination } from '@/hooks/usePagination';

interface ChildrenListingProps {
  children: ContentItem[];
  currentPage?: number;
  itemsPerPage?: number | null;
  basePath?: string;
  contentType?: string | null;
}

/**
 * Determines the grid layout class based on children's properties
 * No hardcoded content types - uses content properties
 * Uses same detection logic as ContentCard for consistency
 */
function getGridLayout(children: ContentItem[]): string {
  // Check if children are blog posts: has AuthorName OR (PublishDate AND Tags)
  // This matches the detection logic in ContentCard.tsx
  const hasBlogPostChildren = children.some(child => 
    !!child.AuthorName || (!!child.PublishDate && !!child.Tags)
  );
  if (hasBlogPostChildren) {
    return "grid grid-cols-1 md:grid-cols-2 gap-8";
  }
  
  // Check if children have Category (products/services) - use 3-column layout
  const hasCategoryChildren = children.some(child => !!child.Category);
  if (hasCategoryChildren) {
    return "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6";
  }
  
  // Default layout
  return "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6";
}

/**
 * Determines the listing title based on children's properties
 * No hardcoded content types - uses content properties
 * Uses same detection logic as ContentCard for consistency
 * Only shows specific titles when ALL or MOST children match the criteria
 */
function getListingTitle(children: ContentItem[]): string {
  if (children.length === 0) {
    return 'Related Pages';
  }
  
  // Check if children are blog posts: has AuthorName OR (PublishDate AND Tags)
  // This matches the detection logic in ContentCard.tsx
  const blogPostCount = children.filter(child => 
    !!child.AuthorName || (!!child.PublishDate && !!child.Tags)
  ).length;
  
  // Only show "Articles" if ALL or MOST (>= 80%) children are blog posts
  // This prevents showing "Articles" when there's mixed content
  const blogPostRatio = blogPostCount / children.length;
  if (blogPostRatio >= 0.8) {
    return 'Articles';
  }
  
  // If children have Category, they might be products/services
  const categoryCount = children.filter(child => !!child.Category).length;
  const categoryRatio = categoryCount / children.length;
  
  // Only show "Related Items" if ALL or MOST (>= 80%) children have Category
  if (categoryRatio >= 0.8) {
    return 'Related Items';
  }
  
  return 'Related Pages';
}

export function ChildrenListing({ 
  children, 
  currentPage = 1, 
  itemsPerPage = null,
  basePath = '',
  contentType = null
}: ChildrenListingProps) {
  if (children.length === 0) {
    return null;
  }

  // Determine which items to paginate
  const itemsToPaginate = children;

  // Use pagination hook to handle all pagination logic
  const {
    paginatedItems: displayChildren,
    totalPages,
    showPagination,
  } = usePagination({
    items: itemsToPaginate,
    currentPage,
    itemsPerPage: itemsPerPage ?? null,
  });

  // Use full children array for layout and title to ensure consistency across pagination pages
  // This prevents layout/title changes when different pages contain different content types
  const gridLayout = getGridLayout(children);
  const listingTitle = getListingTitle(children);

  return (
    <div className="mt-12">
      {/* <h2 className="text-3xl font-bold mb-6 text-gray-900">
        {listingTitle}
      </h2> */}
      
      <div className={gridLayout}>
        {displayChildren.map((child) => {
          // Use full path (already includes parent slug if available)
          const childPath = child.PageSlug?.startsWith('/') 
            ? child.PageSlug 
            : `/${child.PageSlug || ''}`;
          
          return (
            <ContentCard
              key={child.PageSlug}
              item={child}
              href={childPath}
              contentType={contentType}
            />
          );
        })}
      </div>
      
      {/* Pagination Controls - only show when pagination is enabled */}
      {showPagination && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          basePath={basePath}
        />
      )}
    </div>
  );
}
