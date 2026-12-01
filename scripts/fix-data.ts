#!/usr/bin/env node

/**
 * Utility script to fix malformed JSON data files
 * This can help identify and fix issues with parsed data
 */

import { readFile, writeFile } from 'fs/promises';
import { join } from 'path';

async function fixDataFile(filePath: string) {
  try {
    const content = await readFile(filePath, 'utf-8');
    const data = JSON.parse(content);
    
    if (!Array.isArray(data)) {
      console.error(`File ${filePath} is not an array`);
      return;
    }
    
    // Check for malformed objects (duplicate keys, keys that look like values)
    const issues: string[] = [];
    data.forEach((item, index) => {
      if (typeof item !== 'object' || item === null) {
        issues.push(`Row ${index}: Not an object`);
        return;
      }
      
      const keys = Object.keys(item);
      
      // Check if keys look like data values instead of headers
      const keysLookLikeData = keys.some(key => 
        key.includes('/') || 
        key.match(/^Date\(/) || 
        key === 'Published' ||
        (key.length > 50) ||
        key.match(/^[a-z-]+$/) // All lowercase with dashes
      );
      
      if (keysLookLikeData) {
        issues.push(`Row ${index}: Keys appear to be data values, not headers`);
      }
      
      // Check for duplicate keys (shouldn't happen in JSON, but check anyway)
      const uniqueKeys = new Set(keys);
      if (keys.length !== uniqueKeys.size) {
        issues.push(`Row ${index}: Duplicate keys detected`);
      }
    });
    
    if (issues.length > 0) {
      console.log(`\n⚠️  Issues found in ${filePath}:`);
      issues.forEach(issue => console.log(`  - ${issue}`));
      console.log(`\n💡 Recommendation: Re-sync this sheet using: npm run sync:site [site-name]`);
      console.log(`   The improved parser should fix these issues.\n`);
    } else {
      console.log(`✓ ${filePath} looks good!`);
    }
  } catch (error) {
    console.error(`Error reading ${filePath}:`, error);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const siteName = args[0];
  const fileName = args[1]; // Optional specific file
  
  if (!siteName) {
    console.error('Usage: tsx scripts/fix-data.ts <site-name> [file-name]');
    console.error('Example: tsx scripts/fix-data.ts cherevatyy.com blogposts.json');
    process.exit(1);
  }
  
  const rootDir = process.cwd();
  const sitePath = join(rootDir, siteName);
  const dataDir = join(sitePath, 'data');
  
  if (fileName) {
    await fixDataFile(join(dataDir, fileName));
  } else {
    const { readdir } = await import('fs/promises');
    const files = await readdir(dataDir);
    const jsonFiles = files.filter(f => f.endsWith('.json'));
    
    console.log(`Checking data files in ${dataDir}...\n`);
    for (const file of jsonFiles) {
      await fixDataFile(join(dataDir, file));
    }
  }
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});

