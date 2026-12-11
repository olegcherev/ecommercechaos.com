import Link from 'next/link';
import { SocialLinks } from '@/components/SocialLinks';
import { SITE } from '@/lib/site';

interface FooterProps {
  siteName?: string;
  siteDomain?: string;
}

export function Footer({ siteName = SITE.name }: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t-[3px] border-kraftEdge bg-black" aria-labelledby="footer-heading">
      <h2 id="footer-heading" className="sr-only">
        Footer
      </h2>
      <div className="kraft-strip" aria-hidden="true" />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-8 text-center">
          <p className="font-display text-2xl uppercase tracking-wide text-cream sm:text-3xl">
            {siteName}
          </p>
          <nav className="flex flex-wrap justify-center gap-x-8 gap-y-3">
            <Link href="/#episodes" className="font-display text-sm uppercase tracking-wider text-cream/80 hover:text-chaos">
              Episodes
            </Link>
            <Link href="/#characters" className="font-display text-sm uppercase tracking-wider text-cream/80 hover:text-chaos">
              Characters
            </Link>
            <Link href="/about/" className="font-display text-sm uppercase tracking-wider text-cream/80 hover:text-chaos">
              About
            </Link>
            <Link href="/slack-pack/" className="font-display text-sm uppercase tracking-wider text-cream/80 hover:text-chaos">
              Emoji Pack
            </Link>
            <a
              href={SITE.shopUrl}
              target="_blank"
              rel="noreferrer"
              className="font-display text-sm uppercase tracking-wider text-cream/80 hover:text-chaos"
            >
              Shop
            </a>
            <a
              href={SITE.youtubeUrl}
              target="_blank"
              rel="noreferrer"
              className="font-display text-sm uppercase tracking-wider text-cream/80 hover:text-chaos"
            >
              YouTube
            </a>
            <Link
              href="/privacy-policy/"
              className="font-display text-sm uppercase tracking-wider text-cream/80 hover:text-chaos"
            >
              Privacy
            </Link>
            <Link
              href="/terms-of-service/"
              className="font-display text-sm uppercase tracking-wider text-cream/80 hover:text-chaos"
            >
              Terms
            </Link>
            <a
              href={`mailto:${SITE.email}`}
              className="font-display text-sm uppercase tracking-wider text-cream/80 hover:text-chaos"
            >
              {SITE.email}
            </a>
          </nav>
          <SocialLinks />
          <div className="space-y-1 text-sm text-cream/55">
            <p>
              &copy; {currentYear} {SITE.company}. All rights reserved.
            </p>
            <p>{SITE.address}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
