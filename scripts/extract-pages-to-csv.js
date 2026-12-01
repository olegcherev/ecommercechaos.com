import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const pagesDir = path.join(__dirname, '../src/pages/pages');
const outputFile = path.join(__dirname, '../pages-export.tsv');

// TSV header
const headers = [
  'PageSlug',
  'Status',
  'PublishDate',
  'UpdateDate',
  'ParentPageSlug',
  'MetaTitle',
  'Meta Description',
  'Robots Meta Tag',
  'Canonical URL',
  'Schema Type',
  'Primary Keyword',
  'Secondary Keywords',
  'PageTitle',
  'MainContent'
];

// Helper function to extract text from JSX/JS content
function extractValue(content, pattern, groupIndex = 1) {
  const match = content.match(pattern);
  return match ? match[groupIndex].trim() : '';
}

// Helper function to extract content between tags
function extractBetweenTags(content, startTag, endTag) {
  const startIndex = content.indexOf(startTag);
  if (startIndex === -1) return '';
  
  const endIndex = content.indexOf(endTag, startIndex + startTag.length);
  if (endIndex === -1) return '';
  
  return content.substring(startIndex + startTag.length, endIndex).trim();
}

// Helper function to extract main content with HTML formatting preserved (including images)
function extractMainContent(content, filename = '', metaTitle = '', pageTitle = '') {
  // Extract imageURL constant to reconstruct image paths
  const keywordMatch = content.match(/const\s+keyword\s*=\s*['"]([^'"]+)['"]/);
  const keyword = keywordMatch ? keywordMatch[1] : '';
  
  // Get fallback text for {keyword} replacement: keyword -> metaTitle -> pageTitle -> filename -> 'page image'
  const keywordFallback = keyword || metaTitle || pageTitle || filename || 'page image';
  
  // Use keyword if available, otherwise use filename to construct image URL
  let imageURL = '';
  if (keyword) {
    imageURL = `/img/pages/${keyword.split(' ').join('-')}.jpg`;
  } else if (filename) {
    // Try to construct image URL from filename
    imageURL = `/img/pages/${filename}.jpg`;
  }
  
  // Try multiple strategies to extract content
  
  // Strategy 1: Extract from prose div - find opening and extract until Layout closing
  let proseMatch = null;
  let proseDivStart = content.indexOf('<div className="prose');
  if (proseDivStart === -1) {
    // Try alternative format
    const altMatch = content.match(/<div[^>]*prose[^>]*>/);
    if (altMatch) {
      proseDivStart = content.indexOf(altMatch[0]);
    }
  }
  
  if (proseDivStart !== -1) {
    const openTagEnd = content.indexOf('>', proseDivStart) + 1;
    // Find the closing Layout tag that should wrap the prose div
    const layoutClose = content.indexOf('</Layout>', proseDivStart);
    if (layoutClose !== -1) {
      // Extract content between prose div opening and Layout closing
      const beforeLayout = content.substring(openTagEnd, layoutClose);
      // Find the last </div> before </Layout> to get just the prose content
      const lastDivClose = beforeLayout.lastIndexOf('</div>');
      if (lastDivClose !== -1) {
        proseMatch = { 1: beforeLayout.substring(0, lastDivClose) };
      } else {
        proseMatch = { 1: beforeLayout };
      }
    }
  }
  
  if (!proseMatch) {
    // Strategy 2: Extract from Layout component content
    proseMatch = content.match(/<Layout[^>]*>([\s\S]*?)<\/Layout>/);
  }
  if (!proseMatch) {
    // Strategy 3: Extract from main tag
    proseMatch = content.match(/<main[^>]*>([\s\S]*?)<\/main>/);
  }
  
  if (proseMatch) {
    let proseContent = proseMatch[1];
    
    // Extract all content blocks including images, paragraphs, headings, lists
    // First, extract img tags separately (handle multiline JSX)
    const imgTags = proseContent.match(/<img[\s\S]*?\/?>/g) || [];
    // Also extract Next.js Image components and convert them to img tags
    const imageComponents = proseContent.match(/<Image[\s\S]*?\/?>/g) || [];
    // Then extract other HTML elements
    const otherBlocks = proseContent.match(/<(p|h2|h3|ul|ol|li)[^>]*>([\s\S]*?)<\/\1>/g) || [];
    
    // Combine and process all blocks
    const allBlocks = [];
    
    // Process img tags first
    imgTags.forEach(imgTag => {
      // Convert JSX img to HTML img
      let htmlImg = imgTag
        .replace(/src\s*=\s*\{[^}]+\}/g, () => `src="${imageURL}"`)  // Replace {imageURL} with actual URL
        .replace(/src\s*=\s*\{([^}]+)\}/g, (match, expr) => {
          // Handle expressions like {imageURL}
          if (expr.includes('imageURL')) {
            return `src="${imageURL}"`;
          }
          return match;
        })
        .replace(/alt\s*=\s*\{keyword\}/g, () => `alt="${keywordFallback}"`)  // Replace {keyword} in alt
        .replace(/alt\s*=\s*\{([^}]+)\}/g, (match, expr) => {
          // Handle expressions like {keyword} or other JSX expressions in alt
          if (expr.trim() === 'keyword') {
            return `alt="${keywordFallback}"`;
          }
          return match;
        })
        // Add centering to image
        .replace(/<img\s+([^>]*?)(\s*\/?>)/g, (match, attrs, closing) => {
          // Add style for centering if not already present
          if (!attrs.includes('style=')) {
            return `<img ${attrs} style="display: block; margin: 0 auto;"${closing}`;
          } else {
            // Update existing style to include centering
            return match.replace(/style\s*=\s*["']([^"']*)["']/g, (styleMatch, styleValue) => {
              if (!styleValue.includes('display:') && !styleValue.includes('margin:')) {
                return `style="${styleValue}; display: block; margin: 0 auto;"`;
              }
              return styleMatch;
            });
          }
        })
        .replace(/className\s*=/g, 'class=')  // Convert className to class
        .replace(/\s+/g, ' ')  // Normalize whitespace
        .replace(/&apos;/g, "'")
        .replace(/&#x27;/g, "'");
      const pos = proseContent.indexOf(imgTag);
      if (pos !== -1) {
        allBlocks.push({ type: 'img', content: htmlImg, pos: pos });
      }
    });
    
    // Process Next.js Image components
    imageComponents.forEach(imageComp => {
      // Extract src from Image component (could be from import or prop)
      let src = '';
      const srcMatch = imageComp.match(/src\s*=\s*\{([^}]+)\}/);
      if (srcMatch) {
        const srcExpr = srcMatch[1].trim();
        // Check if it's an imported image (like MainScreenshot)
        // For now, try to construct from keyword
        if (imageURL) {
          src = imageURL;
        }
      }
      
      // Extract alt text
      let alt = keywordFallback;
      const altMatch = imageComp.match(/alt\s*=\s*["']([^"']+)["']/);
      if (altMatch) {
        alt = altMatch[1];
      }
      
      // Convert to HTML img tag
      if (src || imageURL) {
        const htmlImg = `<img alt="${alt}" src="${src || imageURL}" class="aspect-video float-right max-h-72 rounded-xl bg-gray-50 object-cover md:mx-6 lg:mx-12" style="display: block; margin: 0 auto;" />`;
        const pos = proseContent.indexOf(imageComp);
        if (pos !== -1) {
          allBlocks.push({ type: 'img', content: htmlImg, pos: pos });
        }
      }
    });
    
    // If no images found but we have an imageURL, add the image at the start
    if (imgTags.length === 0 && imageComponents.length === 0 && imageURL) {
      const htmlImg = `<img alt="${keywordFallback}" src="${imageURL}" class="aspect-video float-right max-h-72 rounded-xl bg-gray-50 object-cover md:mx-6 lg:mx-12" style="display: block; margin: 0 auto;" />`;
      allBlocks.push({ type: 'img', content: htmlImg, pos: 0 });
    }
    
    // Process other blocks
    otherBlocks.forEach(block => {
      let cleaned = block
        .replace(/\{keyword\}/g, keyword || filename || '')  // Replace {keyword} with actual keyword
        .replace(/\{imageURL\}/g, imageURL || '')  // Replace {imageURL} with actual URL
        .replace(/\{[^}]*\}/g, '')  // Remove any remaining JSX expressions
        .replace(/&apos;/g, "'")
        .replace(/&#x27;/g, "'");
      const pos = proseContent.indexOf(block);
      if (pos !== -1) {
        allBlocks.push({ type: 'other', content: cleaned, pos: pos });
      }
    });
    
    // Sort by position to maintain order
    allBlocks.sort((a, b) => a.pos - b.pos);
    
    // Build HTML content
    let htmlContent = allBlocks
      .map(item => item.content)
      .filter(block => {
        // Filter out very short blocks (less than 20 chars of actual text), but keep img tags
        if (block.includes('<img')) return true;
        const textOnly = block.replace(/<[^>]+>/g, '').trim();
        return textOnly.length > 20;
      })
      .slice(0, 20) // Take first 20 content blocks (including images)
      .join(' ');  // Join with space instead of newline to avoid TSV row breaks
    
    // Normalize whitespace: replace multiple spaces/newlines with single space
    htmlContent = htmlContent.replace(/\s+/g, ' ').trim();
    
    // Limit to first 15000 characters to preserve more content including images
    return htmlContent.substring(0, 15000);
  }
  
  // Fallback: Try to extract any paragraph and image content from the file
  const allImgs = content.match(/<img[\s\S]*?\/?>/g) || [];
  const allImageComponents = content.match(/<Image[\s\S]*?\/?>/g) || [];
  const allParagraphs = content.match(/<p[^>]*>([\s\S]*?)<\/p>/g) || [];
  const allLists = content.match(/<(ul|ol)[^>]*>([\s\S]*?)<\/\1>/g) || [];
  
  if (allImgs.length > 0 || allImageComponents.length > 0 || allParagraphs.length > 0 || allLists.length > 0) {
    let htmlContent = [];
    let imageAdded = false;
    
    // Process images first (add at beginning)
    allImgs.forEach(imgTag => {
      let htmlImg = imgTag
        .replace(/src\s*=\s*\{[^}]+\}/g, () => `src="${imageURL}"`)
        .replace(/alt\s*=\s*\{keyword\}/g, () => `alt="${keywordFallback}"`)  // Replace {keyword} in alt
        .replace(/alt\s*=\s*\{([^}]+)\}/g, (match, expr) => {
          // Handle expressions like {keyword} or other JSX expressions in alt
          if (expr.trim() === 'keyword') {
            return `alt="${keywordFallback}"`;
          }
          return match;
        })
        // Add centering to image
        .replace(/<img\s+([^>]*?)(\s*\/?>)/g, (match, attrs, closing) => {
          // Add style for centering if not already present
          if (!attrs.includes('style=')) {
            return `<img ${attrs} style="display: block; margin: 0 auto;"${closing}`;
          } else {
            // Update existing style to include centering
            return match.replace(/style\s*=\s*["']([^"']*)["']/g, (styleMatch, styleValue) => {
              if (!styleValue.includes('display:') && !styleValue.includes('margin:')) {
                return `style="${styleValue}; display: block; margin: 0 auto;"`;
              }
              return styleMatch;
            });
          }
        })
        .replace(/className\s*=/g, 'class=')
        .replace(/\s+/g, ' ')  // Normalize whitespace
        .replace(/&apos;/g, "'")
        .replace(/&#x27;/g, "'");
      htmlContent.unshift(htmlImg);  // Add at beginning
      imageAdded = true;
    });
    
    // Process Next.js Image components (add at beginning)
    allImageComponents.forEach(imageComp => {
      if (imageURL) {
        const htmlImg = `<img alt="${keywordFallback}" src="${imageURL}" class="aspect-video float-right max-h-72 rounded-xl bg-gray-50 object-cover md:mx-6 lg:mx-12" style="display: block; margin: 0 auto;" />`;
        htmlContent.unshift(htmlImg);  // Add at beginning
        imageAdded = true;
      }
    });
    
    // If no images found but we have an imageURL, add the image at the start
    if (!imageAdded && imageURL) {
      const htmlImg = `<img alt="${keywordFallback}" src="${imageURL}" class="aspect-video float-right max-h-72 rounded-xl bg-gray-50 object-cover md:mx-6 lg:mx-12" style="display: block; margin: 0 auto;" />`;
      htmlContent.unshift(htmlImg);  // Add at the beginning
    }
    
    // Process paragraphs
    allParagraphs.slice(0, 10).forEach(p => {
      let cleaned = p
        .replace(/\{keyword\}/g, keywordFallback)  // Replace {keyword} with fallback chain
        .replace(/\{imageURL\}/g, imageURL || '')  // Replace {imageURL} with actual URL
        .replace(/\{[^}]*\}/g, '')  // Remove any remaining JSX expressions
        .replace(/&apos;/g, "'")
        .replace(/&#x27;/g, "'");
      const textOnly = cleaned.replace(/<[^>]+>/g, '').trim();
      if (textOnly.length > 20) {
        htmlContent.push(cleaned);
      }
    });
    
    // Process lists
    allLists.slice(0, 5).forEach(list => {
      let cleaned = list
        .replace(/\{keyword\}/g, keyword || filename || '')  // Replace {keyword} with actual keyword
        .replace(/\{imageURL\}/g, imageURL || '')  // Replace {imageURL} with actual URL
        .replace(/\{[^}]*\}/g, '')  // Remove any remaining JSX expressions
        .replace(/&apos;/g, "'")
        .replace(/&#x27;/g, "'");
      htmlContent.push(cleaned);
    });
    
    // Normalize whitespace and join with space
    const normalized = htmlContent.join(' ').replace(/\s+/g, ' ').trim();
    return normalized.substring(0, 15000);
  }
  
  // Last resort: if we have an imageURL, return at least the image
  if (imageURL) {
    return `<img alt="${keywordFallback}" src="${imageURL}" class="aspect-video float-right max-h-72 rounded-xl bg-gray-50 object-cover md:mx-6 lg:mx-12" style="display: block; margin: 0 auto;" />`;
  }
  
  return '';
}

