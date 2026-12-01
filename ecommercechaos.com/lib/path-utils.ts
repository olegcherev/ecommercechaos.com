/**
 * Utilities for path validation and filtering
 */

export const STATIC_FILE_EXTENSIONS = [
  '.txt', '.json', '.xml', '.csv', '.pdf', '.zip', '.js', '.css', '.map',
  '.svg', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.bmp', '.tiff',
  '.woff', '.woff2', '.ttf', '.eot'
];

export const IMAGE_EXTENSIONS = [
  '.svg', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.bmp', '.tiff'
];

/**
 * Normalizes a path by removing leading slash
 */
export function normalizePath(path: string): string {
  return path.startsWith('/') ? path.slice(1) : path;
}

/**
 * Checks if a path is a static file (has file extension)
 */
export function isStaticFile(path: string): boolean {
  const lowerPath = path.toLowerCase();
  return STATIC_FILE_EXTENSIONS.some(ext => lowerPath.endsWith(ext));
}

/**
 * Checks if a path is an image file
 */
export function isImageFile(path: string): boolean {
  const lowerPath = path.toLowerCase();
  return IMAGE_EXTENSIONS.some(ext => lowerPath.endsWith(ext));
}

/**
 * Checks if a path should be excluded (static assets, images, etc.)
 * Also checks if path is likely invalid (too short, truncated, etc.)
 */
export function shouldExcludePath(path: string, slugArray: string[] = []): boolean {
  // Exclude root
  if (path === '/') return false;
  
  const normalized = normalizePath(path);
  const lowerPath = path.toLowerCase();
  const lowerNormalized = normalized.toLowerCase();
  const pathSegments = normalized.split('/').filter(Boolean);
  
  // Exclude single-letter paths (likely typos or invalid routes like /p, /a, etc.)
  if (pathSegments.length === 1 && pathSegments[0].length === 1) {
    return true;
  }
  
  // Exclude very short paths that are likely typos or truncated URLs
  // (e.g., "/shoppin" instead of "/shopping-cart-migration-options")
  // Check if any segment is suspiciously short (less than 3 chars) and not a common short path
  if (pathSegments.length === 1) {
    const segment = pathSegments[0];
    // Allow common short paths like "blog", "faq", "about", etc.
    const commonShortPaths = ['blog', 'faq', 'about', 'contact', 'home', 'index', 'privacy', 'terms', 'help', 'api', 'rss', 'feed', 'ai'];
    if (segment.length < 3 && !commonShortPaths.includes(segment.toLowerCase())) {
      return true;
    }
  }
  
  // Exclude /images/* paths
  if (
    normalized.startsWith('images/') ||
    path.startsWith('/images/') ||
    (slugArray.length > 0 && slugArray[0] === 'images') ||
    pathSegments[0] === 'images'
  ) {
    return true;
  }
  
  // Exclude file extensions
  if (isStaticFile(path) || isImageFile(path)) {
    return true;
  }
  
  // Exclude favicon and other static assets
  if (
    normalized === 'favicon.ico' ||
    normalized === 'icon.svg' ||
    lowerNormalized.startsWith('favicon') ||
    lowerNormalized.startsWith('icon.') ||
    lowerNormalized.includes('robots.txt') ||
    lowerNormalized.includes('sitemap.xml') ||
    lowerNormalized.includes('llms.txt')
  ) {
    return true;
  }
  
  return false;
}

/**
 * Parses pagination from slug array
 * Returns { currentPage, pageSlug } or null if not a pagination route
 */
export function parsePagination(slugArray: string[]): { currentPage: number; pageSlug: string } | null {
  if (slugArray.length >= 2 && slugArray[slugArray.length - 2] === 'page') {
    const pageNum = parseInt(slugArray[slugArray.length - 1], 10);
    if (!isNaN(pageNum) && pageNum > 0) {
      const pageSlug = slugArray.slice(0, -2).length > 0
        ? `/${slugArray.slice(0, -2).join('/')}`
        : '/';
      return { currentPage: pageNum, pageSlug };
    }
  }
  return null;
}

