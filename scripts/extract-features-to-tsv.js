import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const pagesDir = path.join(__dirname, '../src/pages');
const outputFile = path.join(__dirname, '../features-export.tsv');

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
    
    if (!inString && !inJSX) {
      if (char === '{') braceCount++;
      else if (char === '}') braceCount--;
      else if ((char === '"' || char === "'") && content[i - 1] !== '\\') {
        inString = true;
        stringChar = char;
      } else if (char === '(' && content.substring(Math.max(0, i - 20), i).includes('list1Items:')) {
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
  
  // Extract tagline
  const taglineMatch = pageContentStr.match(/tagline:\s*['"]([^'"]+)['"]/);
  if (taglineMatch) pageContent.tagline = taglineMatch[1];
  
  // Extract shortDescription
  const shortDescMatch = pageContentStr.match(/shortDescription:\s*['"]([^'"]+)['"]/);
  if (shortDescMatch) pageContent.shortDescription = shortDescMatch[1];
  
  // Extract contentTitle2
  const title2Match = pageContentStr.match(/contentTitle2:\s*['"]([^'"]+)['"]/);
  if (title2Match) pageContent.contentTitle2 = title2Match[1];
  
  // Extract paragraph1
  const para1Match = pageContentStr.match(/paragraph1:\s*['"]([^'"]+)['"]/);
  if (para1Match) pageContent.paragraph1 = para1Match[1];
  
  // Extract list1Title
  const list1TitleMatch = pageContentStr.match(/list1Title:\s*['"]([^'"]+)['"]/);
  if (list1TitleMatch) pageContent.list1Title = list1TitleMatch[1];
  
  // Extract list1Items (JSX function)
  const list1ItemsMatch = pageContentStr.match(/list1Items:\s*\(\)\s*=>\s*\([\s\S]*?<ul[\s\S]*?>([\s\S]*?)<\/ul>[\s\S]*?\)/);
  if (list1ItemsMatch) {
    const listContent = list1ItemsMatch[1];
    const listItems = [];
    const liMatches = listContent.match(/<li[\s\S]*?>([\s\S]*?)<\/li>/g);
    if (liMatches) {
      liMatches.forEach(li => {
        // Remove icon components (e.g., <CommitIcon className="..." />)
        let cleaned = li
          .replace(/<[A-Za-z]+Icon[\s\S]*?\/?>/g, '')
          .replace(/<li[\s\S]*?>/, '')
          .replace(/<\/li>/, '')
          .replace(/<strong>([\s\S]*?)<\/strong>/g, '<strong>$1</strong>')
          .replace(/\{[^}]*\}/g, '')
          .replace(/&apos;/g, "'")
          .replace(/\s+/g, ' ')
          .trim();
        if (cleaned) listItems.push(cleaned);
      });
    }
    pageContent.list1Items = listItems;
  }
  
  // Extract list2Title
  const list2TitleMatch = pageContentStr.match(/list2Title:\s*['"]([^'"]+)['"]/);
  if (list2TitleMatch) pageContent.list2Title = list2TitleMatch[1];
  
  // Extract list2 array
  const list2Match = pageContentStr.match(/list2:\s*\[([\s\S]*?)\]/);
  if (list2Match) {
    const list2Str = list2Match[1];
    const list2Items = [];
    const itemMatches = list2Str.match(/['"]([^'"]+)['"]/g);
    if (itemMatches) {
      itemMatches.forEach(item => {
        const itemMatch = item.match(/['"]([^'"]+)['"]/);
        if (itemMatch) list2Items.push(itemMatch[1]);
      });
    }
    pageContent.list2 = list2Items;
  }
  
  // Extract paragraph2
  const para2Match = pageContentStr.match(/paragraph2:\s*['"]([^'"]+)['"]/);
  if (para2Match) pageContent.paragraph2 = para2Match[1];
  
  // Extract additionalFeature1
  const addFeature1TitleMatch = pageContentStr.match(/additionalFeature1Title:\s*['"]([^'"]+)['"]/);
  if (addFeature1TitleMatch) pageContent.additionalFeature1Title = addFeature1TitleMatch[1];
  
  const addFeature1DescMatch = pageContentStr.match(/additionalFeature1Description:\s*['"]([^'"]+)['"]/);
  if (addFeature1DescMatch) pageContent.additionalFeature1Description = addFeature1DescMatch[1];
  
  const addFeature1ListMatch = pageContentStr.match(/additionalFeature1List:\s*\[([\s\S]*?)\]/);
  if (addFeature1ListMatch) {
    const listStr = addFeature1ListMatch[1];
    const listItems = [];
    const itemMatches = listStr.match(/['"]([^'"]+)['"]/g);
    if (itemMatches) {
      itemMatches.forEach(item => {
        const itemMatch = item.match(/['"]([^'"]+)['"]/);
        if (itemMatch) listItems.push(itemMatch[1]);
      });
    }
    pageContent.additionalFeature1List = listItems;
  }
  
  // Extract additionalFeature2
  const addFeature2TitleMatch = pageContentStr.match(/additionalFeature2Title:\s*['"]([^'"]+)['"]/);
  if (addFeature2TitleMatch) pageContent.additionalFeature2Title = addFeature2TitleMatch[1];
  
  const addFeature2DescMatch = pageContentStr.match(/additionalFeature2Description:\s*['"]([^'"]+)['"]/);
  if (addFeature2DescMatch) pageContent.additionalFeature2Description = addFeature2DescMatch[1];
  
  const addFeature2ListMatch = pageContentStr.match(/additionalFeature2List:\s*\[([\s\S]*?)\]/);
  if (addFeature2ListMatch) {
    const listStr = addFeature2ListMatch[1];
    const listItems = [];
    const itemMatches = listStr.match(/['"]([^'"]+)['"]/g);
    if (itemMatches) {
      itemMatches.forEach(item => {
        const itemMatch = item.match(/['"]([^'"]+)['"]/);
        if (itemMatch) listItems.push(itemMatch[1]);
      });
    }
    pageContent.additionalFeature2List = listItems;
  }
  
  // Extract moreTitle
  const moreTitleMatch = pageContentStr.match(/moreTitle:\s*['"]([^'"]+)['"]/);
  if (moreTitleMatch) pageContent.moreTitle = moreTitleMatch[1];
  
  return pageContent;
}

