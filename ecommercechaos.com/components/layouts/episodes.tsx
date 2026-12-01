import { ReactNode } from 'react';
import { DefaultLayout } from './default';

interface EpisodesLayoutProps {
  children: ReactNode;
  page?: any;
}

/** Stub layout if episode detail routes are enabled later. */
export function EpisodesLayout({ children, page }: EpisodesLayoutProps) {
  return <DefaultLayout page={page}>{children}</DefaultLayout>;
}
