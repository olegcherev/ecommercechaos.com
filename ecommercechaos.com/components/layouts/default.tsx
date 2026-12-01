import { ReactNode } from 'react';

interface DefaultLayoutProps {
  children: ReactNode;
  page?: any;
}

export function DefaultLayout({ children }: DefaultLayoutProps) {
  return (
    <div className="default-layout pt-24 sm:pt-28">
      <div className="px-4 pb-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <div className="cardboard-panel animate-settle overflow-hidden">
            <div className="flex items-center gap-2 border-b-[3px] border-kraftEdge bg-cream px-4 py-2">
              <div className="browser-dots" aria-hidden="true">
                <span className="bg-browser-red" />
                <span className="bg-browser-yellow" />
                <span className="bg-browser-green" />
              </div>
              <span className="font-display text-xs uppercase tracking-wider text-kraftEdge">
                ecommercechaos.com
              </span>
            </div>
            <div className="prose-chaos space-y-2 bg-ink p-6 text-cream sm:p-10">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
