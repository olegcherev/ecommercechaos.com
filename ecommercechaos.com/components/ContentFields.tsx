import type { ContentItem } from '@/lib/content-processor';

interface ContentFieldsProps {
  page: ContentItem;
}

const EXCLUDED_FIELDS = ['children', 'PageSlug', 'Status', 'MainContent'];

export function ContentFields({ page }: ContentFieldsProps) {
  const fields = Object.entries(page)
    .filter(([key]) => !EXCLUDED_FIELDS.includes(key))
    .filter(([, value]) => value !== null && value !== undefined && value !== '');


    //Content Fields are not displayed, need to change !== to ===
  if (fields.length !== 0) {
    return null;
  }

  return (
    <div className="mt-12 p-6 bg-white ">
      <h2 className="mb-4">Content Details</h2>
      <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {fields.map(([key, value]) => (
          <div key={key}>
            <dt className="font-medium text-gray-700 mb-1">{key}:</dt>
            <dd className="text-gray-900">
              {typeof value === 'string' ? value : JSON.stringify(value)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

