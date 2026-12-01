import Link from 'next/link';
import { HomeIcon } from '@heroicons/react/24/outline';

interface Breadcrumb {
  name: string;
  url: string;
}

interface BreadcrumbsProps {
  breadcrumbs: Breadcrumb[];
  siteDomain: string;
}

export function Breadcrumbs({ breadcrumbs, siteDomain }: BreadcrumbsProps) {
  if (breadcrumbs.length <= 1) {
    return null;
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name === 'Root' ? 'Home' : crumb.name,
      item: siteDomain 
        ? `https://${siteDomain}${crumb.url}`
        : crumb.url,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbSchema),
        }}
      />
      
      <nav className="mb-8" aria-label="Breadcrumb">
        <ol className="mb-0 flex flex-wrap items-center gap-x-2 border-[3px] border-kraftEdge bg-cream px-4 py-3 text-sm text-ink shadow-cardboard-sm">
          {breadcrumbs.map((crumb, index) => {
            const isLast = index === breadcrumbs.length - 1;
            const isRoot = crumb.name === 'Root' || crumb.url === '/';
            
            return (
              <li key={crumb.url} className="flex items-center mb-0 min-w-0 flex-shrink">
                {index > 0 && (
                  <svg
                    className="mx-2 h-4 w-4 flex-shrink-0 text-kraftEdge"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                )}
                {isLast ? (
                  <span className="max-w-[200px] truncate font-medium text-ink" aria-current="page" title={crumb.name}>
                    {isRoot ? (
                      <HomeIcon className="h-5 w-5 text-ink" aria-hidden="true" />
                    ) : (
                      crumb.name
                    )}
                  </span>
                ) : (
                  <Link
                    href={crumb.url}
                    className="flex max-w-[200px] items-center truncate text-ink transition-colors hover:text-chaos"
                    title={crumb.name}
                  >
                    {isRoot ? (
                      <HomeIcon className="h-5 w-5 flex-shrink-0 text-ink hover:text-chaos" aria-hidden="true" />
                    ) : (
                      <span className="truncate">{crumb.name}</span>
                    )}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}

