import { ProductCard } from '@/components/cards/ProductCard';
import type { ContentItem } from '@/lib/content-processor';
import { getFullPathForPage } from '@/lib/content-processor';
import { getContentHierarchy } from '@/lib/content';
import { readFile } from 'fs/promises';
import { join } from 'path';

interface ProductCardsProps {
  sitePath?: string;
}

/**
 * Gets all products from products.json file
 */
async function getAllProducts(sitePath: string): Promise<ContentItem[]> {
  const dataDir = join(sitePath, 'data');
  const productsPath = join(dataDir, 'products.json');
  
  try {
    const content = await readFile(productsPath, 'utf-8');
    const products: ContentItem[] = JSON.parse(content);
    
    // Filter only published products (Category field is optional)
    return products.filter((item) => item.Status === 'Published');
  } catch (error) {
    console.error('Error loading products from products.json:', error);
    return [];
  }
}

export async function ProductCards({ sitePath }: ProductCardsProps) {
  const currentSitePath = sitePath || process.cwd();
  
  // Get products from products.json file
  let products: ContentItem[] = [];
  try {
    // First try to get products directly from products.json
    products = await getAllProducts(currentSitePath);
    
    // If no products found, try to get from /products page children
    if (products.length === 0) {
      const hierarchy = await getContentHierarchy(currentSitePath);
      const productsPage = hierarchy['/products'];
      
      if (productsPage && productsPage.children) {
        products = productsPage.children.filter((item) => item.Status === 'Published');
      } else {
        // Fallback: try to get children using getChildPagesForParent
        const { getChildPagesForParent } = await import('@/lib/content');
        products = await getChildPagesForParent(currentSitePath, '/products');
        products = products.filter((item) => item.Status === 'Published');
      }
    }
    
    // Compute full paths for all products
    const hierarchy = await getContentHierarchy(currentSitePath);
    products = products.map((item) => {
      // Normalize the base slug (ensure it starts with /)
      const baseSlug = item.PageSlug?.startsWith('/') ? item.PageSlug : `/${item.PageSlug || ''}`;
      const fullPath = getFullPathForPage(hierarchy, baseSlug);
      
      return {
        ...item,
        PageSlug: fullPath,
      };
    });
  } catch (error) {
    console.error('Error loading products:', error);
    products = [];
  }

  if (products.length === 0) {
    return null;
  }

  return (
    <div className="bg-white py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-2">
          {products.map((item) => {
            const href = item.PageSlug?.startsWith('/') 
              ? item.PageSlug 
              : `/${item.PageSlug || ''}`;
            
            return (
              <ProductCard
                key={item.PageSlug}
                item={item}
                href={href}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
