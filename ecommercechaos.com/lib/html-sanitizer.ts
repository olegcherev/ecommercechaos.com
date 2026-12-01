/**
 * HTML sanitization utilities for content from spreadsheets
 * Handles invalid, malformed, or potentially dangerous HTML
 */

/**
 * Sanitizes HTML content by:
 * 1. Removing dangerous tags and attributes (security only)
 * 2. Minimal fixing of common issues
 * 
 * Note: We're being conservative - only removing security risks.
 * The browser can handle malformed HTML better than regex parsing.
 */
export function sanitizeHTML(html: string): string {
  if (!html || typeof html !== 'string') {
    return '';
  }

  let sanitized = html;

  // Remove script tags and their content (security)
  sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  
  // Allow style tags - needed for responsive grid layouts in MainContent
  // Style tags are safe as long as we're not allowing script execution
  // We keep them for user-defined responsive CSS in content
  
  // Remove event handlers (onclick, onerror, etc.) - security
  sanitized = sanitized.replace(/\s*on\w+\s*=\s*["'][^"']*["']/gi, '');
  sanitized = sanitized.replace(/\s*on\w+\s*=\s*[^\s>]*/gi, '');
  
  // Remove javascript: and data: URLs in href/src (security)
  sanitized = sanitized.replace(/\s*(href|src)\s*=\s*["']javascript:[^"']*["']/gi, '');
  sanitized = sanitized.replace(/\s*(href|src)\s*=\s*["']data:[^"']*["']/gi, '');
  
  // Remove null bytes and other control characters
  sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  
  // Don't try to fix unclosed tags or remove attributes - too risky
  // The browser's HTML parser is better at handling malformed HTML
  
  return sanitized.trim();
}

/**
 * Fixes common unclosed tag issues
 */
function fixUnclosedTags(html: string): string {
  // List of self-closing tags
  const selfClosingTags = new Set([
    'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
    'link', 'meta', 'param', 'source', 'track', 'wbr'
  ]);

  // Fix unclosed self-closing tags
  let fixed = html.replace(/<(\w+)([^>]*?)>/g, (match, tagName, attrs) => {
    const lowerTag = tagName.toLowerCase();
    if (selfClosingTags.has(lowerTag)) {
      // Check if it's already self-closed or has closing slash
      const trimmedAttrs = attrs.trim();
      if (!trimmedAttrs.endsWith('/') && !match.endsWith('/>')) {
        return `<${tagName}${attrs} />`;
      }
    }
    return match;
  });

  // Fix common unclosed tags by attempting to close them
  const openTags: string[] = [];
  const tagStack: Array<{ tag: string; pos: number }> = [];
  
  // Simple tag matching - find all tags
  const tagRegex = /<\/?([a-z][a-z0-9]*)\b[^>]*>/gi;
  let lastIndex = 0;
  let match;
  
  while ((match = tagRegex.exec(fixed)) !== null) {
    const tagName = match[1].toLowerCase();
    const isClosing = match[0].startsWith('</');
    
    if (isClosing) {
      // Find matching opening tag
      let found = false;
      for (let i = tagStack.length - 1; i >= 0; i--) {
        if (tagStack[i].tag === tagName) {
          tagStack.splice(i);
          found = true;
          break;
        }
      }
    } else if (!selfClosingTags.has(tagName)) {
      // Opening tag (not self-closing)
      tagStack.push({ tag: tagName, pos: match.index });
    }
  }
  
  // Close any remaining unclosed tags
  if (tagStack.length > 0) {
    let insertPos = fixed.length;
    let closingTags = '';
    for (let i = tagStack.length - 1; i >= 0; i--) {
      closingTags += `</${tagStack[i].tag}>`;
    }
    fixed = fixed + closingTags;
  }
  
  return fixed;
}

/**
 * Removes invalid or potentially dangerous attributes
 */
function removeInvalidAttributes(html: string): string {
  // Allowed attributes for common tags
  const allowedAttributes: Record<string, Set<string>> = {
    a: new Set(['href', 'title', 'target', 'rel', 'class', 'id']),
    img: new Set(['src', 'alt', 'title', 'width', 'height', 'class', 'id']),
    p: new Set(['class', 'id']),
    div: new Set(['class', 'id']),
    span: new Set(['class', 'id']),
    h1: new Set(['class', 'id']),
    h2: new Set(['class', 'id']),
    h3: new Set(['class', 'id']),
    h4: new Set(['class', 'id']),
    h5: new Set(['class', 'id']),
    h6: new Set(['class', 'id']),
    strong: new Set(['class', 'id']),
    em: new Set(['class', 'id']),
    ul: new Set(['class', 'id']),
    ol: new Set(['class', 'id']),
    li: new Set(['class', 'id']),
    blockquote: new Set(['class', 'id']),
    code: new Set(['class', 'id']),
    pre: new Set(['class', 'id']),
    br: new Set(['class', 'id']),
    hr: new Set(['class', 'id']),
  };

  // Remove dangerous attributes
  return html.replace(/<(\w+)([^>]*)>/gi, (match, tagName, attrs) => {
    const lowerTag = tagName.toLowerCase();
    const allowed = allowedAttributes[lowerTag] || new Set(['class', 'id']);
    
    // Extract and filter attributes
    const attrRegex = /(\w+)\s*=\s*(["'])((?:(?!\2).)*)\2/g;
    let cleanAttrs = '';
    let attrMatch;
    
    while ((attrMatch = attrRegex.exec(attrs)) !== null) {
      const attrName = attrMatch[1].toLowerCase();
      if (allowed.has(attrName)) {
        cleanAttrs += ` ${attrName}="${attrMatch[3]}"`;
      }
    }
    
    return `<${tagName}${cleanAttrs}>`;
  });
}

/**
 * Fixes nested quotes in attributes
 */
function fixNestedQuotes(html: string): string {
  // Fix attributes with nested quotes
  return html.replace(/(\w+)\s*=\s*["']([^"']*["'][^"']*)["']/g, (match, attr, value) => {
    // Replace inner quotes with entities
    const fixedValue = value.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    return `${attr}="${fixedValue}"`;
  });
}

/**
 * Validates HTML structure and returns cleaned version
 * Conservative approach: only security fixes, let browser handle malformed HTML
 */
export function validateAndFixHTML(html: string): string {
  if (!html || typeof html !== 'string') {
    return '';
  }

  // Only sanitize for security - don't try to fix structure
  // The browser's HTML parser is much better at handling malformed HTML
  // than our regex-based approach
  let fixed = sanitizeHTML(html);
  
  // Minimal fixes for common spreadsheet issues
  
  // Fix line breaks in HTML (normalize to \n)
  fixed = fixed.replace(/\r\n/g, '\n');
  fixed = fixed.replace(/\r/g, '\n');
  
  // Don't try to fix HTML entities or structure - too risky
  // The browser will handle it better
  
  return fixed;
}

