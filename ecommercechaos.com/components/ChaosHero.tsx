import Image from 'next/image';
import { SITE } from '@/lib/site';

export function ChaosHero() {
  return (
    <section className="relative overflow-hidden border-b-[3px] border-kraftEdge pt-24 sm:pt-28">
      <div
        className="pointer-events-none absolute -right-8 bottom-8 h-16 w-12 animate-cursor-nudge opacity-70 sm:h-20 sm:w-14"
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-full w-full fill-cream drop-shadow-[3px_3px_0_#000]">
          <path d="M4 2l12 10.5-5.2 1.3 2.5 7.2-2.6.9-2.6-7.4L4 18.5V2z" />
        </svg>
      </div>

      <div className="mx-auto flex max-w-7xl flex-col items-center px-4 pb-14 pt-6 text-center sm:px-6 lg:px-8 lg:pb-20">
        <div className="animate-settle">
          <Image
            src="/images/ecommerce-chaos-logo.png"
            alt="eCommerce Chaos"
            width={720}
            height={240}
            className="mx-auto h-auto w-full max-w-xl drop-shadow-[8px_8px_0_rgba(0,0,0,0.85)] sm:max-w-2xl"
            priority
          />
        </div>

        <h1 className="sr-only">eCommerce Chaos</h1>

        <p className="mt-8 max-w-2xl animate-shred text-lg text-cream/90 sm:text-xl">
          Cut-paper comedy about running an online store — bots, algorithms, and AI assistants that take everything literally.
        </p>

        <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row">
          <a href={SITE.youtubeUrl} target="_blank" rel="noreferrer" className="chaos-btn">
            Watch on YouTube
          </a>
          <a href={SITE.shopUrl} target="_blank" rel="noreferrer" className="cream-btn">
            Shop
          </a>
        </div>
      </div>
    </section>
  );
}
