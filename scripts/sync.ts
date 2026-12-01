#!/usr/bin/env node

import { join } from 'path';
import { loadSiteConfig, findAllSiteConfigs } from './utils/config-loader.js';
import { fetchAndSaveSheet } from './utils/sheets-fetcher.js';
import { generateLayouts } from './generate-layouts.js';
import { generateSitemapForSite } from './utils/generate-sitemap.js';
import { generateRedirectsForSite } from './utils/generate-redirects.js';

async function syncSite(sitePath: string, configPath: string) {
  console.log(`\n📡 Syncing site: ${sitePath}`);
  
  const config = await loadSiteConfig(configPath);
  console.log(`Site: ${config.siteName} (${config.siteDomain})`);
  console.log(`Spreadsheet ID: ${config.spreadsheetId}`);
  
  const dataDir = join(sitePath, 'data');
  
  for (const sheet of config.sheets) {
    const outputPath = join(dataDir, `${sheet.name}.json`);
    console.log(`\n  Processing sheet: ${sheet.name} (GID: ${sheet.gid})`);
    
    try {
      await fetchAndSaveSheet(
        config.spreadsheetId,
        sheet.gid,
        outputPath
      );
    } catch (error) {
      console.error(`  ❌ Error syncing sheet ${sheet.name}:`, error);
      throw error;
    }
  }
  
  console.log(`\n✅ Successfully synced ${config.siteName}`);
  
  // Generate layouts after syncing
  console.log(`\n🎨 Generating layouts...`);
  try {
    await generateLayouts(sitePath);
  } catch (error) {
    console.warn(`  ⚠ Could not generate layouts:`, error);
  }
  
  // Generate sitemap after syncing
  console.log(`\n🗺️  Generating sitemap...`);
  try {
    await generateSitemapForSite(sitePath);
  } catch (error) {
    console.warn(`  ⚠ Could not generate sitemap:`, error);
  }
  
  // Generate redirects file after syncing
  console.log(`\n🔄 Generating redirects...`);
  try {
    await generateRedirectsForSite(sitePath);
  } catch (error) {
    console.warn(`  ⚠ Could not generate redirects:`, error);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const siteName = args[0]; // Optional site name argument
  
  const rootDir = process.cwd();
  
  if (siteName) {
    // Sync specific site
    const sitePath = join(rootDir, siteName);
    const configPath = join(sitePath, 'site-config.json');
    
    try {
      await syncSite(sitePath, configPath);
    } catch (error) {
      console.error(`Failed to sync site ${siteName}:`, error);
      process.exit(1);
    }
  } else {
    // Sync all sites
    const sites = await findAllSiteConfigs(rootDir);
    
    if (sites.length === 0) {
      console.log('No site configs found. Create site-config.json in a site subfolder.');
      process.exit(1);
    }
    
    console.log(`Found ${sites.length} site(s) to sync\n`);
    
    for (const { path, config } of sites) {
      try {
        await syncSite(path, join(path, 'site-config.json'));
      } catch (error) {
        console.error(`Failed to sync ${config.siteName}:`, error);
        // Continue with other sites
      }
    }
  }
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});

