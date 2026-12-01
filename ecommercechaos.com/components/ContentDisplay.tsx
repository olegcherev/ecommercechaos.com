import type { ContentItem } from '@/lib/content-processor';
import { ContactForm } from '@/components/ContactForm';
import { ChildrenListing } from '@/components/ChildrenListing';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { BlogPostHeader } from '@/components/BlogPostHeader';
import { ContentFields } from '@/components/ContentFields';
import { ContentRenderer } from '@/components/ContentRenderer';
import { isBlogPost } from '@/lib/content-utils';
import { generateSchemaOrgData } from '@/lib/schema-utils';

interface ContentDisplayProps {
  page: ContentItem & { children?: ContentItem[] };
  children?: ContentItem[];
  contentType?: string | null;
  breadcrumbs?: Array<{ name: string; url: string }>;
  siteDomain?: string;
  currentPage?: number;
  itemsPerPage?: number | null;
  basePath?: string;
}

export function ContentDisplay({ 
  page, 
  children, 
  contentType = null,
  breadcrumbs = [], 
  siteDomain = '',
  currentPage = 1,
  itemsPerPage = null,
  basePath = ''
}: ContentDisplayProps) {
  const allChildren = children || page.children || [];
  const hasChildren = allChildren.length > 0;
  const blogPost = isBlogPost(page);
  const schemaData = generateSchemaOrgData({ page, siteDomain, basePath });
  const isContactPage = page.PageSlug === '/contact' || page.PageSlug === 'contact';
  // Show content fields for debugging on pages that are NOT "neverdisplay" and are not blog posts
  const showContentFields = !blogPost && page.PageSlug !== '/neverdisplay' && page.PageSlug !== 'neverdisplay';

  return (
    <article>
      {/* Schema.org structured data for page */}
      {schemaData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schemaData, null, 0),
          }}
        />
      )}

      {/* Breadcrumbs */}
      <Breadcrumbs breadcrumbs={breadcrumbs} siteDomain={siteDomain} />

      {/* Blog post header */}
      {blogPost && <BlogPostHeader page={page} />}

      {/* Page Title */}
      {page.PageTitle && (
        <h1 className="mb-8 text-3xl tracking-tight text-cream sm:text-4xl">
          {page.PageTitle}
        </h1>
      )}

      {/* Content Fields Display */}
      {showContentFields && <ContentFields page={page} />}

      {/* Main Content */}
      {page.MainContent && (
        <div className={`${blogPost ? 'mt-8' : contentType === 'competitors' ? 'mt-8' : 'mt-6'}`}>
          <div className={`prose-chaos max-w-none text-cream/90 [&_img]:border [&_img]:border-kraftEdge [&_h1]:mt-8 [&_h1]:mb-6 [&_h1:first-child]:mt-0 [&_h2]:mt-8 [&_h2]:mb-5 [&_h2:first-child]:mt-0 [&_h3]:mt-6 [&_h3]:mb-4 [&_h3:first-child]:mt-0`}>
            {blogPost ? (
              <div className="space-y-6">
                <ContentRenderer content={page.MainContent} isBlogPost={true} />
              </div>
            ) : (
              <ContentRenderer content={page.MainContent} isBlogPost={false} />
            )}
          </div>
        </div>
      )}

      {/* Contact Form */}
      {isContactPage && <ContactForm />}

      {/* Children Listing */}
      {hasChildren && page.PageSlug !== '/' && page.PageSlug !== 'index' && (
        <ChildrenListing
          children={allChildren}
          currentPage={currentPage}
          itemsPerPage={itemsPerPage}
          basePath={basePath}
          contentType={contentType}
        />
      )}
    </article>
  );
}

