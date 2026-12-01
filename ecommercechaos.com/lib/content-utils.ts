/**
 * Utility functions for content processing and rendering
 */

/**
 * Checks if content contains HTML tags
 */
export function containsHTML(content: string): boolean {
  const htmlTagPattern = /<[a-z][a-z0-9]*(\s+[^>]*)?\/?>|<\/[a-z][a-z0-9]*\s*>/i;
  return htmlTagPattern.test(content);
}

/**
 * Processes content by unescaping HTML entities and escaped sequences
 */
export function processContent(content: string): string {
  return content
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\\"/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

/**
 * Sanitizes HTML content for safe rendering
 * Handles invalid, malformed, or potentially dangerous HTML from spreadsheets
 */
export function sanitizeHTMLContent(html: string): string {
  if (!html || typeof html !== 'string') {
    return '';
  }

  // Import sanitizer
  const { validateAndFixHTML } = require('./html-sanitizer');
  return validateAndFixHTML(html);
}

/**
 * Checks if a content item is a blog post
 */
export function isBlogPost(page: { AuthorName?: string | null; PublishDate?: string | null; Tags?: string | null }): boolean {
  return !!page.AuthorName || (!!page.PublishDate && !!page.Tags);
}

