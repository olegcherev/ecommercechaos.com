import { EnvelopeIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { MarkGithubIcon } from '@primer/octicons-react';

export default function NotFound() {
  return (
    <div className="bg-white pt-24">
      <h1 className="block text-center text-lg font-semibold text-indigo-600">Page Not Found</h1>
      <div className="mt-3">
        <p className="text-center text-lg text-gray-500">
          Oops, seems you found something isn&apos;t working as expected
        </p>
      </div>
      <div className="mx-auto max-w-7xl py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-lg pl-8 md:grid md:max-w-none md:grid-cols-2 md:gap-8">
          <div className="m-32">
            <div className="flex items-center text-center">
              <ExclamationTriangleIcon className="w-12 text-indigo-600" />
              <span className="text-bold text-4xl text-indigo-600">Error 404</span>
            </div>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl sm:tracking-tight">
              Use the links below for help
            </h2>
            <div className="mt-4">
              <p className="text-lg text-gray-500">
                <MarkGithubIcon size={16} className="h-6 w-6 text-gray-400" aria-hidden="true" />{' '}
                Visit our Community Discussions for help:
              </p>
              <ul className="mt-4 list-disc px-8 text-gray-500">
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
                    Qustions &amp; Answers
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
            <div className="mt-4 flex">
              <div className="flex-shrink-0">
                <EnvelopeIcon className="h-6 w-6 text-gray-400" aria-hidden="true" />
              </div>
              <div className="ml-2 text-base text-gray-500">
                <a
                  className="hover:text-black"
                  title="Replace @@ with ."
                  href="mailto:business@devactivity@@com"
                >
                  Send email
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

