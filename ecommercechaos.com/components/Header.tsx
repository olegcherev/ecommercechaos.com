'use client';

import { Popover, Transition } from '@headlessui/react';
import { Bars3Icon, ChevronDownIcon, XMarkIcon } from '@heroicons/react/24/outline';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Fragment, useEffect, useRef, useState } from 'react';
import { SocialLinks } from '@/components/SocialLinks';
import { SITE } from '@/lib/site';
import type { VideoCategory } from '@/lib/video-categories';

interface HeaderProps {
  navItems?: unknown[];
  siteName?: string;
  videoCategories?: VideoCategory[];
}

const nav = [
  { name: 'Characters', href: '/#characters', external: false },
  { name: 'About', href: '/about/', external: false },
  { name: 'Shop', href: SITE.shopUrl, external: true },
  { name: 'YouTube', href: SITE.youtubeUrl, external: true },
];

export function Header({ siteName = SITE.name, videoCategories = [] }: HeaderProps) {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [episodesOpen, setEpisodesOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const episodesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setEpisodesOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMenuOpen]);

  return (
    <header className="fixed top-0 z-40 w-full border-b-[3px] border-kraftEdge bg-ink/95 backdrop-blur-sm">
      <div className="kraft-strip" aria-hidden="true" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Popover className="relative">
          <div className="flex items-center justify-between py-3 md:space-x-8">
            <Link href="/" className="flex items-center gap-3 text-cream hover:text-cream" title={siteName}>
              <span className="sr-only">{siteName}</span>
              <Image
                src="/images/ecommerce-chaos-logo.png"
                className="h-10 w-auto sm:h-12"
                width={220}
                height={72}
                alt={`${siteName} logo`}
                priority
              />
            </Link>

            <div className="-my-2 -mr-2 md:hidden">
              <Popover.Button
                onClick={() => setIsMenuOpen(true)}
                className="inline-flex items-center justify-center border-[2px] border-kraftEdge bg-cream p-2 text-ink"
              >
                <span className="sr-only">Open menu</span>
                <Bars3Icon className="h-6 w-6" aria-hidden="true" />
              </Popover.Button>
            </div>

            <Popover.Group as="nav" className="hidden items-center gap-8 md:flex">
              <div
                ref={episodesRef}
                className="relative"
                onMouseEnter={() => setEpisodesOpen(true)}
                onMouseLeave={() => setEpisodesOpen(false)}
                onFocus={() => setEpisodesOpen(true)}
                onBlur={(event) => {
                  if (!episodesRef.current?.contains(event.relatedTarget as Node)) {
                    setEpisodesOpen(false);
                  }
                }}
              >
                <Link
                  href={videoCategories[0]?.href || '/episodes/'}
                  className="inline-flex items-center gap-1 font-display text-sm uppercase leading-none tracking-wider text-cream hover:text-chaos"
                  aria-haspopup="true"
                  aria-expanded={episodesOpen}
                >
                  Episodes
                  <ChevronDownIcon className="h-4 w-4" aria-hidden="true" />
                </Link>
                <div
                  className={`absolute left-0 top-full z-50 min-w-[12rem] pt-3 transition ${
                    episodesOpen ? 'visible opacity-100' : 'invisible opacity-0'
                  }`}
                >
                  <div className="cardboard-panel overflow-hidden py-2">
                    {videoCategories.map((category) => (
                      <Link
                        key={category.slug}
                        href={category.href}
                        onClick={() => setEpisodesOpen(false)}
                        className="block px-4 py-2 font-display text-sm uppercase tracking-wider text-ink hover:bg-kraft/20 hover:text-chaos"
                      >
                        {category.navLabel}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
              {nav.map((item) =>
                item.external ? (
                  <a
                    key={item.name}
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center font-display text-sm uppercase leading-none tracking-wider text-cream hover:text-chaos"
                  >
                    {item.name}
                  </a>
                ) : (
                  <Link
                    key={item.name}
                    href={item.href}
                    className="inline-flex items-center font-display text-sm uppercase leading-none tracking-wider text-cream hover:text-chaos"
                  >
                    {item.name}
                  </Link>
                )
              )}
              <SocialLinks
                className="self-center"
                iconClassName="text-cream hover:text-chaos"
              />
            </Popover.Group>
          </div>

          <Transition
            as={Fragment}
            show={isMenuOpen}
            enter="duration-200 ease-out"
            enterFrom="opacity-0 scale-95"
            enterTo="opacity-100 scale-100"
            leave="duration-100 ease-in"
            leaveFrom="opacity-100 scale-100"
            leaveTo="opacity-0 scale-95"
          >
            <Popover.Panel
              focus
              static
              className="absolute inset-x-0 top-0 z-50 origin-top-right p-2 md:hidden"
              ref={menuRef}
            >
              <div className="cardboard-panel divide-y divide-kraftEdge/30">
                <div className="flex items-center justify-between px-4 py-3">
                  <div className="browser-dots" aria-hidden="true">
                    <span className="bg-browser-red" />
                    <span className="bg-browser-yellow" />
                    <span className="bg-browser-green" />
                  </div>
                  <Popover.Button
                    onClick={() => setIsMenuOpen(false)}
                    className="inline-flex items-center justify-center p-2 text-ink"
                  >
                    <span className="sr-only">Close menu</span>
                    <XMarkIcon className="h-6 w-6" aria-hidden="true" />
                  </Popover.Button>
                </div>
                <nav className="grid gap-3 px-4 py-5">
                  <div className="grid gap-2">
                    <p className="mb-0 font-display text-lg uppercase tracking-wider text-ink">Episodes</p>
                    <div className="ml-3 grid list-none gap-2 border-l-[3px] border-kraftEdge pl-3">
                      {videoCategories.map((category) => (
                        <Link
                          key={category.slug}
                          href={category.href}
                          onClick={() => setIsMenuOpen(false)}
                          className="font-display text-base uppercase tracking-wider text-ink hover:text-chaos"
                        >
                          {category.navLabel}
                        </Link>
                      ))}
                    </div>
                  </div>
                  {nav.map((item) =>
                    item.external ? (
                      <a
                        key={item.name}
                        href={item.href}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => setIsMenuOpen(false)}
                        className="font-display text-lg uppercase tracking-wider text-ink hover:text-chaos"
                      >
                        {item.name}
                      </a>
                    ) : (
                      <Link
                        key={item.name}
                        href={item.href}
                        onClick={() => setIsMenuOpen(false)}
                        className="font-display text-lg uppercase tracking-wider text-ink hover:text-chaos"
                      >
                        {item.name}
                      </Link>
                    )
                  )}
                  <SocialLinks className="pt-2" iconClassName="text-ink hover:text-chaos" />
                </nav>
              </div>
            </Popover.Panel>
          </Transition>
        </Popover>
      </div>
    </header>
  );
}
