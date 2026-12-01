import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const pagesDir = path.join(__dirname, '../src/pages');
const outputFile = path.join(__dirname, '../benefits-export.tsv');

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

// Helper function to extract value from content
function extractValue(content, pattern, groupIndex = 1) {
  const match = content.match(pattern);
  return match ? match[groupIndex].trim() : '';
}

// Helper function to extract PageContent object (handle nested JSX)
function extractPageContent(content) {
  // Find the start of PageContent object
  const startMatch = content.match(/const\s+PageContent\s*=\s*\{/);
  if (!startMatch) return null;
  
  const startIndex = startMatch.index + startMatch[0].length;
  let braceCount = 1;
  let i = startIndex;
  let inString = false;
  let stringChar = '';
  let inJSX = false;
  let jsxParenCount = 0;
  
  // Find the matching closing brace, handling strings and JSX
  while (i < content.length && braceCount > 0) {
    const char = content[i];
    const nextChar = content[i + 1] || '';
    
    if (!inString && !inJSX) {
      if (char === '{') braceCount++;
      else if (char === '}') braceCount--;
      else if ((char === '"' || char === "'") && content[i - 1] !== '\\') {
        inString = true;
        stringChar = char;
      } else if (char === '(' && content.substring(i - 10, i).includes('Paragraph2:')) {
        // Start of JSX expression
        inJSX = true;
        jsxParenCount = 1;
      }
    } else if (inString) {
      if (char === stringChar && content[i - 1] !== '\\') {
        inString = false;
      }
    } else if (inJSX) {
      if (char === '(') jsxParenCount++;
      else if (char === ')') {
        jsxParenCount--;
        if (jsxParenCount === 0) inJSX = false;
      }
    }
    i++;
  }
  
  const pageContentStr = content.substring(startIndex, i - 1);
  const pageContent = {};
  
  // Extract contentTitle
  const titleMatch = pageContentStr.match(/contentTitle:\s*['"]([^'"]+)['"]/);
  if (titleMatch) pageContent.contentTitle = titleMatch[1];
  
  // Extract contentBlock1Header
  const header1Match = pageContentStr.match(/contentBlock1Header:\s*['"]([^'"]+)['"]/);
  if (header1Match) pageContent.contentBlock1Header = header1Match[1];
  
  // Extract contentBlock1Paragraph1
  const para1Match = pageContentStr.match(/contentBlock1Paragraph1:\s*['"]([^'"]+)['"]/);
  if (para1Match) pageContent.contentBlock1Paragraph1 = para1Match[1];
  
  // Extract contentBlock1Paragraph2 (could be JSX or string)
  // Try JSX first (span with strong tags) - handle multiline
  const para2JsxMatch = pageContentStr.match(/contentBlock1Paragraph2:\s*\([\s\S]*?<span>([\s\S]*?)<\/span>[\s\S]*?\)/);
  if (para2JsxMatch) {
    let spanContent = para2JsxMatch[1]
      .replace(/<strong>([\s\S]*?)<\/strong>/g, '<strong>$1</strong>')
      .replace(/\{[^}]*\}/g, '')
      .replace(/&apos;/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
    pageContent.contentBlock1Paragraph2 = spanContent;
  } else {
    // Try string - handle multiline strings
    const para2StrMatch = pageContentStr.match(/contentBlock1Paragraph2:\s*['"]([^'"]+)['"]/);
    if (para2StrMatch) {
      pageContent.contentBlock1Paragraph2 = para2StrMatch[1];
    }
  }
  
  // Extract contentBlock2Header (handle multiline)
  const header2Match = pageContentStr.match(/contentBlock2Header:\s*['"]([^'"]+)['"]/);
  if (header2Match) {
    pageContent.contentBlock2Header = header2Match[1];
  }
  
  // Extract contentBlock2Paragraph1 (handle multiline strings)
  // Pattern: contentBlock2Paragraph1: followed by optional whitespace/newline, then string
  const para3Match = pageContentStr.match(/contentBlock2Paragraph1:\s*['"]([^'"]+)['"]/);
  if (para3Match) {
    pageContent.contentBlock2Paragraph1 = para3Match[1];
  } else {
    // Try multiline pattern (string on next line)
    const para3MultilineMatch = pageContentStr.match(/contentBlock2Paragraph1:\s*\n\s*['"]([^'"]+)['"]/);
    if (para3MultilineMatch) {
      pageContent.contentBlock2Paragraph1 = para3MultilineMatch[1];
    }
  }
  
  // Extract contentBlock2Paragraph2 (handle multiline strings)
  const para4Match = pageContentStr.match(/contentBlock2Paragraph2:\s*['"]([^'"]+)['"]/);
  if (para4Match) {
    pageContent.contentBlock2Paragraph2 = para4Match[1];
  } else {
    // Try multiline pattern (string on next line)
    const para4MultilineMatch = pageContentStr.match(/contentBlock2Paragraph2:\s*\n\s*['"]([^'"]+)['"]/);
    if (para4MultilineMatch) {
      pageContent.contentBlock2Paragraph2 = para4MultilineMatch[1];
    }
  }
  
  return pageContent;
}

// Helper function to extract features array
function extractFeatures(content) {
  const featuresMatch = content.match(/const\s+features\s*=\s*\[([\s\S]*?)\]/);
  if (!featuresMatch) return [];
  
  const featuresStr = featuresMatch[1];
  const features = [];
  
  // Extract each feature object
  const featureMatches = featuresStr.match(/\{[\s\S]*?\}/g);
  if (featureMatches) {
    featureMatches.forEach(featureStr => {
      const nameMatch = featureStr.match(/name:\s*['"]([^'"]+)['"]/);
      const descMatch = featureStr.match(/description:\s*['"]([^'"]+)['"]/);
      if (nameMatch && descMatch) {
        features.push({
          name: nameMatch[1],
          description: descMatch[1]
        });
      }
    });
  }
  
  return features;
}

// Helper function to extract communicationFeatures array
function extractCommunicationFeatures(content) {
  const commFeaturesMatch = content.match(/const\s+communicationFeatures\s*=\s*\[([\s\S]*?)\]/);
  if (!commFeaturesMatch) return [];
  
  const commFeaturesStr = commFeaturesMatch[1];
  const commFeatures = [];
  
  // Extract each feature object
  const featureMatches = commFeaturesStr.match(/\{[\s\S]*?\}/g);
  if (featureMatches) {
    featureMatches.forEach(featureStr => {
      const nameMatch = featureStr.match(/name:\s*['"]([^'"]+)['"]/);
      const descMatch = featureStr.match(/description:\s*['"]([^'"]+)['"]/);
      if (nameMatch && descMatch) {
        commFeatures.push({
          name: nameMatch[1],
          description: descMatch[1]
        });
      }
    });
  }
  
  return commFeatures;
}

// Helper function to extract images from main content
function extractImages(content) {
  const images = [];
  
  // Find img tags in the main section
  const mainMatch = content.match(/<main[^>]*>([\s\S]*?)<\/main>/);
  if (mainMatch) {
    const mainContent = mainMatch[1];
    const imgMatches = mainContent.match(/<img[\s\S]*?\/?>/g);
    if (imgMatches) {
      imgMatches.forEach(imgTag => {
        const srcMatch = imgTag.match(/src\s*=\s*["']([^"']+)["']/);
        const altMatch = imgTag.match(/alt\s*=\s*["']([^"']+)["']/);
        if (srcMatch) {
          images.push({
            src: srcMatch[1],
            alt: altMatch ? altMatch[1] : ''
          });
        }
      });
    }
  }
  
  return images;
}

// Helper function to build MainContent HTML (similar to benefits-for-client page structure)
function buildMainContent(pageContent, features, commFeatures, images, filename) {
  let html = [];
  
  // Add h1 title (centered, indigo-600 style)
  if (pageContent.contentTitle) {
    html.push(`<h1 class="text-center text-lg font-semibold text-indigo-600">${pageContent.contentTitle}</h1>`);
  }
  
  // Add first content block with h2
  if (pageContent.contentBlock1Header) {
    html.push(`<h2 class="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">${pageContent.contentBlock1Header}</h2>`);
  }
  
  if (pageContent.contentBlock1Paragraph1) {
    html.push(`<p class="text-lg text-gray-500">${pageContent.contentBlock1Paragraph1}</p>`);
  }
  
  if (pageContent.contentBlock1Paragraph2) {
    // Handle JSX content with <strong> tags - preserve HTML
    let para2 = pageContent.contentBlock1Paragraph2;
    html.push(`<p class="text-lg text-gray-500">${para2}</p>`);
  }
  
  // Add first image if available (before features)
  if (images.length > 0) {
    const firstImage = images[0];
    html.push(`<img src="${firstImage.src}" alt="${firstImage.alt || filename}" class="object-contain" style="display: block; margin: 0 auto;" />`);
  }
  
  // Add features grid (3-column grid like the page)
  if (features.length > 0) {
    html.push('<div class="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">');
    features.forEach(feature => {
      html.push('<div class="pt-6">');
      html.push('<div class="flow-root rounded-lg bg-gray-50 px-6 pb-8">');
      html.push('<div class="-mt-6">');
      html.push(`<h3 class="mt-8 text-lg font-medium tracking-tight text-gray-900">${feature.name}</h3>`);
      html.push(`<p class="mt-5 text-base text-gray-500">${feature.description}</p>`);
      html.push('</div>');
      html.push('</div>');
      html.push('</div>');
    });
    html.push('</div>');
  }
  
  // Add second content block with h3
  if (pageContent.contentBlock2Header) {
    html.push(`<h3 class="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">${pageContent.contentBlock2Header}</h3>`);
  }
  
  if (pageContent.contentBlock2Paragraph1) {
    html.push(`<p class="mt-3 text-lg text-gray-500">${pageContent.contentBlock2Paragraph1}</p>`);
  }
  
  // Add communication features (dl/dt/dd structure)
  if (commFeatures.length > 0) {
    html.push('<dl class="mt-10 space-y-10">');
    commFeatures.forEach(feature => {
      html.push('<div class="relative">');
      html.push(`<dt><p class="ml-16 text-lg font-medium leading-6 text-gray-900">${feature.name}</p></dt>`);
      html.push(`<dd class="ml-16 mt-2 text-base text-gray-500">${feature.description}</dd>`);
      html.push('</div>');
    });
    html.push('</dl>');
  }
  
  if (pageContent.contentBlock2Paragraph2) {
    html.push(`<p class="mt-8 text-lg text-gray-500">${pageContent.contentBlock2Paragraph2}</p>`);
  }
  
  // Add second image if available
  if (images.length > 1) {
    const secondImage = images[1];
    html.push(`<img src="${secondImage.src}" alt="${secondImage.alt || filename}" class="object-contain" style="display: block; margin: 0 auto;" />`);
  }
  
  return html.join(' ');
}

// Process a single file
function processFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const filename = path.basename(filePath, '.js');
  
  // Extract PageSlug from filename (no leading slash)
  const pageSlug = filename;
  
  // Extract MetaTitle from <title> tag
  let metaTitle = extractValue(content, /<title>([^<]+)<\/title>/);
  
  // Extract Meta Description
  let metaDescription = extractValue(content, /<meta\s+name=["']description["']\s+content=["']([^"']+)["']/);
  
  // Extract Primary Keyword (may not exist for benefits pages)
  const primaryKeyword = extractValue(content, /const\s+keyword\s*=\s*['"]([^'"]+)['"]/);
  
  // Extract PageTitle from PageContent.contentTitle or h1
  let pageTitle = extractPageContent(content)?.contentTitle || '';
  if (!pageTitle) {
    pageTitle = extractValue(content, /<h1[^>]*>([^<]+)<\/h1>/);
  }
  
  // Get fallback text for {keyword} replacement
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
  
  // Extract PageContent, features, and communicationFeatures
  const pageContent = extractPageContent(content);
  const features = extractFeatures(content);
  const commFeatures = extractCommunicationFeatures(content);
  const images = extractImages(content);
  
  // Build MainContent HTML
  const mainContent = buildMainContent(pageContent, features, commFeatures, images, filename);
  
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
    .filter(file => file.startsWith('benefits-') && file.endsWith('.js'))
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

