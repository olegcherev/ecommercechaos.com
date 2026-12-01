import { readFile } from 'fs/promises';
import { join } from 'path';
import Image from 'next/image';

export interface CharacterItem {
  PageSlug?: string | null;
  Status?: string | null;
  SortOrder?: string | number | null;
  PageTitle?: string | null;
  Role?: string | null;
  MainContent?: string | null;
  'Featured Image'?: string | null;
  Accent?: string | null;
  SignatureLine?: string | null;
}

async function getCharacters(sitePath: string): Promise<CharacterItem[]> {
  try {
    const raw = await readFile(join(sitePath, 'data', 'characters.json'), 'utf-8');
    const items: CharacterItem[] = JSON.parse(raw);
    return items
      .filter((item) => item.Status === 'Published')
      .sort((a, b) => Number(a.SortOrder || 0) - Number(b.SortOrder || 0));
  } catch {
    return [];
  }
}

interface CharactersSectionProps {
  sitePath?: string;
  compact?: boolean;
}

export async function CharactersSection({
  sitePath,
  compact = false,
}: CharactersSectionProps) {
  const characters = await getCharacters(sitePath || process.cwd());
  if (characters.length === 0) return null;

  return (
    <section
      id="characters"
      className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 ${compact ? 'py-10' : 'py-14 lg:py-20'}`}
    >
      <div className="mb-10 max-w-3xl">
        <p className="font-display text-sm uppercase tracking-[0.2em] text-kraft">The cast</p>
        <h2 className="mt-2 text-3xl text-cream sm:text-4xl">Meet the cast of eCommerce Chaos</h2>
        <p className="mt-3 mb-0 text-cream/80">
          eCommerce Chaos follows Kevin, a stressed sock-shop owner, his over-eager AI assistant Boxy, and everyone in online retail who wants a piece of them. These are the cardboard regulars.
        </p>
        <p className="mt-4 mb-0 border-l-[3px] border-chaos pl-4 text-sm text-cream/70">
          Disclaimer: the author is aware of the quality of these portraits. Boxy said this should lead to higher conversion.
        </p>
      </div>

      <ul className="mb-0 ml-0 grid list-none grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {characters.map((character, index) => {
          const name = character.PageTitle || 'Character';
          const image = character['Featured Image']?.trim() || null;
          const signature = character.SignatureLine?.trim() || null;

          return (
            <li
              key={character.PageSlug || name}
              className="mb-0 list-none animate-shred"
              style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
            >
              <article className="cardboard-edge flex h-full flex-col overflow-hidden bg-cream text-ink transition-transform duration-200 hover:-translate-y-1 hover:shadow-cardboard-hover">
                <div className="flex items-center gap-2 border-b-[3px] border-kraftEdge bg-[#E8E0D0] px-3 py-2">
                  <div className="browser-dots" aria-hidden="true">
                    <span className="bg-browser-red" />
                    <span className="bg-browser-yellow" />
                    <span className="bg-browser-green" />
                  </div>
                  <span className="font-display text-xs uppercase tracking-wider text-kraftEdge">
                    {character.Role || 'Character'}
                  </span>
                </div>

                {image && (
                  <div className="relative aspect-square border-b-[3px] border-kraftEdge bg-[#F5F0E6]">
                    <Image
                      src={image}
                      alt={name}
                      fill
                      className="object-contain p-3 sm:p-4"
                      sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                    />
                  </div>
                )}

                <div className="flex flex-1 flex-col gap-3 p-5">
                  <div>
                    <h3 className="font-display text-xl uppercase tracking-wide text-ink normal-case sm:text-2xl">
                      {name}
                    </h3>
                    {character.Role && (
                      <p className="mb-0 mt-1 text-sm font-medium text-kraftEdge">{character.Role}</p>
                    )}
                  </div>
                  {character.MainContent && (
                    <p className="mb-0 text-sm leading-relaxed text-ink/80">{character.MainContent}</p>
                  )}
                  {signature && (
                    <p className="mb-0 mt-auto border-t border-kraftEdge/30 pt-3 text-sm italic text-chaos">
                      “{signature}”
                    </p>
                  )}
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
