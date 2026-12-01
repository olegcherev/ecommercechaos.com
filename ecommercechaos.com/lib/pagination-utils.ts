/**
 * Pagination utility functions
 */

export interface PaginationConfig {
  currentPage: number;
  itemsPerPage: number;
  totalItems: number;
}

export interface PaginationResult<T> {
  items: T[];
  totalPages: number;
  hasPagination: boolean;
  startIndex: number;
  endIndex: number;
}

/**
 * Calculates pagination metadata
 */
export function calculatePagination(config: PaginationConfig): {
  totalPages: number;
  startIndex: number;
  endIndex: number;
  hasPagination: boolean;
} {
  const { currentPage, itemsPerPage, totalItems } = config;

  if (!itemsPerPage || itemsPerPage <= 0 || totalItems <= 0) {
    return {
      totalPages: 1,
      startIndex: 0,
      endIndex: totalItems,
      hasPagination: false,
    };
  }

  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalItems);

  return {
    totalPages,
    startIndex,
    endIndex,
    hasPagination: totalPages > 1,
  };
}

/**
 * Paginates an array of items
 */
export function paginateItems<T>(
  items: T[],
  config: PaginationConfig
): PaginationResult<T> {
  const pagination = calculatePagination({
    ...config,
    totalItems: items.length,
  });

  const paginatedItems = pagination.hasPagination
    ? items.slice(pagination.startIndex, pagination.endIndex)
    : items;

  return {
    items: paginatedItems,
    totalPages: pagination.totalPages,
    hasPagination: pagination.hasPagination,
    startIndex: pagination.startIndex,
    endIndex: pagination.endIndex,
  };
}

/**
 * Validates pagination configuration
 */
export function isValidPaginationConfig(
  itemsPerPage: number | null | undefined,
  totalItems: number
): boolean {
  return (
    itemsPerPage !== null &&
    itemsPerPage !== undefined &&
    itemsPerPage > 0 &&
    totalItems > 0
  );
}

