import { readFile } from 'fs/promises';
import { join } from 'path';
import { SITE } from '@/lib/site';
import { normalizeParentSlug } from '@/lib/video-categories';

export interface EpisodeItem {
  PageSlug?: string | null;
  Status?: string | null;
  PageTitle?: string | null;
  MainContent?: string | null;
  PublishDate?: string | null;
  EpisodeNumber?: string | number | null;
  YouTubeURL?: string | null;
  YouTubeVideoId?: string | null;
  'Featured Image'?: string | null;
  Duration?: string | null;
  Season?: string | number | null;
  IsShort?: string | boolean | null;
  Tags?: string | null;
  Category?: string | null;
  ParentPageSlug?: string | null;
  'Meta Description'?: string | null;
  'Canonical URL'?: string | null;
}

export function isTruthyShort(value: EpisodeItem['IsShort']) {
  if (typeof value === 'boolean') return value;
  const v = String(value || '').trim().toLowerCase();
  return v === 'true' || v === '1' || v === 'yes';
}

export function thumbnailFor(episode: EpisodeItem) {
  if (episode['Featured Image']) return episode['Featured Image'];
  if (episode.YouTubeVideoId) {
    return `https://i.ytimg.com/vi/${episode.YouTubeVideoId}/hqdefault.jpg`;
  }
  return null;
}

export function watchUrl(episode: EpisodeItem) {
  if (episode.YouTubeURL) return episode.YouTubeURL;
  if (episode.YouTubeVideoId) {
    return `https://www.youtube.com/watch?v=${episode.YouTubeVideoId}`;
  }
  return SITE.youtubeUrl;
}

/** Parse DD.MM.YYYY or ISO-ish dates for “latest first” sorting. */
export function publishTimestamp(value: EpisodeItem['PublishDate']) {
  if (!value) return 0;
  const raw = String(value).trim();
  const dmy = raw.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (dmy) {
    const [, dd, mm, yyyy] = dmy;
    return Date.UTC(Number(yyyy), Number(mm) - 1, Number(dd));
  }
  const t = Date.parse(raw);
  return Number.isNaN(t) ? 0 : t;
}

export function sortEpisodes(a: EpisodeItem, b: EpisodeItem) {
  const dateDiff = publishTimestamp(b.PublishDate) - publishTimestamp(a.PublishDate);
  if (dateDiff !== 0) return dateDiff;
  return Number(b.EpisodeNumber || 0) - Number(a.EpisodeNumber || 0);
}

export function stripHtml(html: string) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export async function getVideos(
  sitePath: string,
  parentSlug?: string
): Promise<EpisodeItem[]> {
  try {
    const raw = await readFile(join(sitePath, 'data', 'episodes.json'), 'utf-8');
    const items: EpisodeItem[] = JSON.parse(raw);
    const parent = parentSlug ? normalizeParentSlug(parentSlug) : '';
    return items
      .filter((item) => item.Status === 'Published' && !isTruthyShort(item.IsShort))
      .filter((item) => (parent ? normalizeParentSlug(item.ParentPageSlug) === parent : true))
      .sort(sortEpisodes);
  } catch {
    return [];
  }
}
