import { ReactNode } from 'react';
import type { ContentItem } from '@/lib/content-processor';
import { ShareButtons } from '@/components/ShareButtons';
import { getFullPathForPageSlug } from '@/lib/content';
import { getSiteConfig } from '@/lib/config-utils';

interface BlogpostsLayoutProps {
  children: ReactNode;
  page?: ContentItem;
  siteDomain?: string;
  basePath?: string;
}

export async function BlogpostsLayout({ 
  children, 
  page,
  siteDomain: providedSiteDomain,
  basePath
}: BlogpostsLayoutProps) {
  // Get full path for the page (including parent slugs) for share buttons
  let fullPagePath = page?.PageSlug || '';
  let siteDomain = providedSiteDomain || '';
  
  if (page && !providedSiteDomain) {
    const sitePath = process.cwd();
    const config = await getSiteConfig(sitePath);
    siteDomain = config.siteDomain || '';
    
    // Get full path if we have the page
    if (page.PageSlug) {
      fullPagePath = await getFullPathForPageSlug(sitePath, page.PageSlug);
    }
  } else if (basePath) {
    // Use basePath if provided (it's the full path from the URL)
    fullPagePath = basePath;
  }
  
  // If siteDomain is still empty but we have a full path, try to get it
  if (!siteDomain && page) {
    const sitePath = process.cwd();
    const config = await getSiteConfig(sitePath);
    siteDomain = config.siteDomain || '';
  }
  
  return (
    <div className="blogposts-layout">
      <div className="min-h-full pt-12 sm:pt-16 lg:pt-24 pb-24">
        <div className="px-4 sm:px-6 mx-auto min-h-full max-w-7xl lg:px-8">
          <div className="mx-auto min-h-full max-w-3xl space-y-2 lg:max-w-none py-12 md:py-16">
            {children}
            
            {/* Custom Components - Add your custom components here */}
            {page && (
              <ShareButtons 
                url={fullPagePath} 
                title={page.PageTitle || ''}
                siteDomain={siteDomain}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