// Helper function to extract images from main content
function extractImages(content) {
  const images = [];
  
  // Find Image components in the main section
  const mainMatch = content.match(/<main[^>]*>([\s\S]*?)<\/main>/);
  if (mainMatch) {
    const mainContent = mainMatch[1];
    // Find Image component src attributes
    const imageMatches = mainContent.match(/src\s*=\s*\{([A-Za-z]+Screenshot[0-9])\}/g);
    if (imageMatches) {
      imageMatches.forEach(imgMatch => {
        const varMatch = imgMatch.match(/\{([A-Za-z]+Screenshot[0-9])\}/);
        if (varMatch) {
          // Find the import statement
          const importMatch = content.match(new RegExp(`import\\s+${varMatch[1]}\\s+from\\s+['"]([^'"]+)['"]`));
          if (importMatch) {
            // Convert relative path to public path
            let imgPath = importMatch[1];
            if (imgPath.includes('../../public')) {
              imgPath = imgPath.replace('../../public', '');
            } else if (imgPath.includes('../public')) {
              imgPath = imgPath.replace('../public', '');
            }
            images.push({ src: imgPath, alt: '' });
          }
        }
      });
    }
    // Also check for direct src strings
    const directImgMatches = mainContent.match(/src\s*=\s*\{[^}]*Screenshot[^}]*\}/g);
    if (directImgMatches) {
      directImgMatches.forEach(imgMatch => {
        const varMatch = imgMatch.match(/\{([A-Za-z]+Screenshot[0-9])\}/);
        if (varMatch) {
          const importMatch = content.match(new RegExp(`import\\s+${varMatch[1]}\\s+from\\s+['"]([^'"]+)['"]`));
          if (importMatch) {
            let imgPath = importMatch[1];
            if (imgPath.includes('../../public')) {
              imgPath = imgPath.replace('../../public', '');
            } else if (imgPath.includes('../public')) {
              imgPath = imgPath.replace('../public', '');
            }
            images.push({ src: imgPath, alt: '' });
          }
        }
      });
    }
  }
  
  return images;
}

