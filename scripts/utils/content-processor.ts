import { readFile } from 'fs/promises';
import { join } from 'path';
import { ParsedRow } from './sheets-fetcher.js';

export interface ContentItem extends ParsedRow {
  PageSlug: string;
  Status: string;
  PublishDate?: string | null;
  UpdateDate?: string | null;
  ParentPageSlug?: string | null;
  MetaTitle?: string | null;
  'Meta Description'?: string | null;
  'Robots Meta Tag'?: string | null;
  'Canonical URL'?: string | null;
  'Schema Type'?: string | null;
  'Primary Keyword'?: string | null;
  'Secondary Keywords'?: string | null;
  PageTitle?: string | null;
  MainContent?: string | null;
  AuthorName?: string | null;
  Category?: string | null;
  Tags?: string | null;
  [key: string]: string | null | undefined;
}

export interface ContentHierarchy {
  [slug: string]: ContentItem & {
    children: ContentItem[];
  };
}

/**
 * Loads content from JSON file
 */
export async function loadContent(filePath: string): Promise<ContentItem[]> {
  const content = await readFile(filePath, 'utf-8');
  return JSON.parse(content) as ContentItem[];
}

/**
 * Normalizes a slug to ensure consistent format
 */
function normalizeSlug(slug: string | null | undefined): string | null {
  if (!slug || slug.trim() === '') {
    return null;
  }
  const trimmed = slug.trim();
  if (trimmed === '/' || trimmed === '') {
    return '/';
  }
  // Ensure it starts with /
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

/**
 * Builds hierarchy from flat content array
 */
export function buildHierarchy(content: ContentItem[]): ContentHierarchy {
  const hierarchy: ContentHierarchy = {};
  
  // First pass: normalize and create all items
  content.forEach((item) => {
    if (!item.PageSlug || item.Status !== 'Published') {
      return;
    }
    
    const normalizedSlug = normalizeSlug(item.PageSlug);
    if (!normalizedSlug) {
      return;
    }
    
    const normalizedParent = normalizeSlug(item.ParentPageSlug);
    
    hierarchy[normalizedSlug] = {
      ...item,
      PageSlug: normalizedSlug,
      ParentPageSlug: normalizedParent,
      children: [],
    };
  });
  
  // Second pass: link children to parents
  Object.values(hierarchy).forEach((item) => {
    const parentSlug = item.ParentPageSlug;
    if (parentSlug && hierarchy[parentSlug]) {
      hierarchy[parentSlug].children.push(item);
    }
  });
  
  return hierarchy;
}

/**
 * Gets root-level pages (pages with no parent or parent is "/")
 */
export function getRootPages(hierarchy: ContentHierarchy): ContentItem[] {
  return Object.values(hierarchy).filter(
    (item) => !item.ParentPageSlug || item.ParentPageSlug === '/'
  );
}

/**
 * Gets all pages for a specific parent
 */
export function getChildPages(
  hierarchy: ContentHierarchy,
  parentSlug: string
): ContentItem[] {
  const normalizedParent = normalizeSlug(parentSlug) || '/';
  const parent = hierarchy[normalizedParent];
  return parent ? parent.children : [];
}

/**
 * Gets a page by slug
 */
export function getPageBySlug(
  hierarchy: ContentHierarchy,
  slug: string
): (ContentItem & { children: ContentItem[] }) | undefined {
  const normalizedSlug = normalizeSlug(slug) || '/';
  return hierarchy[normalizedSlug];
}

/**
 * Generates all possible paths from hierarchy
 */
export function generatePaths(hierarchy: ContentHierarchy): string[] {
  return Object.keys(hierarchy).map((slug) => {
    // Normalize slug: remove leading/trailing slashes except for root
    if (slug === '/') {
      return '/';
    }
    return slug.startsWith('/') ? slug : `/${slug}`;
  });
}

