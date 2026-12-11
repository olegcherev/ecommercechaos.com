'use client';

import { useMemo, useState } from 'react';
import {
  SLACK_PACK_COUNTS,
  SLACK_PACK_EMOJIS,
  type EmojiFormat,
  type SlackPackEmoji,
} from '@/lib/slack-pack-emojis';

type FilterTab = 'all' | EmojiFormat;
type PreviewTheme = 'light' | 'dark';

const TABS: { id: FilterTab; label: string; count: number }[] = [
  { id: 'all', label: 'All', count: SLACK_PACK_COUNTS.total },
  { id: 'gif', label: 'Animated GIFs', count: SLACK_PACK_COUNTS.gif },
  { id: 'png', label: 'Static PNGs', count: SLACK_PACK_COUNTS.png },
];

function filterEmojis(tab: FilterTab): SlackPackEmoji[] {
  if (tab === 'all') return SLACK_PACK_EMOJIS;
  return SLACK_PACK_EMOJIS.filter((emoji) => emoji.format === tab);
}

export function SlackPackEmojiGrid() {
  const [tab, setTab] = useState<FilterTab>('all');
  const [theme, setTheme] = useState<PreviewTheme>('dark');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const emojis = useMemo(() => filterEmojis(tab), [tab]);

  async function copyShortcode(emoji: SlackPackEmoji) {
    try {
      await navigator.clipboard.writeText(emoji.shortcode);
      setCopiedId(emoji.id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === emoji.id ? null : current));
      }, 1400);
    } catch {
      // Clipboard can fail without permission; leave UI unchanged.
    }
  }

  return (
    <section aria-labelledby="emoji-grid-heading" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="emoji-grid-heading" className="mb-2 text-3xl text-cream md:text-4xl">
            Browse the pack
          </h2>
          <p className="mb-0 max-w-xl text-cream/80">
            Preview each reaction, copy the shortcode, or download a single file.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className="inline-flex border-[3px] border-kraftEdge bg-ink p-1 shadow-cardboard-sm"
            role="group"
            aria-label="Preview background"
          >
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`font-display px-3 py-2 text-xs uppercase tracking-wider transition-colors ${
                theme === 'light' ? 'bg-cream text-ink' : 'text-cream/70 hover:text-cream'
              }`}
              aria-pressed={theme === 'light'}
            >
              Light
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`font-display px-3 py-2 text-xs uppercase tracking-wider transition-colors ${
                theme === 'dark' ? 'bg-cream text-ink' : 'text-cream/70 hover:text-cream'
              }`}
              aria-pressed={theme === 'dark'}
            >
              Dark
            </button>
          </div>
        </div>
      </div>

      <div
        className="mb-8 flex flex-wrap gap-2"
        role="tablist"
        aria-label="Emoji format filter"
      >
        {TABS.map((item) => {
          const selected = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setTab(item.id)}
              className={`font-display border-[3px] px-4 py-2 text-sm uppercase tracking-wider transition-transform ${
                selected
                  ? 'border-black bg-chaos text-cream shadow-cardboard-sm'
                  : 'border-kraftEdge bg-cream text-ink hover:-translate-y-0.5'
              }`}
            >
              {item.label} ({item.count})
            </button>
          );
        })}
      </div>

      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {emojis.map((emoji, index) => {
          const isCopied = copiedId === emoji.id;
          return (
            <li
              key={emoji.id}
              className="animate-settle border-[3px] border-kraftEdge bg-cream text-ink shadow-cardboard-sm"
              style={{ animationDelay: `${Math.min(index, 12) * 40}ms` }}
            >
              <div
                className={`flex aspect-square items-center justify-center border-b-[3px] border-kraftEdge p-4 ${
                  theme === 'dark' ? 'bg-ink' : 'bg-[#f7f4ec]'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={emoji.src}
                  alt={emoji.shortcode}
                  width={128}
                  height={128}
                  className="h-24 w-24 object-contain sm:h-28 sm:w-28"
                  loading="lazy"
                />
              </div>

              <div className="space-y-3 p-3 sm:p-4">
                <div className="flex items-start justify-between gap-2">
                  <code className="break-all font-sans text-xs font-semibold text-ink sm:text-sm">
                    {emoji.shortcode}
                  </code>
                  <span
                    className={`shrink-0 border-[2px] border-kraftEdge px-1.5 py-0.5 font-display text-[10px] uppercase tracking-wider ${
                      emoji.format === 'gif'
                        ? 'bg-chaos text-cream'
                        : 'bg-kraft text-cream'
                    }`}
                  >
                    {emoji.format.toUpperCase()}
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => copyShortcode(emoji)}
                    className="cream-btn w-full !px-3 !py-2 text-xs"
                  >
                    {isCopied ? 'Copied!' : `Copy ${emoji.shortcode}`}
                  </button>
                  <a
                    href={emoji.src}
                    download={emoji.file}
                    className="chaos-btn w-full !px-3 !py-2 text-xs !no-underline hover:!text-cream"
                  >
                    Download
                  </a>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
