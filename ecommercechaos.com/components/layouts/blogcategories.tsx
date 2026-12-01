import { ReactNode } from 'react';

interface BlogcategoriesLayoutProps {
  children: ReactNode;
  page?: any;
}

export function BlogcategoriesLayout({ children, page }: BlogcategoriesLayoutProps) {
  return (
    <div className="blogcategories-layout">
      <div className="min-h-full pt-12 sm:pt-16 lg:pt-24 pb-24">
        <div className="px-4 sm:px-6 mx-auto min-h-full max-w-7xl lg:px-8">
          <div className="mx-auto min-h-full max-w-3xl space-y-2 lg:max-w-none">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
