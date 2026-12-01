import { formatDate } from '@/lib/date-utils';
import type { ContentItem } from '@/lib/content-processor';

interface BlogPostHeaderProps {
  page: ContentItem;
}

export function BlogPostHeader({ page }: BlogPostHeaderProps) {
  return (
    <div className="mb-6">
      <div className="flex items-center gap-4 mb-4">
        {page.PublishDate && (
          <time className="text-sm text-gray-600">
            {formatDate(page.PublishDate)}
          </time>
        )}
        {page.Tags && (
          <span className="text-sm font-medium text-gray-500 uppercase tracking-wide">
            {page.Tags.split(',')[0].trim()}
          </span>
        )}
      </div>
    </div>
  );
}

