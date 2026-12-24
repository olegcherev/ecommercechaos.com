import { EpisodeGrid } from '@/components/EpisodeGrid';

export function VideoCategoryPage({ categorySlug }: { categorySlug: string }) {
  return (
    <EpisodeGrid
      sitePath={process.cwd()}
      category={categorySlug}
      headingId={categorySlug}
      listingPage
    />
  );
}
