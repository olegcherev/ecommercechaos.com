import { ReactNode } from 'react';

interface VideocategoriesLayoutProps {
  children: ReactNode;
  page?: any;
}

export function VideocategoriesLayout({ children }: VideocategoriesLayoutProps) {
  return <div className="videocategories-layout">{children}</div>;
}
