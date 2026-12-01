'use client';

import { MarkGithubIcon } from '@primer/octicons-react';
import Image from 'next/image';

const GITHUB_APP_URL = 'https://github.com/apps/devactivity-app';

export function MainCTA() {
  return (
    <div className="bg-white">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-lg bg-indigo-700 shadow-xl lg:grid lg:grid-cols-2 lg:gap-4">
          <div className="px-6 pb-12 pt-10 sm:px-16 sm:pt-16 lg:py-16 lg:pr-0 xl:px-14 xl:py-20">
            <div className="lg:self-center">
              <h2 className="text-3xl font-bold text-white sm:text-4xl">
                <span className="block">Track, Analyze and Optimize Your Software DeveEx!</span>
              </h2>
              <p className="mt-4 text-lg leading-6 text-indigo-200">
                Effortlessly implement gamification, pre-generated performance reviews and
                retrospective, work quality analytics, alerts on top of your code repository
                activity
              </p>
              <a
                href={GITHUB_APP_URL}
                id="github-app-link-maincta"
                className="mt-8 inline-flex items-center rounded-md border border-transparent bg-white px-5 py-3 text-base font-medium text-indigo-600 shadow hover:bg-indigo-50"
              >
                <MarkGithubIcon size={24} />
                &nbsp;Install GitHub App to Start
              </a>
            </div>
          </div>
          <a title="Click to Install Free GitHub App" href={GITHUB_APP_URL} className="-mt-6">
            <Image
              className="translate-x-6 translate-y-6 transform rounded-md object-cover object-left-top sm:translate-x-16 lg:translate-y-20"
              src="/img/screenshots/Dashboard-devActivity.png"
              alt="devActivity Screenshot"
              width={1200}
              height={720}
              loading="lazy"
            />
          </a>
        </div>
      </div>
    </div>
  );
}

