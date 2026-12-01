'use client';

import { StarIcon, ShieldCheckIcon } from '@heroicons/react/24/solid';
import Link from 'next/link';

interface HeroCTAProps {
  showStars?: boolean;
}

export function HeroCTA({ showStars }: HeroCTAProps) {
  return (
    <>
      <div className="mt-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="group relative inline-block">
            <a
              href="https://github.com/apps/devactivity-app"
              id="signup-mainhero"
              className="inline-flex items-center rounded-md border border-transparent bg-indigo-600 px-8 py-4 text-lg font-medium text-white shadow-sm hover:bg-indigo-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Start with Free GitHub App
            </a>
            <span className="absolute top-full mt-2 w-max -translate-x-1/2 scale-0 transform rounded bg-gray-900 px-2 py-1 text-xs text-white opacity-0 transition-all duration-200 group-hover:scale-100 group-hover:opacity-100">
              Install GitHub App to Start
            </span>
          </div>
          <div
            className="inline-flex items-center gap-1.5 text-xs text-gray-500"
            title="No code access required, only Git meta data"
          >
            <ShieldCheckIcon
              title="No code access required, only Git meta data"
              className="h-5 w-5 text-gray-400"
              aria-hidden="true"
            />
            Your&nbsp;
            <Link
              href="/source-code-access-policy"
              target="_blank"
              className="underline hover:no-underline"
            >
              source code
            </Link>
            &nbsp;is safe
          </div>
        </div>
      </div>
      {showStars && (
        <div className="mt-6">
          <div className="inline-flex items-center divide-x divide-gray-300">
            <div className="flex flex-shrink-0 pr-5">
              <StarIcon className="h-5 w-5 text-yellow-400" aria-hidden="true" />
              <StarIcon className="h-5 w-5 text-yellow-400" aria-hidden="true" />
              <StarIcon className="h-5 w-5 text-yellow-400" aria-hidden="true" />
              <StarIcon className="h-5 w-5 text-yellow-400" aria-hidden="true" />
              <StarIcon className="h-5 w-5 text-yellow-400" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1 py-1 pl-5 text-sm text-gray-500 sm:py-3">
              <span className="font-medium text-gray-900">Rated 5 stars</span> by our beta users
            </div>
          </div>
        </div>
      )}
    </>
  );
}

