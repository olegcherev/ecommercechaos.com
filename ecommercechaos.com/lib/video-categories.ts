import { readFile } from 'fs/promises';
import { join } from 'path';

export interface VideoCategory {
  slug: string;
  href: string;
  navLabel: string;
  kicker: string;
  title: string;
  description: string;
  emptyMessage: string;
  cardLabel: string;
  playlistUrl?: string;
  metaTitle: string;
  metaDescription: string;
  sortOrder: number;
}

interface VideoCategoryRow {
  PageSlug?: string | null;
  Status?: string | null;
  PageTitle?: string | null;
  MainContent?: string | null;
  Headline?: string | null;
  EmptyMessage?: string | null;
  CardLabel?: string | null;
  PlaylistURL?: string | null;
  SortOrder?: string | number | null;
  MetaTitle?: string | null;
  'Meta Description'?: string | null;
}

function slugOf(value: string | null | undefined) {
  return String(value || '')
    .trim()
    .replace(/^\/+|\/+$/g, '')
    .toLowerCase();
}

function stripHtml(html: string) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function toCategory(row: VideoCategoryRow): VideoCategory | null {
  const slug = slugOf(row.PageSlug);
  if (!slug) return null;
  const navLabel = row.PageTitle || slug;
  const description =
    (row.MainContent ? stripHtml(row.MainContent) : '') ||
    row['Meta Description'] ||
    '';
  return {
    slug,
    href: `/${slug}/`,
    navLabel,
    kicker: navLabel,
    title: row.Headline || navLabel,
    description,
    emptyMessage:
      row.EmptyMessage || 'New videos are on the way. Follow the channel for the first drop.',
    cardLabel: row.CardLabel || 'Video',
    playlistUrl: row.PlaylistURL || undefined,
    metaTitle: row.MetaTitle || navLabel,
    metaDescription: row['Meta Description'] || description,
    sortOrder: Number(row.SortOrder || 0) || 0,
  };
}

export async function getVideoCategories(sitePath: string): Promise<VideoCategory[]> {
  try {
    const raw = await readFile(join(sitePath, 'data', 'videocategories.json'), 'utf-8');
    const rows: VideoCategoryRow[] = JSON.parse(raw);
    return rows
      .filter((row) => row.Status === 'Published')
      .map(toCategory)
      .filter((category): category is VideoCategory => Boolean(category))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.navLabel.localeCompare(b.navLabel));
  } catch {
    return [];
  }
}

export async function getVideoCategory(
  sitePath: string,
  slug: string
): Promise<VideoCategory | undefined> {
  const normalized = slugOf(slug);
  const categories = await getVideoCategories(sitePath);
  return categories.find((category) => category.slug === normalized);
}

export function normalizeParentSlug(value: string | null | undefined) {
  return slugOf(value);
}
