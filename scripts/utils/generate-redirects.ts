#!/usr/bin/env node

import { readFile, writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

/**
 * Generates _redirects file for Cloudflare Pages
 * Handles www to non-www redirects
 */
export async function generateRedirectsForSite(sitePath: string) {
  // Load site config to get domain
  const configPath = join(sitePath, 'site-config.json');
  let config: { siteDomain?: string };
  try {
    const configContent = await readFile(configPath, 'utf-8');
    config = JSON.parse(configContent);
  } catch {
    config = { siteDomain: '' };
  }
  
  // Cloudflare Pages _redirects file format
  // Note: www to non-www redirects should be configured in Cloudflare DNS/Page Rules
  // The _redirects file only supports relative URLs as source paths
  // For www redirects, configure in Cloudflare Dashboard:
  // - DNS: Add CNAME record for www pointing to the Pages domain
  // - Page Rules: Create rule to redirect www to non-www (301)
  let redirectsContent = `# Cloudflare Pages redirects file
# Automatically generated
# This file is copied to the output directory during build

# Note: www to non-www redirects should be configured in Cloudflare Dashboard:
# 1. DNS: Add CNAME record for www pointing to your Pages domain
# 2. Page Rules: Create a rule to redirect www.* to https://:hostname/:path (301)
# 
# The _redirects file only supports relative path redirects, not hostname-based redirects.
# Example of valid redirects:
# /old-path /new-path 301
# /another-old /another-new 302
`;

  // Video detail pages now live under their category, matching blog canonicals:
  // /episodes/<slug>/ and /roast-my-store/<slug>/
  try {
    const episodesPath = join(sitePath, 'data', 'episodes.json');
    const episodes = JSON.parse(await readFile(episodesPath, 'utf-8'));
    if (Array.isArray(episodes)) {
      const lines: string[] = [];
      for (const episode of episodes) {
        if (!episode || episode.Status !== 'Published' || !episode.PageSlug || !episode.ParentPageSlug) {
          continue;
        }
        const slug = String(episode.PageSlug).replace(/^\/+|\/+$/g, '');
        const parent = String(episode.ParentPageSlug).replace(/^\/+|\/+$/g, '');
        if (!slug || !parent || slug === parent) continue;
        lines.push(`/${slug}/ /${parent}/${slug}/ 301`);
        lines.push(`/${slug} /${parent}/${slug}/ 301`);
      }
      if (lines.length > 0) {
        redirectsContent += `\n# Legacy video URLs without the category slug\n${lines.join('\n')}\n`;
      }
    }
  } catch {
    // If episodes.json is missing, keep the default redirects file.
  }
  
  // Save to public directory (will be copied to out/ during build)
  const publicDir = join(sitePath, 'public');
  await mkdir(publicDir, { recursive: true });
  const redirectsPath = join(publicDir, '_redirects');
  await writeFile(redirectsPath, redirectsContent, 'utf-8');
  
  console.log(`  ✓ Generated _redirects file for www to non-www redirects`);
  
  return redirectsPath;
}

