import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { remark } from 'remark';
import html from 'remark-html';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const STRAPI_API_HOST = process.env.STRAPI_API_HOST || 'https://strapi.devactivity.com';
const STRAPI_API_TOKEN = process.env.STRAPI_API_TOKEN || '9b5f61a4ee83e401a7607bb6c6a8f4bdebd55141cdf267e7d1a982550f45000ce7c0263e38cef4d1185158ad161855922d93b1040f8d56bf1be7e16ae1db932fa922c8a577f762d7147ad511132e6c30c155d6c917e00a875bb2a4e1cb7928e68930c4f76d5479b46f09d98f6afe1e41c5e47601823bc5a041997ce00be10419';
const outputFile = path.join(__dirname, '../competitors-strapi-export.tsv');

// Base columns
const baseHeaders = [
  'PageSlug', 'Status', 'PublishDate', 'UpdateDate', 'ParentPageSlug',
  'MetaTitle', 'Meta Description', 'Robots Meta Tag', 'Canonical URL',
  'Schema Type', 'Primary Keyword', 'Secondary Keywords', 'PageTitle', 
  'MainContent', 'AuthorName'
];

// Comparison feature columns
const featureHeaders = [
  'Trial',
  'Pricing Plan',
  'Require Source Code Access',
  'Data Retention Period',
  'Users/Teams',
  'Repositories',
  'Contribution Score',
  'Number of Commits',
  'Number of Pull Requests',
  'Number of Code Reviews',
  'Number of Issues',
  'Cycle Time',
  'Coding Time',
  'Pickup Time',
  'Review Time',
  'Deployment Frequency',
  'Change Lead Time',
  'Change Failure Rate',
  'Other Additional Metrics',
  'Alerts',
  'Benchmarking',
  'Individual Performance Review',
  'XP for Contributions, Levels',
  'Challenges and Achievements',
  'Appreciation Badges',
  'Email Reports',
  'Data Export',
  'API',
  'Support',
  'Account Manager',
  'Individual Training/Consulting',
  'GitHub',
  'GitLab',
  'BitBucket',
  'Slack',
  'Jira',
  'Other'
];

const headers = [...baseHeaders, ...featureHeaders];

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

async function fetchAllCompetitors() {
  const { data } = await makeRequest('/competitors?populate=*');
  return data || [];
}

async function fetchDevactivityFree() {
  const { data } = await makeRequest('/devactivity-free?populate=*');
  return Array.isArray(data) ? data[0] : data;
}

async function fetchDevactivityPremium() {
  const { data } = await makeRequest('/devactivity-premium?populate=*');
  return Array.isArray(data) ? data[0] : data;
}

function formatDate(dateString) {
  if (!dateString) return '';
  try {
    const date = new Date(dateString);
    return date.toISOString().split('T')[0];
  } catch {
    return '';
  }
}

