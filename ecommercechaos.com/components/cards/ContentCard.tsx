import type { ContentItem } from '@/lib/content-processor';
import { BlogPostCard } from './BlogPostCard';
import { ProductCard } from './ProductCard';
import { BlogCategoryCard } from './BlogCategoryCard';
import { DefaultCard } from './DefaultCard';

interface ContentCardProps {
  item: ContentItem;
  href: string;
  contentType?: string | null;
}

/**
 * Determines which card component to use based on content properties
 * Uses a strategy pattern - no hardcoded content types
 */
function getCardType(item: ContentItem, contentType?: string | null): 'blog' | 'product' | 'blogcategory' | 'default' {
  // Blog post detection: has AuthorName, or has both PublishDate and Tags
  if (item.AuthorName || (item.PublishDate && item.Tags)) {
    return 'blog';
  }
  
  // Blog category detection:
  // 1. Content type is 'blogcategories', OR
  // 2. Parent is 'blog' or '/blog' (blog category)
  if (contentType === 'blogcategories') {
    return 'blogcategory';
  }
  if (item.ParentPageSlug && (
    item.ParentPageSlug === '/blog' || 
    item.ParentPageSlug === 'blog'
  )) {
    return 'blogcategory';
  }
  
  // Product detection: 
  // 1. Has Category field, OR
  // 2. Content type is 'products', OR
  // 3. Parent is /products and has Featured Image (likely a product)
  if (item.Category || contentType === 'products') {
    return 'product';
  }
  
  // Check if parent is /products and has Featured Image (product without Category)
  if (item.ParentPageSlug && (
    item.ParentPageSlug === '/products' || 
    item.ParentPageSlug === 'products'
  ) && item['Featured Image']) {
    return 'product';
  }
  
  // Default for everything else
  return 'default';
}

export function ContentCard({ item, href, contentType }: ContentCardProps) {
  const cardType = getCardType(item, contentType);
  
  switch (cardType) {
    case 'blog':
      return <BlogPostCard item={item} href={href} />;
    case 'product':
      return <ProductCard item={item} href={href} />;
    case 'blogcategory':
      return <BlogCategoryCard item={item} href={href} />;
    default:
      return <DefaultCard item={item} href={href} />;
  }
}

