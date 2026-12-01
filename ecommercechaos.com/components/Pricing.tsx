import { CheckIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';

interface Tier {
  name: string;
  href: string;
  priceMonthly: string;
  specialPriceMonthly?: string;
  description: string;
  actiontext: string;
  features: string[];
}

const tiers: Tier[] = [
  {
    name: 'Open Source',
    href: 'https://github.com/apps/devactivity-app',
    priceMonthly: '$0',
    description: 'Public Repos only',
    actiontext: 'Sign Up for Open Source',
    features: [
      'Unlimited Active Contributors',
      // 'Unlimited Data Retention',
      'XP, Levels, Achievements, Leaderboard',
      'Contributors, Discussions Analytics',
      'Contributions, Work Quality Analytics',
      'Dynamic Repository README Widgets',
      'Configurable Public Dashboard',
      'Personal Dashboard for External Contributors'
    ]
  },
  {
    name: 'Free',
    href: 'https://github.com/apps/devactivity-app',
    priceMonthly: '$0',
    description: 'Private/Public Repos',
    actiontext: 'Sign Up for Free',
    features: [
      'Up to 7 Active Contributors',
      // '365-days Data Retention',
      'External Managers',
      'Contributions and Work Quality Analytics',
      'Operational Bottleneck Alerts',
      'Automated Performance Review',
      'Retrospective Insights',
      'Peer Recognition Awards',
      'XP, Levels, Achievements, Leaderboard'
    ]
  },
  {
    name: 'Premium',
    href: 'https://github.com/marketplace/devactivity-app/order/MLP_kgDNIjk',
    priceMonthly: '$10',
    specialPriceMonthly: '$20',
    description: 'Private/Public Repos',
    actiontext: 'Sign Up for Premium',
    features: [
      'Unlimited Active Contributors',
      'External Managers',
      'Contributions, Work Quality Analytics + AI Insights',
      'Operational Bottleneck Alerts',
      'AI-Powered Performance Review',
      'AI-Powered Retrospective Insights',
      'Peer Recognition Awards',
      'XP, Levels, Achievements, Leaderboard'
    ]
  }
];

export function Pricing() {
  return (
    <div>
      <div className="pt-4 sm:pt-6 lg:pt-4">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl space-y-2 lg:max-w-none">

            <p className="inline-flex rounded-full bg-green-100 px-4 py-1 text-xl text-green-700">
              Payments processed by&nbsp;<strong>GitHub</strong>
            </p>
          </div>
        </div>
      </div>

      <div className="mt-2 pb-6">
        <div className="relative">
          <div className="absolute inset-0 h-3/4" />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-md space-y-4 lg:grid lg:max-w-6xl lg:grid-cols-3 lg:gap-5 lg:space-y-0">
              {tiers.map((tier) => (
                <div key={tier.name} className="flex flex-col overflow-hidden rounded-lg shadow-lg">
                  <div className="bg-white px-4 py-4 sm:p-10 sm:pb-6">
                    <div>
                      <h3
                        className="inline-flex rounded-full bg-indigo-100 px-4 py-1 text-2xl font-semibold text-indigo-600"
                        id="tier-standard"
                      >
                        {tier.name}
                      </h3>
                    </div>
                    <div className="mt-4 flex items-baseline text-6xl font-bold tracking-tight">
                      {tier.priceMonthly}
                      {tier.specialPriceMonthly && (
                        <span
                          title="Price might be increased soon"
                          className="px-4 text-4xl text-gray-500 line-through"
                        >
                          {tier.specialPriceMonthly}
                        </span>
                      )}
                      <span className="text-base font-medium tracking-normal text-gray-400">
                        /contributor
                      </span>
                    </div>
                    <p className="my-2 text-lg text-gray-500">{tier.description}</p>
                  </div>
                  <div className="flex flex-1 flex-col justify-between space-y-6 bg-gray-50 px-2 pb-8 pt-6 sm:p-10 sm:pt-6">
                    <div className="rounded-md shadow">
                      <a
                        href={tier.href}
                        className="block items-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-center text-base font-medium text-white shadow-sm hover:bg-indigo-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                        aria-describedby="tier-standard"
                      >
                        {tier.actiontext}
                      </a>
                    </div>
                    <ul role="list" className="space-y-2 m-0">
                      {tier.features.map((feature) => (
                        <li key={feature} className="flex items-start first:font-bold">
                          <div className="flex-shrink-0">
                            <CheckIcon className="h-6 w-6 text-green-500" aria-hidden="true" />
                          </div>
                          <p className="ml-3 text-base text-gray-700">{feature}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-6 bg-gray-100 px-6 py-2 sm:p-4 rounded-lg">
          <div className="mx-4 text-center text-xl text-gray-900 sm:text-xl py-0 mb-0">
            <strong>For Startups / Incubators / Accelerators / VCs: </strong>
            <br />
            We&apos;re eager to support your entrepreneurial spirit.{' '}
            <Link
              href="/contact"
              className="text-indigo-600 underline hover:text-indigo-700 hover:no-underline"
            >
              Contact us
            </Link>{' '}
            for a special offer
          </div>
        </div>
        <div className="mt-6 bg-gray-100 px-6 py-2 sm:p-4 rounded-lg">
          <div className="mx-4 text-center text-xl text-gray-900 sm:text-xl py-0 mb-0">
            <strong>For Enterprise: </strong> All Premium features running inside your VPC. AWS,
            GPC, Azure supported.{' '}
            <Link
              href="/contact"
              className="text-indigo-600 underline hover:text-indigo-700 hover:no-underline"
            >
              Contact us
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

