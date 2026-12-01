import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const pagesDir = path.join(__dirname, '../src/pages');
const outputFile = path.join(__dirname, '../ai-pages-export.tsv');

const headers = [
  'PageSlug', 'Status', 'PublishDate', 'UpdateDate', 'ParentPageSlug',
  'MetaTitle', 'Meta Description', 'Robots Meta Tag', 'Canonical URL',
  'Schema Type', 'Primary Keyword', 'Secondary Keywords', 'PageTitle', 'MainContent'
];

function extractValue(content, pattern, groupIndex = 1) {
  const match = content.match(pattern);
  return match ? match[groupIndex].trim() : '';
}

function extractPageContent(content) {
  const startMatch = content.match(/const\s+PageContent\s*=\s*\{/);
  if (!startMatch) return null;

  const startIndex = startMatch.index + startMatch[0].length;
  let braceCount = 1;
  let i = startIndex;
  let inString = false;
  let stringChar = '';

  while (i < content.length && braceCount > 0) {
    const char = content[i];
    if (!inString) {
      if (char === '{') braceCount++;
      else if (char === '}') braceCount--;
      else if ((char === '"' || char === "'") && content[i - 1] !== '\\') {
        inString = true;
        stringChar = char;
      }
    } else {
      if (char === stringChar && content[i - 1] !== '\\') {
        inString = false;
      }
    }
    i++;
  }
  const pageContentStr = content.substring(startIndex, i - 1);
  const pageContent = {};

  const extractField = (field) => {
    const match = pageContentStr.match(new RegExp(`${field}:\\s*['"]([\\s\\S]*?)['"]`));
    if (match) return match[1];
    return '';
  };

  pageContent.contentTitle = extractField('contentTitle');
  pageContent.tagline = extractField('tagline');
  pageContent.shortDescription = extractField('shortDescription');
  pageContent.titleScreenshot = extractField('titleScreenshot');

  return pageContent;
}

function extractFeatures(content, arrayName) {
  // Match the array with multiline support - find from const to closing bracket
  const arrayStart = content.indexOf(`const ${arrayName} = [`);
  if (arrayStart === -1) return [];
  
  let bracketCount = 0;
  let inString = false;
  let stringChar = '';
  let i = arrayStart + `const ${arrayName} = [`.length;
  let arrayEnd = -1;
  
  // Find the closing bracket
  while (i < content.length) {
    const char = content[i];
    if (!inString) {
      if (char === '[') bracketCount++;
      else if (char === ']') {
        if (bracketCount === 0) {
          arrayEnd = i;
          break;
        }
        bracketCount--;
      } else if ((char === '"' || char === "'") && content[i - 1] !== '\\') {
        inString = true;
        stringChar = char;
      }
    } else {
      if (char === stringChar && content[i - 1] !== '\\') {
        inString = false;
      }
    }
    i++;
  }
  
  if (arrayEnd === -1) return [];
  
  const featuresContent = content.substring(arrayStart + `const ${arrayName} = [`.length, arrayEnd);
  
  // Extract features - split by closing brace followed by comma or end
  const featureBlocks = featuresContent.split(/\},\s*(?=\{|\s*$)/).filter(b => b.trim());
  const matches = [];
  
  for (const block of featureBlocks) {
    const nameMatch = block.match(/name:\s*['"]([^'"]+)['"]/);
    // Description can be multiline, extract everything between description: and icon:
    const descMatch = block.match(/description:\s*['"]?([\s\S]*?)['"]?\s*,\s*icon:/);
    if (nameMatch) {
      matches.push({
        name: nameMatch[1],
        description: descMatch ? descMatch[1].trim().replace(/\s+/g, ' ') : ''
      });
    }
  }
  
  return matches;
}

function extractMainContentForAI(content, pageContent, filename) {
  let htmlContent = '';

  // Title and description
  htmlContent += `<h1 class="text-lg font-semibold text-indigo-600">${pageContent.contentTitle}</h1> `;
  htmlContent += `<p class="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">${pageContent.tagline}</p> `;
  htmlContent += `<p class="text-xl">${pageContent.shortDescription}</p> `;

  // Extract features arrays
  const features = extractFeatures(content, 'features');
  const features2 = extractFeatures(content, 'features2');

  // First section: Data-powered prompt builder
  htmlContent += `<h2 class="text-base font-semibold leading-7 text-indigo-600">Data-powered prompt builder</h2> `;
  htmlContent += `<h3 class="mt-2 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">Prompt presets and templates</h3> `;
  htmlContent += `<p class="mt-6 text-lg leading-8 text-gray-600">Easily create, customize, and share prompts with colleagues, enriching them with meaningful data for more accurate recommendations, while maintaining control over the selected data blocks.</p> `;

  if (features.length > 0) {
    htmlContent += `<dl class="mt-10 max-w-xl space-y-8 text-base leading-7 text-gray-600 lg:max-w-none">`;
    features.forEach(feature => {
      htmlContent += `<div class="relative pl-9">`;
      htmlContent += `<dt class="inline font-semibold text-gray-900">${feature.name}</dt> `;
      htmlContent += `<dd class="inline">${feature.description}</dd>`;
      htmlContent += `</div>`;
    });
    htmlContent += `</dl> `;
  }

  // First image
  htmlContent += `<img src="/img/screenshots/AI-Prompt-Builder-devActivity.png" alt="AI Prompt Builder" class="object-contain" style="display: block; margin: 0 auto;" /> `;

  // Second section: Fine-tuned pre-trained model
  htmlContent += `<h2 class="text-base font-semibold leading-7 text-indigo-600">Fine-tuned pre-trained model</h2> `;
  htmlContent += `<h3 class="mt-2 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">Actionable and practical insights and recommendations</h3> `;
  htmlContent += `<p class="mt-6 text-lg leading-8 text-gray-600">Harness data-driven insights in performance reviews for personalized professional growth, identify patterns and actionable insights in retrospectives to drive continuous improvement, and leverage trend analysis in contributions and work quality reports to optimize development workflows.</p> `;

  if (features2.length > 0) {
    htmlContent += `<dl class="mt-10 max-w-xl space-y-8 text-base leading-7 text-gray-600 lg:max-w-none">`;
    features2.forEach(feature => {
      htmlContent += `<div class="relative pl-9">`;
      htmlContent += `<dt class="inline font-semibold text-gray-900">${feature.name}</dt> `;
      htmlContent += `<dd class="inline">${feature.description}</dd>`;
      htmlContent += `</div>`;
    });
    htmlContent += `</dl> `;
  }

  // Second image
  htmlContent += `<img src="/img/screenshots/AI-Response-devActivity.png" alt="AI Response" class="object-contain" style="display: block; margin: 0 auto;" /> `;

  return htmlContent.replace(/\s+/g, ' ').trim();
}

function extractMainContentForG4OS(content, filename) {
  let htmlContent = '';

  // Hero section
  htmlContent += `<h1 class="text-2xl font-bold tracking-tight text-gray-900 sm:text-5xl">Gamification for Open Source (G4OS)</h1> `;
  htmlContent += `<p class="mt-6 text-xl text-gray-500">The Initiative aims to demonstrate that game elements can empower open-source projects, enhancing contributor participation and engagement.</p> `;
  htmlContent += `<img src="/img/g4os_dashboard.png" alt="G4OS Dashboard" class="object-contain" style="display: block; margin: 0 auto;" /> `;

  // Initiative Objective
  htmlContent += `<h2 class="mt-8 text-2xl font-bold tracking-tight text-gray-900">Initiative Objective</h2> `;
  htmlContent += `<p class="mt-6 text-xl text-gray-500">Validate and assess the beneficial effects of gamification on various facets of the Open Source Contributors community:</p> `;
  htmlContent += `<ul role="list" class="mt-8 max-w-xl space-y-4 text-gray-600">`;
  htmlContent += `<li>Boosting community engagement, measured by number of active contributors, monthly contributions, and contribution frequency (days with contributions)</li>`;
  htmlContent += `<li>Reactivating number of inactive contributors through gamification.</li>`;
  htmlContent += `<li>Ensuring more efficient onboarding, seen in the percentage of first-time contributors who return.</li>`;
  htmlContent += `<li>Acquiring new talent, gauged by the number of first-time contributors.</li>`;
  htmlContent += `</ul> `;

  htmlContent += `<p class="mt-6 text-xl text-gray-500">Targeted Contributor Segments:</p>`;
  htmlContent += `<ul role="list" class="mt-8 max-w-xl space-y-4 text-gray-600">`;
  htmlContent += `<li><strong class="font-semibold text-gray-900">Active Contributors</strong><br />Those who have made at least one contribution in the last 45 days.</li>`;
  htmlContent += `<li><strong class="font-semibold text-gray-900">Inactive Contributors</strong><br />Those whose last contribution was 60 days ago or more.</li>`;
  htmlContent += `<li><strong class="font-semibold text-gray-900">First-time Contributors</strong><br />Newcomers making their initial contributions.</li>`;
  htmlContent += `<li><strong class="font-semibold text-gray-900">Repository Consumers</strong><br />Individuals who interact with the repository without contributing</li>`;
  htmlContent += `</ul> `;

  // How It Works section
  htmlContent += `<h2 class="mt-2 text-center text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">How It Works</h2> `;
  htmlContent += `<p class="mt-6 text-xl leading-8">The concept entails <strong class="font-semibold text-gray-900">granting Experience Points (XP) as rewards</strong> for contributions to open source projects, which include actions like:</p>`;
  htmlContent += `<ul role="list" class="mt-8 max-w-xl space-y-4 px-10 text-gray-600">`;
  htmlContent += `<li>Code Commit</li>`;
  htmlContent += `<li>Pull Request</li>`;
  htmlContent += `<li>Code Review</li>`;
  htmlContent += `<li>Issue Resolution</li>`;
  htmlContent += `</ul> `;
  htmlContent += `<p class="mt-6 text-xl leading-8">Contributors can earn achievements and extra XP by completing challenges, and their accumulated XP decides their level, which can range from 1 to 120+.</p> `;

  // Engagement section
  htmlContent += `<h3 class="mt-6 text-center text-xl font-semibold text-indigo-600">Engagement (and retention)</h3>`;
  htmlContent += `<p class="mt-6 text-xl text-gray-500">We seek to boost community engagement, and our key performance indicators (KPIs) include tracking the <strong>number of active contributors</strong>, measuring the <strong>total XP (contribution score)</strong>, and assessing <strong>contribution frequency</strong> (measured as the number of days with contributions in a month). This facet emphasizes continuous and meaningful participation within the open source community.</p>`;
  htmlContent += `<ul role="list" class="mt-8 max-w-xl space-y-4 text-gray-600">`;
  htmlContent += `<li><strong class="font-semibold text-gray-900">Monthly challenges</strong> aim to boost both the overall number of contributions and contributions of specific types. Additionally, we may introduce challenges focused on improving work quality metrics to enhance development iterations.</li>`;
  htmlContent += `<li><strong class="font-semibold text-gray-900">Accumulative challenges</strong> primarily target contributor retention, rewarding milestones based on years and total contribution count.</li>`;
  htmlContent += `<li><strong class="font-semibold text-gray-900">Custom challenges</strong> allow to establish tailored challenges linked to specific issue resolutions, come with customized achievements (badges and titles) and XP rewards, designed to incentivize the completion of significant tasks.</li>`;
  htmlContent += `</ul> `;
  htmlContent += `<img src="/img/engagement.png" alt="Engagement" class="object-contain" style="display: block; margin: 0 auto;" /> `;

  // Reactivation section
  htmlContent += `<h3 class="mt-6 text-center text-xl font-semibold text-indigo-600">Reactivation</h3>`;
  htmlContent += `<p class="mt-6 text-xl text-gray-500">We aim to reignite the involvement of previously inactive contributors. Our primary KPI for reactivation is the <strong>number of inactive contributors</strong> who are successfully reengaged. We believe that by infusing gamification elements, we can revitalize and rekindle the enthusiasm of valuable contributors who may have temporarily stepped back.</p>`;
  htmlContent += `<img src="/img/reactivation.png" alt="Reactivation" class="object-contain" style="display: block; margin: 0 auto;" /> `;

  // Onboarding section
  htmlContent += `<h3 class="mt-6 text-center text-xl font-semibold text-indigo-600">Onboarding</h3>`;
  htmlContent += `<p class="mt-6 text-xl text-gray-500">A seamless onboarding process is crucial. We intend to measure onboarding success by assessing the <strong>percentage of first-time contributors who contribute more than once</strong>. This metric reflects the effectiveness of our gamification strategy in creating an environment where new contributors feel welcomed and motivated to continue their journey within the open source realm.</p>`;
  htmlContent += `<img src="/img/onboarding.png" alt="Onboarding" class="object-contain" style="display: block; margin: 0 auto;" /> `;

  // Acquisition section
  htmlContent += `<h3 class="mt-6 text-center text-xl font-semibold text-indigo-600">Acquisition</h3>`;
  htmlContent += `<p class="mt-6 text-xl text-gray-500">The open source community thrives when it attracts fresh talent. We will monitor the <strong>number of first-time contributors</strong> as a key KPI for acquisition. By tracking this metric, we can gauge the appeal of our gamified approach in attracting and retaining new blood within the community. The core idea revolves around offering a range of widgets that can be seamlessly integrated into the repository description. This enhances the repository's visual appeal for potential contributors by showcasing elements like Top Contributors and Latest Achievements, linked to a Public Dashboard containing more comprehensive statistics.</p>`;
  htmlContent += `<img src="/img/acquisition.png" alt="Acquisition" class="object-contain" style="display: block; margin: 0 auto;" /> `;

  // Who can participate
  htmlContent += `<h2 class="mt-2 text-3xl font-bold text-gray-900 sm:text-4xl">Who can participate</h2>`;
  htmlContent += `<p class="text-xl font-semibold text-gray-900">Public Repo Maintainers</p>`;
  htmlContent += `<p class="mt-3 text-base text-gray-500">Join us today. Ensure you have the necessary permissions to install the app from GitHub Marketplace</p>`;
  htmlContent += `<p class="text-xl font-semibold text-gray-900">Writers covering Open Source</p>`;
  htmlContent += `<p class="mt-3 text-base text-gray-500">Assist in spreading the word about the G4OS Initiative and reaching as many contributors as we can</p>`;
  htmlContent += `<p class="text-xl font-semibold text-gray-900">Scientists / Researchers</p>`;
  htmlContent += `<p class="mt-3 text-base text-gray-500">Propose fresh methods and experiments to enhance the enjoyment of contributors in the process.</p>`;

  // Summary
  htmlContent += `<h2 class="mt-12 text-3xl font-bold text-gray-900 sm:text-4xl">Summary</h2>`;
  htmlContent += `<p class="mt-6 text-2xl text-gray-500"><a class="text-indigo-600 underline hover:no-underline" href="https://octoverse.github.com/" target="_blank" rel="noreferrer">Octoverse 2022 Report</a>: 90% of companies use open source</p>`;
  htmlContent += `<p class="mt-6 text-left text-xl text-gray-500">It's truly exciting to realize that a mere <strong>10% increase in engagement</strong> can have a profound effect on the vast open-source community, benefiting millions of users and fostering accelerated growth for projects. This positive impact extends from individual users to large corporations relying on open source solutions. Join us in gamifying Open Source and making this vision a reality!</p>`;

  // FAQs
  htmlContent += `<h2 class="text-2xl font-bold tracking-tight text-gray-900">Frequently asked questions</h2>`;
  htmlContent += `<p class="mt-4 text-base text-gray-500">If you're unable to locate what you need, don't hesitate to <a href="/contact-us" class="font-medium text-indigo-600 hover:text-indigo-500">contact us</a> with your enquiry.</p>`;
  htmlContent += `<dl class="mt-12 grid grid-cols-1 gap-y-10 sm:mt-16 md:grid-cols-2 md:gap-x-6">`;
  htmlContent += `<div><dt class="text-base font-medium text-gray-900">Is this Initiative available on GitLab or BitBucket?</dt>`;
  htmlContent += `<dd class="mt-3 text-sm text-gray-500">Currently, our gamification features are exclusively available for the GitHub ecosystem. GitLab and BitBucket integrations are not supported at this time. Expanding to other platforms is indeed on our roadmap. We recognize the importance of inclusivity and plan to make our gamification initiative available on GitLab, BitBucket, and potentially other platforms in the future.</dd></div>`;
  htmlContent += `<div><dt class="text-base font-medium text-gray-900">Can I participate with Private Repo?</dt>`;
  htmlContent += `<dd class="mt-3 text-sm text-gray-500">Only Public repos may participate so we can evaluate the results transparently. If you wish to implement gamification features in private repositories, you can explore the devActivity app for this purpose.</dd></div>`;
  htmlContent += `</dl>`;

  // Resources
  htmlContent += `<h2 class="text-2xl font-bold tracking-tight text-gray-900">Resources</h2>`;
  htmlContent += `<p class="mt-4 text-base text-gray-500">If you can't find what you're looking for, you can always <a href="/contact-us" class="font-medium text-indigo-600 hover:text-indigo-500">contact us</a> with your enquiry.</p>`;
  htmlContent += `<ul role="list" class="mt-8 max-w-xl space-y-4 text-gray-600">`;
  htmlContent += `<li>G4OS Public Dashboard (coming soon)</li>`;
  htmlContent += `<li><a href="/g4os-press-kit">Press Kit</a></li>`;
  htmlContent += `<li><a href="https://help.devactivity.com/en/articles/9306141-xp-and-levels#h_91948770c2">XP to Levels Table</a></li>`;
  htmlContent += `<li><a href="https://help.devactivity.com/en/articles/9306167-challenges-configuration">Challenge Types</a></li>`;
  htmlContent += `</ul>`;

  // Publications
  htmlContent += `<h2 class="mt-6 text-2xl font-bold tracking-tight text-gray-900">Publications</h2>`;
  htmlContent += `<ul role="list" class="mt-8 max-w-xl space-y-4 text-gray-600">`;
  htmlContent += `<li><a href="/posts/exploring-the-gamification-landscape-market-insights-studies-initiatives-and-real-cases/">Our review of various gamification studies</a></li>`;
  htmlContent += `</ul>`;

  return htmlContent.replace(/\s+/g, ' ').trim();
}

function processFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const filename = path.basename(filePath, '.js');
  const pageSlug = filename;

  const metaTitle = extractValue(content, /<title>([^<]+)<\/title>/);
  const metaDescription = extractValue(content, /<meta\s+name=["']description["']\s+content=["']([^"']+)["']/);
  const primaryKeyword = '';

  let mainContent = '';
  let pageTitle = metaTitle;
  
  if (filename === 'ai') {
    const pageContent = extractPageContent(content);
    if (pageContent) {
      mainContent = extractMainContentForAI(content, pageContent, filename);
      // Use contentTitle as PageTitle if available
      if (pageContent.contentTitle) {
        pageTitle = pageContent.contentTitle;
      }
    }
  } else if (filename === 'gamification-for-open-source') {
    mainContent = extractMainContentForG4OS(content, filename);
  }

  return {
    PageSlug: pageSlug,
    Status: 'Published',
    PublishDate: '',
    UpdateDate: '',
    ParentPageSlug: '/',
    MetaTitle: metaTitle,
    'Meta Description': metaDescription,
    'Robots Meta Tag': 'index, follow',
    'Canonical URL': `https://devactivity.com/${pageSlug}`,
    'Schema Type': '',
    'Primary Keyword': primaryKeyword,
    'Secondary Keywords': '',
    PageTitle: pageTitle,
    MainContent: mainContent
  };
}

function escapeTsvField(field) {
  if (field === null || field === undefined) return '';
  const str = String(field);
  return str.replace(/\t/g, '    ').replace(/"/g, '""');
}

function generateTSV() {
  const filesToProcess = [
    'ai.js',
    'gamification-for-open-source.js'
  ];

  const rows = [headers.map(escapeTsvField).join('\t')];

  for (const file of filesToProcess) {
    const filePath = path.join(pagesDir, file);
    if (!fs.existsSync(filePath)) {
      console.error(`File not found: ${filePath}`);
      continue;
    }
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
  console.log(`Total pages processed: ${filesToProcess.length}`);
}

generateTSV();