function escapeTsvField(field) {
  if (field === null || field === undefined) return '';
  const str = String(field);
  return str.replace(/\t/g, '    ').replace(/"/g, '""').replace(/\n/g, ' ').replace(/\r/g, '');
}

function getFeatureValue(competitor, featureTitle) {
  if (!competitor?.attributes?.Item) return '';
  
  const item = competitor.attributes.Item.find(i => i.title === featureTitle);
  if (!item) return '';
  
  // Return textValue if available, otherwise booleanValue, otherwise empty
  if (item.textValue !== null && item.textValue !== undefined && item.textValue !== '') {
    return item.textValue;
  }
  if (item.booleanValue === true) {
    return 'Yes';
  }
  if (item.booleanValue === false) {
    return 'No';
  }
  return '';
}

function buildMainContent(competitor) {
  if (!competitor?.attributes) return '';
  
  const name = competitor.attributes.Name || '';
  const description = competitor.attributes.description || '';
  
  let html = `<h1>${name} Alternative</h1>`;
  html += `<h2>${name} VS devActivity</h2>`;
  
  if (description) {
    html += `<p>${description}</p>`;
  }
  
  // Add comparison table structure note
  html += `<p>This page contains a detailed comparison table between ${name} and devActivity, including features, pricing, and capabilities.</p>`;
  
  return html;
}

async function processCompetitor(competitor, devactivityFree, devactivityPremium) {
  const attributes = competitor.attributes || {};
  
  const slug = attributes.slug || '';
  const name = attributes.Name || '';
  const pageSlug = `${slug}-vs-devactivity`;
  
  const createdAt = attributes.createdAt || '';
  const updatedAt = attributes.updatedAt || '';
  const publishedAt = attributes.publishedAt || createdAt;
  
  const status = publishedAt ? 'Published' : 'Draft';
  const publishDate = formatDate(publishedAt);
  const updateDate = formatDate(updatedAt);
  
  const canonicalURL = `https://devactivity.com/compare/${pageSlug}`;
  const metaTitle = attributes.metaTitle || `${name} vs devActivity Comparison`;
  const metaDescription = attributes.metaDescription || `${name} vs devActivity Comparison Table`;
  
  const mainContent = buildMainContent(competitor);
  
  // Build base data
  const baseData = {
    PageSlug: pageSlug,
    Status: status,
    PublishDate: publishDate,
    UpdateDate: updateDate,
    ParentPageSlug: 'compare',
    MetaTitle: metaTitle,
    'Meta Description': metaDescription,
    'Robots Meta Tag': 'index, follow',
    'Canonical URL': canonicalURL,
    'Schema Type': 'Article',
    'Primary Keyword': attributes.primaryKeyword || '',
    'Secondary Keywords': attributes.secondaryKeywords || '',
    PageTitle: `${name} vs devActivity`,
    MainContent: mainContent,
    AuthorName: ''
  };
  
  // Build feature data - map each feature header to competitor's value
  const featureData = {};
  featureHeaders.forEach(featureTitle => {
    featureData[featureTitle] = getFeatureValue(competitor, featureTitle);
  });
  
  return { ...baseData, ...featureData };
}

async function generateTSV() {
  console.log('Fetching competitors from Strapi...');
  console.log(`API Host: ${STRAPI_API_HOST}`);
  
  try {
    const competitors = await fetchAllCompetitors();
    console.log(`Fetched ${competitors.length} competitors from Strapi`);
    
    // Fetch devActivity Free and Premium for reference (not exported, but needed for structure)
    const devactivityFree = await fetchDevactivityFree();
    const devactivityPremium = await fetchDevactivityPremium();
    console.log('Fetched devActivity Free and Premium data');
    
    const rows = [headers.map(escapeTsvField).join('\t')];
    
    for (const competitor of competitors) {
      try {
        const data = await processCompetitor(competitor, devactivityFree, devactivityPremium);
        const row = headers.map(header => escapeTsvField(data[header] || ''));
        rows.push(row.join('\t'));
        console.log(`Processed: ${data.PageSlug}`);
      } catch (error) {
        console.error(`Error processing competitor ${competitor.id}:`, error.message);
      }
    }
    
    fs.writeFileSync(outputFile, rows.join('\n'), 'utf-8');
    console.log(`\nTSV file generated: ${outputFile}`);
    console.log(`Total competitors processed: ${competitors.length}`);
    
    // Also save devActivity Free and Premium data as JSON for layout use
    const devactivityData = {
      free: devactivityFree,
      premium: devactivityPremium
    };
    const devactivityDataFile = path.join(__dirname, '../devactivity.com/lib/devactivity-comparison-data.json');
    fs.writeFileSync(devactivityDataFile, JSON.stringify(devactivityData, null, 2), 'utf-8');
    console.log(`\ndevActivity comparison data saved to: ${devactivityDataFile}`);
    
  } catch (error) {
    console.error('Error fetching competitors:', error.message);
    throw error;
  }
}

generateTSV().catch(console.error);

