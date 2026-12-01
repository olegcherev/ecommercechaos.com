'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';

const images = [
  '/img/screenshots/Leaderboard-Achievements-devActivity-slide.png',
  '/img/screenshots/Retro-Insights-devActivity-slide.png',
  '/img/screenshots/Performance-Review-devActivity-slide.png',
  '/img/screenshots/Contributions-Analytics-devActivity-slide.png',
  '/img/screenshots/Configure-Alerts-devActivity-slide.png'
];

export function ImageCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const intervalId = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % images.length);
    }, 5000);

    return () => clearInterval(intervalId);
  }, []);

  const prevSlide = () => {
    setCurrentIndex((prevIndex) => (prevIndex - 1 + images.length) % images.length);
  };

  const nextSlide = () => {
    setCurrentIndex((prevIndex) => (prevIndex + 1) % images.length);
  };

  return (
    <div className="relative w-full">
      <div className="overflow-hidden rounded-lg">
        <div
          className="flex transition-transform duration-500 ease-in-out"
          style={{ transform: `translateX(-${currentIndex * 100}%)` }}
        >
          {images.map((image, index) => (
            <div key={index} className="w-full flex-shrink-0 flex items-start">
              <Link
                href="https://demo.devactivity.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full block cursor-pointer"
                title="Click to view Live Demo"
              >
                <Image
                  src={image}
                  alt="devActivity Screenshot. Check demo.devactivity.com for Live Demo"
                  width={1200}
                  height={675}
                  className="w-full h-auto rounded-lg object-cover object-top shadow-xl transition duration-300 ease-in-out hover:opacity-90"
                  style={{ maxHeight: '600px', objectFit: 'cover', objectPosition: 'top', width: '100%' }}
                  loading={index === 0 ? 'eager' : 'lazy'}
                  priority={index === 0}
                />
              </Link>
            </div>
          ))}
        </div>
      </div>
      <button
        className="absolute left-4 top-1/2 -translate-y-1/2 transform rounded-full bg-gray-800 bg-opacity-50 px-4 py-2 text-white opacity-70 hover:opacity-100 transition-opacity z-10"
        onClick={prevSlide}
        aria-label="Previous slide"
      >
        &lt;
      </button>
      <button
        className="absolute right-4 top-1/2 -translate-y-1/2 transform rounded-full bg-gray-800 bg-opacity-50 px-4 py-2 text-white opacity-70 hover:opacity-100 transition-opacity z-10"
        onClick={nextSlide}
        aria-label="Next slide"
      >
        &gt;
      </button>
      <div className="mt-6 text-center">
        <Link
          href="https://demo.devactivity.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center rounded-md border border-transparent bg-indigo-600 px-6 py-3 text-base font-medium text-white shadow-sm hover:bg-indigo-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors"
          title="Click to view Live Demo"
        >
          Live Demo
        </Link>
      </div>
    </div>
  );
}

