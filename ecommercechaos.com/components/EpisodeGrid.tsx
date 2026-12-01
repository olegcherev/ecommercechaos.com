import { readFile } from 'fs/promises';
import { join } from 'path';
import Image from 'next/image';
import { SITE } from '@/lib/site';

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
  'Meta Description'?: string | null;
}

function isTruthyShort(value: EpisodeItem['IsShort']) {
  if (typeof value === 'boolean') return value;
  const v = String(value || '').trim().toLowerCase();
  return v === 'true' || v === '1' || v === 'yes';
}

function thumbnailFor(episode: EpisodeItem) {
  if (episode['Featured Image']) return episode['Featured Image'];
  if (episode.YouTubeVideoId) {
    return `https://i.ytimg.com/vi/${episode.YouTubeVideoId}/hqdefault.jpg`;
  }
  return null;
}

function watchUrl(episode: EpisodeItem) {
  if (episode.YouTubeURL) return episode.YouTubeURL;
  if (episode.YouTubeVideoId) {
    return `https://www.youtube.com/watch?v=${episode.YouTubeVideoId}`;
  }
  return SITE.youtubeUrl;
}

/** Parse DD.MM.YYYY or ISO-ish dates for “latest first” sorting. */
function publishTimestamp(value: EpisodeItem['PublishDate']) {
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

function sortEpisodes(a: EpisodeItem, b: EpisodeItem) {
  const dateDiff = publishTimestamp(b.PublishDate) - publishTimestamp(a.PublishDate);
  if (dateDiff !== 0) return dateDiff;
  return Number(b.EpisodeNumber || 0) - Number(a.EpisodeNumber || 0);
}

async function getEpisodes(sitePath: string): Promise<EpisodeItem[]> {
  try {
    const raw = await readFile(join(sitePath, 'data', 'episodes.json'), 'utf-8');
    const items: EpisodeItem[] = JSON.parse(raw);
    return items
      .filter((item) => item.Status === 'Published' && !isTruthyShort(item.IsShort))
      .sort(sortEpisodes);
  } catch {
    return [];
  }
}

function stripHtml(html: string) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

interface EpisodeGridProps {
  sitePath?: string;
}

export async function EpisodeGrid({ sitePath }: EpisodeGridProps) {
  const episodes = await getEpisodes(sitePath || process.cwd());

  return (
    <section id="episodes" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-display text-sm uppercase tracking-[0.2em] text-kraft">Episodes</p>
          <h2 className="mt-2 text-3xl text-cream sm:text-4xl">New chaos every week</h2>
        </div>
        <a
          href={SITE.youtubeUrl}
          target="_blank"
          rel="noreferrer"
          className="font-display text-sm uppercase tracking-wider text-chaos hover:text-cream"
        >
          All on YouTube →
        </a>
      </div>

      {episodes.length === 0 ? (
        <div className="cardboard-panel p-8 text-center">
          <p className="mb-0 text-ink/80">Episodes are on the way. Follow the channel for the first drop.</p>
        </div>
      ) : (
        <ul className="mb-0 ml-0 grid list-none grid-cols-1 gap-8 md:grid-cols-2">
          {episodes.map((episode, index) => {
            const thumb = thumbnailFor(episode);
            const href = watchUrl(episode);
            const synopsis =
              episode['Meta Description'] ||
              (episode.MainContent ? stripHtml(episode.MainContent) : '');

            return (
              <li
                key={episode.PageSlug || href}
                className="mb-0 list-none animate-shred"
                style={{ animationDelay: `${Math.min(index, 4) * 80}ms` }}
              >
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="group block overflow-hidden cardboard-edge bg-cream text-ink transition-transform duration-200 hover:-translate-y-1 hover:shadow-cardboard-hover"
                >
                  <div className="flex items-center gap-2 border-b-[3px] border-kraftEdge bg-cream px-3 py-2">
                    <div className="browser-dots" aria-hidden="true">
                      <span className="bg-browser-red" />
                      <span className="bg-browser-yellow" />
                      <span className="bg-browser-green" />
                    </div>
                    <span className="font-display text-xs uppercase tracking-wider text-kraftEdge">
                      Episode
                    </span>
                  </div>
                  {thumb && (
                    <div className="relative aspect-video overflow-hidden bg-black">
                      <Image
                        src={thumb}
                        alt={episode.PageTitle || 'Episode thumbnail'}
                        fill
                        className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        sizes="(max-width: 768px) 100vw, 50vw"
                      />
                    </div>
                  )}
                  <div className="space-y-2 p-5">
                    <h3 className="font-display text-xl uppercase leading-tight text-ink normal-case tracking-normal sm:text-2xl">
                      {episode.PageTitle || 'Untitled episode'}
                    </h3>
                    {synopsis && (
                      <p className="mb-0 line-clamp-3 text-sm text-ink/75">{synopsis}</p>
                    )}
                    <span className="inline-block font-display text-sm uppercase tracking-wider text-chaos">
                      Watch on YouTube →
                    </span>
                  </div>
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
