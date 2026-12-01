'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import type { ContentItem } from '@/lib/content-processor';

interface BlogCategoryCardProps {
  item: ContentItem;
  href: string;
}

export function BlogCategoryCard({ item, href }: BlogCategoryCardProps) {
  const [imageError, setImageError] = useState(false);

  const hasFeaturedImage = !!item['Featured Image'];
  const featuredImage = item['Featured Image'];
  const imageSrc = featuredImage?.startsWith('http')
    ? featuredImage
    : (featuredImage?.startsWith('/') ? featuredImage : featuredImage ? `/${featuredImage}` : null);

  // Get first letter of category name for placeholder
  const categoryName = item.PageTitle || item.PageSlug || 'B';
  const firstLetter = categoryName.charAt(0).toUpperCase();

  return (
    <Link href={href} className="group block overflow-hidden rounded-xl border border-gray-200 bg-white hover:border-indigo-400 hover:shadow-lg transition-all duration-300">
      <div className="flex flex-col h-full">
        <div className="relative aspect-[16/9] overflow-hidden bg-gray-100 flex items-center justify-center">
          {hasFeaturedImage && imageSrc && !imageError ? (
            <Image
              src={imageSrc}
              alt={categoryName}
              width={800}
              height={450}
              className="h-full w-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
              onError={() => {
                setImageError(true);
              }}
            />
          ) : null}
          <div
            className={`${hasFeaturedImage && imageSrc && !imageError ? 'hidden' : 'flex'} items-center justify-center w-full h-full absolute inset-0`}
          >
            <span className="text-4xl font-bold text-indigo-600">
              {firstLetter}
            </span>
          </div>
        </div>
        <div className="p-6 flex flex-col flex-1">
          <h3 className="text-xl font-semibold mb-2 text-gray-900 group-hover:text-indigo-600 transition-colors">
            {categoryName}
          </h3>
          {item['Meta Description'] && (
            <p className="text-gray-600 text-sm line-clamp-3">
              {item['Meta Description']}
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}