// Helper function to build MainContent HTML (similar to feature pages structure)
function buildMainContent(pageContent, images, filename) {
  let html = [];
  
  // Add h1 title (centered, indigo-600 style)
  if (pageContent.contentTitle) {
    html.push(`<h1 class="text-lg font-semibold text-indigo-600">${pageContent.contentTitle}</h1>`);
  }
  
  // Add tagline
  if (pageContent.tagline) {
    html.push(`<p class="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">${pageContent.tagline}</p>`);
  }
  
  // Add shortDescription
  if (pageContent.shortDescription) {
    html.push(`<p class="text-xl">${pageContent.shortDescription}</p>`);
  }
  
  // Add contentTitle2 (h2)
  if (pageContent.contentTitle2) {
    html.push(`<h2 class="mt-2 text-3xl font-bold leading-8 text-gray-900 sm:text-2xl">${pageContent.contentTitle2}</h2>`);
  }
  
  // Add paragraph1
  if (pageContent.paragraph1) {
    html.push(`<p class="text-gray-500">${pageContent.paragraph1}</p>`);
  }
  
  // Add first image if available
  if (images.length > 0) {
    const firstImage = images[0];
    html.push(`<img src="${firstImage.src}" alt="${firstImage.alt || pageContent.contentTitle || filename}" class="object-contain" style="display: block; margin: 0 auto;" />`);
  }
  
  // Add list1Title and list1Items
  if (pageContent.list1Title) {
    html.push(`<p class="mb-2 font-bold">${pageContent.list1Title}</p>`);
  }
  if (pageContent.list1Items && pageContent.list1Items.length > 0) {
    html.push('<ul class="list-none p-0">');
    pageContent.list1Items.forEach(item => {
      html.push(`<li>${item}</li>`);
    });
    html.push('</ul>');
  }
  
  // Add list2Title and list2
  if (pageContent.list2Title) {
    html.push(`<p class="font-bold">${pageContent.list2Title}</p>`);
  }
  if (pageContent.list2 && pageContent.list2.length > 0) {
    html.push('<ul role="list">');
    pageContent.list2.forEach(item => {
      html.push(`<li>${item}</li>`);
    });
    html.push('</ul>');
  }
  
  // Add paragraph2
  if (pageContent.paragraph2) {
    html.push(`<p>${pageContent.paragraph2}</p>`);
  }
  
  // Add "And There is More..." section
  if (pageContent.moreTitle) {
    html.push(`<h2 class="mt-2 text-center text-3xl font-bold leading-8 text-gray-900 sm:text-4xl">${pageContent.moreTitle}</h2>`);
  }
  
  // Add additionalFeature1
  if (pageContent.additionalFeature1Title) {
    html.push(`<h3 class="text-3xl font-bold text-gray-900">${pageContent.additionalFeature1Title}</h3>`);
  }
  if (pageContent.additionalFeature1Description) {
    html.push(`<p class="mt-4 text-lg text-gray-500">${pageContent.additionalFeature1Description}</p>`);
  }
  if (pageContent.additionalFeature1List && pageContent.additionalFeature1List.length > 0) {
    html.push('<ul class="m-4 list-disc text-lg text-gray-500">');
    pageContent.additionalFeature1List.forEach(item => {
      html.push(`<li>${item}</li>`);
    });
    html.push('</ul>');
  }
  
  // Add second image if available
  if (images.length > 1) {
    const secondImage = images[1];
    html.push(`<img src="${secondImage.src}" alt="${secondImage.alt || pageContent.additionalFeature1Title || filename}" class="object-contain" style="display: block; margin: 0 auto;" />`);
  }
  
  // Add additionalFeature2
  if (pageContent.additionalFeature2Title) {
    html.push(`<h2 class="text-3xl font-bold text-gray-900">${pageContent.additionalFeature2Title}</h2>`);
  }
  if (pageContent.additionalFeature2Description) {
    html.push(`<p class="mt-4 text-lg text-gray-500">${pageContent.additionalFeature2Description}</p>`);
  }
  if (pageContent.additionalFeature2List && pageContent.additionalFeature2List.length > 0) {
    html.push('<ul class="m-4 list-disc text-lg text-gray-500">');
    pageContent.additionalFeature2List.forEach(item => {
      html.push(`<li>${item}</li>`);
    });
    html.push('</ul>');
  }
  
  // Add third image if available
  if (images.length > 2) {
    const thirdImage = images[2];
    html.push(`<img src="${thirdImage.src}" alt="${thirdImage.alt || pageContent.additionalFeature2Title || filename}" class="object-contain" style="display: block; margin: 0 auto;" />`);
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
  
  // Extract Primary Keyword (may not exist for feature pages)
  const primaryKeyword = extractValue(content, /const\s+keyword\s*=\s*['"]([^'"]+)['"]/);
  
  // Extract PageTitle from PageContent.contentTitle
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
  
  // Extract PageContent and images
  const pageContent = extractPageContent(content);
  const images = extractImages(content);
  
  // Build MainContent HTML
  const mainContent = buildMainContent(pageContent, images, filename);
  
  // Default values
  const status = 'Published';
  const publishDate = '';
  const updateDate = '';
  const parentPageSlug = 'features'; // Set to 'features' as requested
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
  const featureFiles = [
    'performance-review.js',
    'retrospective-insights.js',
    'contributions-analytics.js',
    'work-quality-analytics.js',
    'actionable-alerts.js',
    'gamification.js'
  ];
  
  const rows = [headers.map(escapeTsvField).join('\t')];
  
  for (const file of featureFiles) {
    const filePath = path.join(pagesDir, file);
    if (fs.existsSync(filePath)) {
      try {
        const data = processFile(filePath);
        const row = headers.map(header => escapeTsvField(data[header] || ''));
        rows.push(row.join('\t'));
      } catch (error) {
        console.error(`Error processing ${file}:`, error.message);
      }
    } else {
      console.warn(`File not found: ${file}`);
    }
  }
  
  fs.writeFileSync(outputFile, rows.join('\n'), 'utf-8');
  console.log(`TSV file generated: ${outputFile}`);
  console.log(`Total pages processed: ${rows.length - 1}`);
}

// Run the script
generateTSV();

