import Link from 'next/link';
import type { ContentItem } from '@/lib/content-processor';

interface DefaultCardProps {
  item: ContentItem;
  href: string;
}

export function DefaultCard({ item, href }: DefaultCardProps) {
  return (
    <Link
      href={href}
      className="block p-6 bg-white border border-gray-200 rounded-xl transition-all duration-300 hover:border-indigo-300"
    >
      <h3 className="text-xl font-semibold mb-2 text-gray-900">
        {item.PageTitle || item.PageSlug}
      </h3>
      {item['Meta Description'] && (
        <p className="text-gray-600 text-sm mb-4 line-clamp-3">
          {item['Meta Description']}
        </p>
      )}
    </Link>
  );
}

