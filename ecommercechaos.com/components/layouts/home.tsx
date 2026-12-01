import { ReactNode } from 'react';

interface HomeLayoutProps {
  children: ReactNode;
  page?: any;
}

export function HomeLayout({ children, page }: HomeLayoutProps) {
  return (
    <div className="home-layout">
      {children}
    </div>
  );
}

