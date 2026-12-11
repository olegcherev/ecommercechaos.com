import { access } from 'fs/promises';
import { join } from 'path';
import type { Metadata } from 'next';
import Image from 'next/image';
import { SlackPackEmojiGrid } from '@/components/SlackPackEmojiGrid';
import { getPage } from '@/lib/content';
import { getSiteConfig } from '@/lib/config-utils';
import { parseSlackPackContent } from '@/lib/slack-pack-content';
import { SLACK_PACK_ZIP_PATH } from '@/lib/slack-pack-emojis';
import { SITE } from '@/lib/site';

const PAGE_SLUG = '/slack-pack';

async function getPackPreviewPath(baseUrl: string): Promise<string> {
  const localPreview = join(process.cwd(), 'public', 'slack-pack', 'pack_preview.png');
  try {
    await access(localPreview);
    return `${baseUrl}/slack-pack/pack_preview.png`;
  } catch {
    return `${baseUrl}${SITE.ogImagePath}`;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const sitePath = process.cwd();
  const config = await getSiteConfig(sitePath);
  const page = await getPage(sitePath, PAGE_SLUG);
  const baseUrl = config.siteDomain
    ? `https://${config.siteDomain}`
    : `https://${SITE.domain}`;

  const title =
    page?.Status === 'Published' && page.MetaTitle
      ? page.MetaTitle
      : 'Free Slack & Discord Emoji Pack — eCommerce Chaos';

  const description =
    page?.Status === 'Published' && page['Meta Description']
      ? page['Meta Description']
      : '17 free cut-paper character reactions for Slack and Discord.';

  const canonicalUrl =
    page?.Status === 'Published' && page['Canonical URL']
      ? page['Canonical URL']
      : `${baseUrl}/slack-pack/`;

  const robots =
    page?.Status === 'Published' && page['Robots Meta Tag']
      ? page['Robots Meta Tag']
      : 'index, follow';

  const ogImage = await getPackPreviewPath(baseUrl);

  return {
    title,
    description,
    robots,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: `${baseUrl}/slack-pack/`,
      siteName: config.siteName || SITE.name,
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function SlackPackPage() {
  const sitePath = process.cwd();
  const page = await getPage(sitePath, PAGE_SLUG);
  const copy = parseSlackPackContent(page?.MainContent);
  const title =
    page?.Status === 'Published' && page.PageTitle
      ? page.PageTitle
      : 'eCommerce Chaos Slack & Discord Emoji Pack';

  return (
    <div>
      <section className="relative overflow-hidden border-b-[3px] border-kraftEdge pt-24 sm:pt-28">
        <div
          className="pointer-events-none absolute -left-6 top-28 h-14 w-10 rotate-12 opacity-60 sm:h-16 sm:w-12"
          aria-hidden="true"
        >
          <div className="h-full w-full border-[3px] border-kraftEdge bg-kraft shadow-cardboard-sm" />
        </div>
        <div
          className="pointer-events-none absolute -right-4 bottom-10 h-16 w-12 -rotate-6 animate-cursor-nudge opacity-70 sm:h-20 sm:w-14"
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24" className="h-full w-full fill-cream drop-shadow-[3px_3px_0_#000]">
            <path d="M4 2l12 10.5-5.2 1.3 2.5 7.2-2.6.9-2.6-7.4L4 18.5V2z" />
          </svg>
        </div>

        <div className="mx-auto flex max-w-7xl flex-col items-center px-4 pb-14 pt-6 text-center sm:px-6 lg:px-8 lg:pb-16">
          <div className="animate-settle">
            <Image
              src="/images/ecommerce-chaos-logo.png"
              alt="eCommerce Chaos"
              width={720}
              height={240}
              className="mx-auto h-auto w-full max-w-md drop-shadow-[8px_8px_0_rgba(0,0,0,0.85)] sm:max-w-lg"
              priority
            />
          </div>

          <h1 className="mt-8 max-w-4xl animate-shred text-3xl leading-none text-cream sm:text-5xl md:text-6xl">
            {title}
          </h1>

          <p className="mt-6 max-w-2xl animate-shred text-lg text-cream/90 sm:text-xl" style={{ animationDelay: '80ms' }}>
            {copy.subtitle}
          </p>

          <div className="mt-8 animate-settle" style={{ animationDelay: '140ms' }}>
            <a
              href={SLACK_PACK_ZIP_PATH}
              download="ecommerce-chaos-slack-pack.zip"
              className="chaos-btn !no-underline hover:!text-cream"
            >
              Download Full Pack (.zip)
            </a>
          </div>
        </div>
      </section>

      <SlackPackEmojiGrid />

      <section
        aria-label="How to install"
        className="border-t-[3px] border-kraftEdge px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-3xl">
          <div className="cardboard-panel animate-settle overflow-hidden">
            <div className="flex items-center gap-2 border-b-[3px] border-kraftEdge bg-cream px-4 py-2">
              <div className="browser-dots" aria-hidden="true">
                <span className="bg-browser-red" />
                <span className="bg-browser-yellow" />
                <span className="bg-browser-green" />
              </div>
              <span className="font-display text-xs uppercase tracking-wider text-kraftEdge">
                Install guide
              </span>
            </div>
            <div
              className="prose-chaos space-y-2 bg-ink p-6 text-cream sm:p-10 [&_h2]:mt-0"
              dangerouslySetInnerHTML={{ __html: copy.installHtml }}
            />
          </div>

          <p className="mt-8 text-center font-display text-sm uppercase tracking-wider text-cream/70">
            {copy.license}
          </p>
        </div>
      </section>
    </div>
  );
}
