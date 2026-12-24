import Image from 'next/image';
import { SITE } from '@/lib/site';
import {
  getVideos,
  stripHtml,
  thumbnailFor,
  watchUrl,
  type EpisodeItem,
} from '@/lib/videos';
import { getVideoCategory } from '@/lib/video-categories';

export type { EpisodeItem };

interface EpisodeGridProps {
  sitePath?: string;
  category?: string;
  headingId?: string;
  showIntro?: boolean;
  listingPage?: boolean;
}

export async function EpisodeGrid({
  sitePath,
  category = 'episodes',
  headingId = 'episodes',
  showIntro = true,
  listingPage = false,
}: EpisodeGridProps) {
  const resolvedPath = sitePath || process.cwd();
  const meta = await getVideoCategory(resolvedPath, category);
  const episodes = await getVideos(resolvedPath, category);
  const playlistHref = meta?.playlistUrl || SITE.youtubeUrl;
  const kicker = meta?.kicker || 'Episodes';
  const title = meta?.title || 'New chaos every week';
  const emptyMessage = meta?.emptyMessage || 'Episodes are on the way. Follow the channel for the first drop.';
  const cardLabel = meta?.cardLabel || 'Episode';

  return (
    <section
      id={headingId}
      className={`mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20 ${listingPage ? 'pt-24 sm:pt-28' : ''}`}
    >
      {showIntro && (
        <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-display text-sm uppercase tracking-[0.2em] text-kraft">{kicker}</p>
            {listingPage ? (
              <h1 className="mt-2 text-3xl text-cream sm:text-4xl">{title}</h1>
            ) : (
              <h2 className="mt-2 text-3xl text-cream sm:text-4xl">{title}</h2>
            )}
            {listingPage && meta?.description && (
              <p className="mt-4 mb-0 max-w-2xl text-cream/80">{meta.description}</p>
            )}
          </div>
          <a
            href={playlistHref}
            target="_blank"
            rel="noreferrer"
            className="font-display text-sm uppercase tracking-wider text-chaos hover:text-cream"
          >
            All on YouTube →
          </a>
        </div>
      )}

      {episodes.length === 0 ? (
        <div className="cardboard-panel p-8 text-center">
          <p className="mb-0 text-ink/80">{emptyMessage}</p>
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
                      {cardLabel}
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
