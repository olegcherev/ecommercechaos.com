'use client';

import { useMemo } from 'react';
import {
  paginateItems,
  isValidPaginationConfig,
} from '@/lib/pagination-utils';

interface UsePaginationOptions<T> {
  items: T[];
  currentPage: number;
  itemsPerPage: number | null;
  /**
   * If true, pagination will be disabled (useful when search is active)
   */
  disabled?: boolean;
}

interface UsePaginationReturn<T> {
  /**
   * The paginated items to display
   */
  paginatedItems: T[];
  /**
   * Total number of pages
   */
  totalPages: number;
  /**
   * Whether pagination is enabled and should be shown
   */
  showPagination: boolean;
  /**
   * Start index of current page (0-based)
   */
  startIndex: number;
  /**
   * End index of current page (0-based, exclusive)
   */
  endIndex: number;
  /**
   * Whether pagination is active (has more than 1 page)
   */
  hasPagination: boolean;
}

/**
 * Custom hook for managing pagination state and calculations
 * 
 * @example
 * ```tsx
 * const { paginatedItems, totalPages, showPagination } = usePagination({
 *   items: allItems,
 *   currentPage: 1,
 *   itemsPerPage: 10,
 *   disabled: isSearching
 * });
 * ```
 */
export function usePagination<T>({
  items,
  currentPage,
  itemsPerPage,
  disabled = false,
}: UsePaginationOptions<T>): UsePaginationReturn<T> {
  return useMemo(() => {
    // If pagination is disabled or invalid, return all items
    if (
      disabled ||
      !isValidPaginationConfig(itemsPerPage, items.length)
    ) {
      return {
        paginatedItems: items,
        totalPages: 1,
        showPagination: false,
        startIndex: 0,
        endIndex: items.length,
        hasPagination: false,
      };
    }

    // Calculate pagination
    const result = paginateItems(items, {
      currentPage,
      itemsPerPage: itemsPerPage!,
      totalItems: items.length,
    });

    return {
      paginatedItems: result.items,
      totalPages: result.totalPages,
      showPagination: result.hasPagination,
      startIndex: result.startIndex,
      endIndex: result.endIndex,
      hasPagination: result.hasPagination,
    };
  }, [items, currentPage, itemsPerPage, disabled]);
}

