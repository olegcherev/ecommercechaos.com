'use client';

import Link from 'next/link';
import Image from 'next/image';
import { DocumentTextIcon } from '@heroicons/react/24/outline';
import { useState } from 'react';
import type { ContentItem } from '@/lib/content-processor';
import { formatDate } from '@/lib/date-utils';

interface BlogPostCardProps {
  item: ContentItem;
  href: string;
}

export function BlogPostCard({ item, href }: BlogPostCardProps) {
  const tags = item.Tags ? item.Tags.split(',').map(t => t.trim()).filter(Boolean) : [];
  const postDate = formatDate(item.PublishDate);
  const [imageError, setImageError] = useState(false);
  
  // Check if featured image exists
  const hasFeaturedImage = !!item['Featured Image'];
  const featuredImage = item['Featured Image'];
  const imageSrc = featuredImage?.startsWith('http') 
    ? featuredImage 
    : (featuredImage?.startsWith('/') ? featuredImage : featuredImage ? `/${featuredImage}` : null);

  return (
    <Link href={href} className="group block">
      <article className="h-full flex flex-col bg-white rounded-xl border border-gray-200 transition-all duration-300 overflow-hidden">
        {/* Featured Image or Icon Placeholder */}
        <div className="relative w-full h-48 bg-gray-100 overflow-hidden flex items-center justify-center">
          {hasFeaturedImage && imageSrc && !imageError ? (
            <Image
              src={imageSrc}
              alt={item.PageTitle || item.PageSlug || 'Blog post'}
              width={800}
              height={450}
              className="w-full h-full object-cover grayscale group-hover:grayscale-0 group-hover:scale-105 transition-all duration-300"
              onError={() => {
                // Use React state to track image load failures
                setImageError(true);
              }}
            />
          ) : null}
          {/* Icon placeholder - shown when no image or image fails */}
          <div 
            className={`${hasFeaturedImage && imageSrc && !imageError ? 'hidden' : 'flex'} items-center justify-center w-full h-full absolute inset-0`}
          >
            <DocumentTextIcon className="w-16 h-16 text-gray-400 group-hover:text-indigo-500 transition-colors" aria-hidden="true" />
          </div>
        </div>
        
        <div className="p-6 flex flex-col flex-1">
          {/* Category/Tag badge */}
          <div className="mb-3 flex items-center gap-3">
            {tags.length > 0 && (
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                {tags[0]}
              </span>
            )}
            {postDate && (
              <span className="text-xs text-gray-500">
                {postDate}
              </span>
            )}
          </div>
          
          {/* Title */}
          <h3 className="text-2xl font-semibold mb-3 text-gray-900 group-hover:text-indigo-600 transition-colors">
            {item.PageTitle || item.PageSlug}
          </h3>
          
          {/* Description */}
          {item['Meta Description'] && (
            <p className="text-gray-600 mb-4 line-clamp-3 leading-relaxed">
              {item['Meta Description']}
            </p>
          )}
          
          {/* Author */}
          {item.AuthorName && (
            <div className="mt-auto text-sm text-gray-500">
              {item.AuthorName}
            </div>
          )}
        </div>
      </article>
    </Link>
  );
}