// Process a single file
function processFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const filename = path.basename(filePath, '.js');
  
  // Extract PageSlug from filename (no leading slash)
  const pageSlug = filename;
  
  // Extract Primary Keyword first (needed for {keyword} replacement)
  const primaryKeyword = extractValue(content, /const\s+keyword\s*=\s*['"]([^'"]+)['"]/);
  
  // Extract MetaTitle from <title> tag
  let metaTitle = extractValue(content, /<title>([^<]+)<\/title>/);
  
  // Extract Meta Description
  let metaDescription = extractValue(content, /<meta\s+name=["']description["']\s+content=["']([^"']+)["']/);
  
  // Extract PageTitle from h1
  let pageTitle = extractValue(content, /<h1[^>]*>([^<]+)<\/h1>/);
  
  // Get fallback text for {keyword} replacement: keyword -> metaTitle -> pageTitle -> filename -> 'page image'
  const keywordFallback = primaryKeyword || metaTitle || pageTitle || filename || 'page image';
  
  // Replace {keyword} in MetaTitle, Meta Description, and PageTitle
  if (metaTitle) {
    metaTitle = metaTitle.replace(/\{keyword\}/g, keywordFallback);
  }
  if (metaDescription) {
    metaDescription = metaDescription.replace(/\{keyword\}/g, keywordFallback);
  }
  if (pageTitle) {
    pageTitle = pageTitle.replace(/\{keyword\}/g, keywordFallback);
  }
  
  // Extract MainContent (first part of prose content with HTML formatting)
  // Pass filename, metaTitle, and pageTitle to extractMainContent for {keyword} fallback
  const mainContent = extractMainContent(content, filename, metaTitle, pageTitle || metaTitle);
  
  // Default values
  const status = 'Published';
  const publishDate = '';
  const updateDate = '';
  const parentPageSlug = 'pages';
  const robotsMetaTag = 'index, follow';
  const canonicalURL = `https://devactivity.com/pages/${pageSlug}`;
  const schemaType = '';
  const secondaryKeywords = '';
  
  return {
    PageSlug: pageSlug,
    Status: status,
    PublishDate: publishDate,
    UpdateDate: updateDate,
    ParentPageSlug: parentPageSlug,
    MetaTitle: metaTitle,
    'Meta Description': metaDescription,
    'Robots Meta Tag': robotsMetaTag,
    'Canonical URL': canonicalURL,
    'Schema Type': schemaType,
    'Primary Keyword': primaryKeyword,
    'Secondary Keywords': secondaryKeywords,
    PageTitle: pageTitle || metaTitle,
    MainContent: mainContent
  };
}

// Escape TSV field
function escapeTsvField(field) {
  if (field === null || field === undefined) return '';
  const str = String(field);
  // Replace tabs with spaces (tabs are the delimiter, so they must be removed/replaced)
  // Replace newlines with spaces to prevent row breaks in TSV
  return str.replace(/\t/g, ' ').replace(/\n/g, ' ').replace(/\r/g, ' ');
}

// Generate TSV
function generateTSV() {
  const files = fs.readdirSync(pagesDir)
    .filter(file => file.endsWith('.js'))
    .sort();
  
  const rows = [headers.map(escapeTsvField).join('\t')];
  
  for (const file of files) {
    const filePath = path.join(pagesDir, file);
    try {
      const data = processFile(filePath);
      const row = headers.map(header => escapeTsvField(data[header] || ''));
      rows.push(row.join('\t'));
    } catch (error) {
      console.error(`Error processing ${file}:`, error.message);
    }
  }
  
  fs.writeFileSync(outputFile, rows.join('\n'), 'utf-8');
  console.log(`TSV file generated: ${outputFile}`);
  console.log(`Total pages processed: ${files.length}`);
}

// Run the script
generateTSV();

