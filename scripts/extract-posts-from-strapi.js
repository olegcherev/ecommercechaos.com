import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { remark } from 'remark';
import html from 'remark-html';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const STRAPI_API_HOST = process.env.STRAPI_API_HOST || 'https://strapi.devactivity.com';
const STRAPI_API_TOKEN = process.env.STRAPI_API_TOKEN || '9b5f61a4ee83e401a7607bb6c6a8f4bdebd55141cdf267e7d1a982550f45000ce7c0263e38cef4d1185158ad161855922d93b1040f8d56bf1be7e16ae1db932fa922c8a577f762d7147ad511132e6c30c155d6c917e00a875bb2a4e1cb7928e68930c4f76d5479b46f09d98f6afe1e41c5e47601823bc5a041997ce00be10419';
const outputFile = path.join(__dirname, '../posts-strapi-export.tsv');

const headers = [
  'PageSlug', 'Status', 'PublishDate', 'UpdateDate', 'ParentPageSlug',
  'MetaTitle', 'Meta Description', 'Robots Meta Tag', 'Canonical URL',
  'Schema Type', 'Primary Keyword', 'Secondary Keywords', 'PageTitle', 
  'MainContent', 'AuthorName', 'Tags', 'Featured Image'
];

async function makeRequest(url) {
  const res = await fetch(`${STRAPI_API_HOST}/api${url}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `bearer ${STRAPI_API_TOKEN}`
    }
  });

  if (!res.ok) {
    throw new Error(`Strapi API request failed: ${res.status} ${res.statusText}`);
  }

  return res.json();
}

async function fetchAllPosts() {
  let allPosts = [];
  let start = 0;
  const limit = 100;
  let hasMore = true;

  while (hasMore) {
    const { data, meta } = await makeRequest(
      `/posts?populate=deep,3&pagination[start]=${start}&pagination[limit]=${limit}&sort[0]=createdAt:desc`
    );
    
    if (data && data.length > 0) {
      allPosts = allPosts.concat(data);
      start += limit;
      hasMore = data.length === limit;
    } else {
      hasMore = false;
    }
  }

  return allPosts;
}

async function convertMarkdownToHtml(markdown) {
  if (!markdown) return '';
  try {
    const result = await remark().use(html).process(markdown);
    let htmlContent = result.toString();
    
    // Preserve inline images exactly as they are - don't modify image tags
    // The remark-html plugin should already handle images correctly
    // We just need to ensure the HTML is preserved as-is
    
    return htmlContent;
  } catch (error) {
    console.error('Error converting markdown to HTML:', error);
    return markdown; // Return original if conversion fails
  }
}

function formatDate(dateString) {
  if (!dateString) return '';
  try {
    const date = new Date(dateString);
    return date.toISOString().split('T')[0]; // YYYY-MM-DD format
  } catch {
    return '';
  }
}

function escapeTsvField(field) {
  if (field === null || field === undefined) return '';
  const str = String(field);
  // For TSV, we need to:
  // 1. Escape tabs (replace with spaces)
  // 2. Escape quotes (double them)
  // 3. Replace newlines with spaces to keep TSV format valid
  // Note: TSV doesn't support newlines in fields unless quoted, so we replace them
  return str.replace(/\t/g, '    ').replace(/"/g, '""').replace(/\n/g, ' ').replace(/\r/g, '');
}

async function processPost(post) {
  const attributes = post.attributes || {};
  
  // Extract basic fields
  const slug = attributes.slug || '';
  const title = attributes.title || '';
  const description = attributes.description || '';
  const content = attributes.content || '';
  const createdAt = attributes.createdAt || '';
  const updatedAt = attributes.updatedAt || '';
  
  // Convert markdown content to HTML
  const mainContent = await convertMarkdownToHtml(content);
  
  // Extract author
  const author = attributes.author?.data?.attributes;
  const authorName = author?.username || author?.name || '';
  
  // Extract tags
  const tags = attributes.tags?.data || [];
  const tagsString = tags.map(tag => tag.attributes?.title || tag.attributes?.name || '').filter(Boolean).join(', ');
  
  // Extract featured image
  const featuredImg = attributes.featuredImg?.data?.attributes;
  let featuredImageUrl = '';
  if (featuredImg?.url) {
    featuredImageUrl = featuredImg.url.startsWith('http') 
      ? featuredImg.url 
      : `${STRAPI_API_HOST}${featuredImg.url}`;
  }
  
  // Determine status (publishedAt indicates published)
  const status = attributes.publishedAt ? 'Published' : 'Draft';
  
  // Format dates
  const publishDate = formatDate(attributes.publishedAt || createdAt);
  const updateDate = formatDate(updatedAt);
  
  // Build canonical URL
  const canonicalURL = `https://devactivity.com/posts/${slug}`;
  
  // Meta title (use title, fallback to slug)
  const metaTitle = attributes.metaTitle || title || slug;
  
  // Meta description (use description or excerpt)
  const metaDescription = attributes.metaDescription || description || '';
  
  return {
    PageSlug: slug,
    Status: status,
    PublishDate: publishDate,
    UpdateDate: updateDate,
    ParentPageSlug: 'posts',
    MetaTitle: metaTitle,
    'Meta Description': metaDescription,
    'Robots Meta Tag': 'index, follow',
    'Canonical URL': canonicalURL,
    'Schema Type': 'Article',
    'Primary Keyword': attributes.primaryKeyword || '',
    'Secondary Keywords': attributes.secondaryKeywords || '',
    PageTitle: title,
    MainContent: mainContent,
    AuthorName: authorName,
    Tags: tagsString,
    'Featured Image': featuredImageUrl
  };
}

async function generateTSV() {
  console.log('Fetching posts from Strapi...');
  console.log(`API Host: ${STRAPI_API_HOST}`);
  
  try {
    const posts = await fetchAllPosts();
    console.log(`Fetched ${posts.length} posts from Strapi`);
    
    const rows = [headers.map(escapeTsvField).join('\t')];
    
    for (const post of posts) {
      try {
        const data = await processPost(post);
        const row = headers.map(header => escapeTsvField(data[header] || ''));
        rows.push(row.join('\t'));
        console.log(`Processed: ${data.PageSlug}`);
      } catch (error) {
        console.error(`Error processing post ${post.id}:`, error.message);
      }
    }
    
    fs.writeFileSync(outputFile, rows.join('\n'), 'utf-8');
    console.log(`\nTSV file generated: ${outputFile}`);
    console.log(`Total posts processed: ${posts.length}`);
  } catch (error) {
    console.error('Error fetching posts:', error.message);
    throw error;
  }
}

generateTSV().catch(console.error);

