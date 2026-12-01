import { getRootPage } from '@/lib/content';
import { ChaosHero } from '@/components/ChaosHero';
import { EpisodeGrid } from '@/components/EpisodeGrid';
import { CharactersSection } from '@/components/CharactersSection';
import type { Metadata } from 'next';
import { getSiteConfig } from '@/lib/config-utils';
import { SITE } from '@/lib/site';

export async function generateMetadata(): Promise<Metadata> {
  const sitePath = process.cwd();
  const config = await getSiteConfig(sitePath);
  const page = await getRootPage(sitePath);

  const title =
    page && page.Status === 'Published' && page.MetaTitle
      ? page.MetaTitle
      : config.siteName || SITE.name;

  const description =
    page && page.Status === 'Published' && page['Meta Description']
      ? page['Meta Description']
      : 'Cut-paper animated comedy about running an online store.';

  const canonicalUrl =
    page && page.Status === 'Published' && page['Canonical URL']
      ? page['Canonical URL']
      : `https://${SITE.domain}/`;

  const robots =
    page && page.Status === 'Published' && page['Robots Meta Tag']
      ? page['Robots Meta Tag']
      : undefined;

  const baseUrl = config.siteDomain ? `https://${config.siteDomain}` : `https://${SITE.domain}`;
  const featuredImage = `${baseUrl}/images/ecommerce-chaos-logo.png`;

  return {
    title,
    description,
    robots,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: baseUrl,
      siteName: config.siteName || SITE.name,
      images: [{ url: featuredImage, width: 1200, height: 630, alt: title }],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [featuredImage],
    },
  };
}

export default async function HomePage() {
  const sitePath = process.cwd();

  return (
    <div>
      <ChaosHero />
      <EpisodeGrid sitePath={sitePath} />
      <CharactersSection sitePath={sitePath} />
    </div>
  );
}
