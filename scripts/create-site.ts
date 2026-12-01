#!/usr/bin/env node

import { mkdir, writeFile, cp } from 'fs/promises';
import { join } from 'path';
import { readdir } from 'fs/promises';
import { generateLayouts } from './generate-layouts.js';

/**
 * Creates a new site from template
 */
async function createSite(siteName: string) {
  const rootDir = process.cwd();
  const templateDir = join(rootDir, 'cherevatyy.com');
  const newSiteDir = join(rootDir, siteName);

  console.log(`Creating new site: ${siteName}...`);

  // Check if site already exists
  try {
    await readdir(newSiteDir);
    console.error(`❌ Site ${siteName} already exists!`);
    process.exit(1);
  } catch {
    // Directory doesn't exist, good to proceed
  }

  // Create directory
  await mkdir(newSiteDir, { recursive: true });

  // Copy template files
  // This includes all latest features:
  // - Dark theme styling (globals.css, tailwind.config.js)
  // - Fixed Header/Footer (no root page, no dropdowns)
  // - Mobile menu with working hamburger icon
  // - Blog category handling
  // - Content type-based layouts
  // - Local content-processor and types
  // - Sitemap and robots.txt generation
  // - www to non-www redirects (_redirects file)
  // - Pagination with configurable items per page (Pagination component)
  // - Dynamic breadcrumbs with Schema.org markup
  // - Contact form with spam protection
  const filesToCopy = [
    'package.json',
    'tsconfig.json',
    'next.config.js',
    'tailwind.config.js',
    'postcss.config.js',
    'app',           // Includes all page components, sitemap.ts, robots.ts, icon.svg
    'components',    // Header (with mobile menu), Footer, ContentDisplay, layouts
    'lib',           // content.ts, content-processor.ts, types.ts, content-types.ts
    'public',        // Includes _redirects file for www to non-www redirects
  ];

  for (const file of filesToCopy) {
    const src = join(templateDir, file);
    const dest = join(newSiteDir, file);
    try {
      await cp(src, dest, { recursive: true });
      console.log(`  ✓ Copied ${file}`);
    } catch (error) {
      console.warn(`  ⚠ Could not copy ${file}:`, error);
    }
  }

  // Create data directory first
  await mkdir(join(newSiteDir, 'data'), { recursive: true });
  console.log(`  ✓ Created data directory`);

  // Create site-config.json (must be created before generating layouts)
  const config = {
    siteName: siteName.replace(/\.(com|net|org)$/, ''),
    siteDomain: siteName,
    spreadsheetId: 'YOUR_SPREADSHEET_ID',
    sheets: [
      {
        name: 'pages',
        gid: '0',
        layout: 'default',
        itemsPerPage: 12, // Optional: number of items per page for pagination
      },
    ],
  };

  const configPath = join(newSiteDir, 'site-config.json');
  await writeFile(
    configPath,
    JSON.stringify(config, null, 2),
    'utf-8'
  );
  console.log(`  ✓ Created site-config.json`);

  // Generate layouts (after config is created)
  console.log(`\n🎨 Generating layouts...`);
  try {
    await generateLayouts(newSiteDir);
  } catch (error) {
    console.warn(`  ⚠ Could not generate layouts:`, error);
  }

  console.log(`\n✅ Site ${siteName} created successfully!`);
  console.log(`\nNext steps:`);
  console.log(`1. Edit ${siteName}/site-config.json`);
  console.log(`2. Add your Google Sheets IDs and GIDs`);
  console.log(`3. Configure itemsPerPage for each content type (optional, enables pagination)`);
  console.log(`4. Run: npm run sync:site ${siteName}`);
  console.log(`5. cd ${siteName} && npm install`);
  console.log(`6. npm run dev`);
}

async function main() {
  const args = process.argv.slice(2);
  const siteName = args[0];

  if (!siteName) {
    console.error('Usage: tsx scripts/create-site.ts <site-name>');
    console.error('Example: tsx scripts/create-site.ts cart2cart.net');
    process.exit(1);
  }

  await createSite(siteName);
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});

