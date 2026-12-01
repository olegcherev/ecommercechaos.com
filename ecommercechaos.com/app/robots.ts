import { MetadataRoute } from 'next';
import { readFile } from 'fs/promises';
import { join } from 'path';

async function getSiteConfig() {
  const configPath = join(process.cwd(), 'site-config.json');
  try {
    const config = await readFile(configPath, 'utf-8');
    return JSON.parse(config);
  } catch {
    return { siteDomain: '' };
  }
}

export default async function robots(): Promise<MetadataRoute.Robots> {
  const config = await getSiteConfig();
  const baseUrl = config.siteDomain 
    ? `https://${config.siteDomain}` 
    : 'https://example.com';
  
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        //disallow: ['/api/', '/_next/'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}

