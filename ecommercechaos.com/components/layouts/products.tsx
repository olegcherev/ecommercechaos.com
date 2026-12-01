import { ReactNode } from 'react';

interface ProductsLayoutProps {
  children: ReactNode;
  page?: any;
}

export function ProductsLayout({ children, page }: ProductsLayoutProps) {
  return (
    <div className="products-layout">
      {/* Landio-style products/services layout */}
      <div className="max-w-[896px] mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        {children}
      </div>
    </div>
  );
}
