import { readFile } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

export interface SheetConfig {
  name: string;
  gid: string;
  layout?: string; // Optional layout name for this content type
}

export interface SiteConfig {
  siteName: string;
  siteDomain: string;
  spreadsheetId: string;
  sheets: SheetConfig[];
}

/**
 * Loads site config from a JSON file
 */
export async function loadSiteConfig(configPath: string): Promise<SiteConfig> {
  const content = await readFile(configPath, 'utf-8');
  return JSON.parse(content) as SiteConfig;
}

/**
 * Finds all site configs in the current directory
 */
export async function findAllSiteConfigs(
  rootDir: string = process.cwd()
): Promise<Array<{ path: string; config: SiteConfig }>> {
  const { readdir, stat } = await import('fs/promises');
  const sites: Array<{ path: string; config: SiteConfig }> = [];
  
  try {
    const entries = await readdir(rootDir);
    
    for (const entry of entries) {
      // Skip common non-site directories
      if (['node_modules', '.git', 'scripts', '.next', 'out', 'dist'].includes(entry)) {
        continue;
      }
      
      const sitePath = join(rootDir, entry);
      const configPath = join(sitePath, 'site-config.json');
      
      try {
        const stats = await stat(sitePath);
        // Only check directories
        if (!stats.isDirectory()) {
          continue;
        }
        
        const configStats = await stat(configPath);
        if (configStats.isFile()) {
          const config = await loadSiteConfig(configPath);
          sites.push({ path: sitePath, config });
        }
      } catch (error) {
        // Config file doesn't exist, skip
        continue;
      }
    }
  } catch (error) {
    console.warn(`Warning: Could not read directory ${rootDir}`);
  }
  
  return sites;
}

