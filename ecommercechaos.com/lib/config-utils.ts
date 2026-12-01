import { readFile } from 'fs/promises';
import { join } from 'path';

export interface SiteConfig {
  siteName?: string;
  siteDomain?: string;
  sheets?: Array<{
    name: string;
    itemsPerPage?: string | number;
  }>;
}

/**
 * Reads and parses site-config.json
 */
export async function getSiteConfig(sitePath: string): Promise<SiteConfig> {
  try {
    const configPath = join(sitePath, 'site-config.json');
    const configContent = await readFile(configPath, 'utf-8');
    return JSON.parse(configContent);
  } catch {
    return {};
  }
}

/**
 * Gets pagination config from site config
 */
export async function getPaginationConfig(sitePath: string): Promise<Record<string, number>> {
  const config = await getSiteConfig(sitePath);
  const paginationConfig: Record<string, number> = {};
  
  if (config.sheets) {
    config.sheets.forEach((sheet) => {
      if (sheet.name && sheet.itemsPerPage) {
        paginationConfig[sheet.name] = parseInt(String(sheet.itemsPerPage), 10) || 0;
      }
    });
  }
  
  return paginationConfig;
}

/**
 * Gets items per page for a specific content type
 */
export async function getItemsPerPage(sitePath: string, contentType: string | null): Promise<number | null> {
  if (!contentType) return null;
  
  const config = await getSiteConfig(sitePath);
  if (config.sheets) {
    const sheetConfig = config.sheets.find((sheet) => sheet.name === contentType);
    if (sheetConfig?.itemsPerPage) {
      return parseInt(String(sheetConfig.itemsPerPage), 10) || null;
    }
  }
  return null;
}

/**
 * Gets content type names from config (for filtering organizational pages)
 */
export async function getContentTypeNames(sitePath: string): Promise<Set<string>> {
  const config = await getSiteConfig(sitePath);
  return new Set(config.sheets?.map((sheet) => sheet.name) || []);
}

