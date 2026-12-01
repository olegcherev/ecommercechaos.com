'use client';

import { useEffect } from 'react';
import { MarkGithubIcon } from '@primer/octicons-react';
import Image from 'next/image';
import Link from 'next/link';
import Script from 'next/script';

export function ContactForm() {
  useEffect(() => {
    // Load Tally embeds after component mounts
    const loadTally = () => {
      if (typeof window !== 'undefined' && (window as any).Tally) {
        (window as any).Tally.loadEmbeds();
      }
    };

    // Try to load immediately if Tally is already available
    loadTally();

    // Also set up an interval to check if Tally becomes available
    const interval = setInterval(() => {
      if (typeof window !== 'undefined' && (window as any).Tally) {
        loadTally();
        clearInterval(interval);
      }
    }, 100);

    // Cleanup interval after 5 seconds
    const timeout = setTimeout(() => {
      clearInterval(interval);
    }, 5000);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, []);

  return (
    <div className="bg-white">
      <div className="mt-3">
        <p className="text-center text-lg text-gray-500">Opened for partnership, cooperation.</p>
      </div>
      <div className="mx-auto max-w-7xl py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-lg pl-8 md:grid md:max-w-none md:grid-cols-2 md:gap-8">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl sm:tracking-tight">
              General Questions and Support
            </h2>
            <div className="mt-4">
              <p className="text-lg text-gray-500">
                <MarkGithubIcon size={16} className="h-6 w-6 text-gray-400" aria-hidden="true" />{' '}
                Visit our Help Center and Community Discussions:
              </p>
              <ul className="mt-4 list-disc px-8 text-gray-500">
                <li>
                  <Link className="hover:text-black" href="/help">
                    Help Center
                  </Link>
                </li>
                <li>
                  <a
                    className="hover:text-black"
                    href="https://github.com/orgs/dev-activity/discussions/categories/general"
                  >
                    General
                  </a>
                </li>
                <li>
                  <a
                    className="hover:text-black"
                    href="https://github.com/orgs/dev-activity/discussions/categories/ideas-feature-requests"
                  >
                    Ideas/Feature Requests
                  </a>
                </li>
                <li>
                  <a
                    className="hover:text-black"
                    href="https://github.com/orgs/dev-activity/discussions/categories/q-a"
                  >
                    Questions &amp; Answers
                  </a>
                </li>
                <li>
                  <a
                    className="hover:text-black"
                    href="https://github.com/orgs/dev-activity/discussions/categories/report-a-bug"
                  >
                    Bug Report
                  </a>
                </li>
              </ul>
            </div>
            <h2 className="mt-8 text-2xl font-bold text-gray-900 sm:text-3xl sm:tracking-tight">
              Business Inquiries
            </h2>
            <iframe
              data-tally-src="https://tally.so/embed/mJ6zLr?alignLeft=1&hideTitle=1&transparentBackground=1&dynamicHeight=1"
              width="100%"
              height="284"
              frameBorder="0"
              marginHeight={0}
              marginWidth={0}
              title="Contact form"
            ></iframe>
            <Script
              id="tally-js"
              src="https://tally.so/widgets/embed.js"
              strategy="afterInteractive"
              onLoad={() => {
                // @ts-ignore - Tally is loaded from external script
                if (typeof window !== 'undefined' && (window as any).Tally) {
                  (window as any).Tally.loadEmbeds();
                }
              }}
            />
          </div>
          <div className="mt-12 sm:mt-16 md:mt-0">
            <div className="max-h-96 w-full rounded-md object-cover shadow-xl ring-1 ring-black ring-opacity-5 transition duration-300 ease-in-out lg:max-w-none">
              <Image src="/img/ContactUs.png" className="rounded-md" alt="" width={500} height={400} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

