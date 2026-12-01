'use client';

import { Typewriter } from './Typewriter';

const typewriterStrings = [
  'devactivity',
  'workalizer',
  'cart2cart',
  'eshopman'
];

export function Hero2() {
  return (
    <div className="relative overflow-hidden bg-gray-50">
      <div className="bg-white pb-8 sm:pb-12 lg:pb-12">
        <div className="overflow-hidden pt-2 sm:pt-2 lg:relative lg:py-2">
          <div className="mx-auto max-w-md px-4 sm:max-w-2xl sm:px-6 lg:grid lg:max-w-7xl lg:grid-cols-2 lg:gap-16 lg:px-8">
            <div>
              <div className="mt-24">
                <div className="mt-6 sm:max-w-xl">
                  <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-5xl">
                    Projectli
                  </h1>
                  <p className="mt-4 text-lg text-gray-600 sm:text-xl">
                    Tools to succeed your business needs
                  </p>
                  <p className="mt-6 text-base text-gray-500">
                    Discover our suite of powerful tools designed to help your business thrive. 
                    From developer analytics to e-commerce solutions, we provide the tools you need 
                    to succeed in today's competitive market.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="sm:mx-auto sm:max-w-3xl sm:px-6">
            <div className="py-12 sm:relative sm:mt-12 sm:py-16 lg:absolute lg:inset-y-0 lg:right-0 lg:w-1/2">
              <div className="hidden sm:block">
                <div className="absolute inset-y-0 left-1/2 w-screen rounded-l-3xl bg-gray-50 lg:left-80 lg:right-0 lg:w-full" />
                <svg
                  className="absolute right-1/2 top-8 -mr-3 lg:left-0 lg:m-0"
                  width={404}
                  height={392}
                  fill="none"
                  viewBox="0 0 404 392"
                >
                  <defs>
                    <pattern
                      id="837c3e70-6c3a-44e6-8854-cc48c737b659"
                      x={0}
                      y={0}
                      width={20}
                      height={20}
                      patternUnits="userSpaceOnUse"
                    >
                      <rect
                        x={0}
                        y={0}
                        width={4}
                        height={4}
                        className="text-gray-200"
                        fill="currentColor"
                      />
                    </pattern>
                  </defs>
                  <rect
                    width={404}
                    height={392}
                    fill="url(#837c3e70-6c3a-44e6-8854-cc48c737b659)"
                  />
                </svg>
              </div>
              <div className="relative px-4 sm:mx-auto sm:max-w-3xl sm:px-0 lg:h-full lg:max-w-none lg:pl-12">
                <div className="mx-auto flex h-full items-center justify-center lg:max-w-none">
                  <div className="text-center w-full">
                    <div className="text-4xl font-bold text-indigo-600 sm:text-5xl lg:text-6xl">
                      <Typewriter 
                        strings={typewriterStrings}
                        typingSpeed={80}
                        deletingSpeed={50}
                        pauseTime={2000}
                        className="inline-block"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

