'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import type { ContentItem } from '@/lib/content-processor';

interface ProductCardProps {
  item: ContentItem;
  href: string;
}

export function ProductCard({ item, href }: ProductCardProps) {
  const [imageError, setImageError] = useState(false);
  
  // Check if featured image exists
  const hasFeaturedImage = !!item['Featured Image'];
  const featuredImage = item['Featured Image'];
  const imageSrc = featuredImage?.startsWith('http') 
    ? featuredImage 
    : (featuredImage?.startsWith('/') ? featuredImage : featuredImage ? `/${featuredImage}` : null);
  
  return (
    <Link
      href={href}
      className="group block overflow-hidden rounded-xl border border-gray-200 bg-white hover:border-indigo-400 hover:shadow-lg transition-all duration-300"
    >
      <div className="flex flex-col h-full">
        {/* Featured Image or Placeholder */}
        <div className="relative aspect-[16/9] overflow-hidden bg-gray-100 flex items-center justify-center">
          {hasFeaturedImage && imageSrc && !imageError ? (
            <Image
              src={imageSrc}
              alt={item.PageTitle || item.PageSlug || 'Product'}
              width={800}
              height={450}
              className="h-full w-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
              onError={() => {
                // Use React state to track image load failures
                setImageError(true);
              }}
            />
          ) : null}
          {/* Placeholder - shown when no image or image fails */}
          <div 
            className={`${hasFeaturedImage && imageSrc && !imageError ? 'hidden' : 'flex'} items-center justify-center w-full h-full absolute inset-0`}
          >
            <span className="text-4xl font-bold text-indigo-600">
              {(item.PageTitle || item.PageSlug || 'P').charAt(0).toUpperCase()}
            </span>
          </div>
        </div>
        
        <div className="p-6 flex flex-col flex-1">
          {/* Title */}
          <h3 className="text-xl font-semibold mb-2 text-gray-900 group-hover:text-indigo-600 transition-colors">
            {item.PageTitle || item.PageSlug}
          </h3>
          
          {/* Description */}
          {item['Meta Description'] && (
            <p className="text-gray-600 text-sm mb-4 line-clamp-3 leading-relaxed flex-grow">
              {item['Meta Description']}
            </p>
          )}
          
          {/* Category badge */}
          {item.Category && (
            <div className="mt-auto">
              <span className="inline-block px-3 py-1 text-xs font-medium bg-gray-100 text-gray-700 rounded-full">
                {item.Category}
              </span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
