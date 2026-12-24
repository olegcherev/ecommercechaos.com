import type { Metadata } from 'next';
import { Anton, Space_Grotesk } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { getNavigationItems } from '@/lib/content';
import { getVideoCategories } from '@/lib/video-categories';
import { readFile } from 'fs/promises';
import { join } from 'path';
import { SITE } from '@/lib/site';

const display = Anton({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-display',
  display: 'swap',
});

const body = Space_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
  display: 'swap',
});

export const metadata: Metadata = {
  title: SITE.name,
  description:
    'Cut-paper animated comedy about running an online store in the age of bots, algorithms, and AI assistants.',
  metadataBase: new URL(`https://${SITE.domain}`),
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-96x96.png', sizes: '96x96', type: 'image/png' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    shortcut: '/favicon.ico',
  },
  manifest: '/site.webmanifest',
  openGraph: {
    title: SITE.name,
    description:
      'Cut-paper animated comedy about running an online store in the age of bots, algorithms, and AI assistants.',
    url: `https://${SITE.domain}`,
    siteName: SITE.name,
    images: [
      {
        url: SITE.ogImagePath,
        width: 1200,
        height: 210,
        alt: SITE.name,
      },
    ],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE.name,
    description:
      'Cut-paper animated comedy about running an online store in the age of bots, algorithms, and AI assistants.',
    images: [SITE.ogImagePath],
  },
};

async function getSiteConfig() {
  const configPath = join(process.cwd(), 'site-config.json');
  try {
    const config = await readFile(configPath, 'utf-8');
    return JSON.parse(config);
  } catch {
    return { siteName: SITE.name, siteDomain: SITE.domain };
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const sitePath = process.cwd();
  const config = await getSiteConfig();
  const navItems = await getNavigationItems(sitePath);
  const videoCategories = await getVideoCategories(sitePath);

  return (
    <html lang="en" className="h-full scroll-smooth bg-ink antialiased">
      <head>
        <meta name="robots" content="all" />
        <Script id="gtm-datalayer" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`}
        </Script>
        <Script
          id="gtm-script"
          strategy="afterInteractive"
          src="https://www.googletagmanager.com/gtm.js?id=GTM-KHQD9XHS"
        />
      </head>
      <body className={`${display.variable} ${body.variable} flex h-full flex-col font-sans`} suppressHydrationWarning>
        <noscript
          dangerouslySetInnerHTML={{
            __html: `<iframe src="https://www.googletagmanager.com/ns.html?id=GTM-KHQD9XHS"
            height="0" width="0" style="display:none;visibility:hidden"></iframe>`,
          }}
        />
        <Header navItems={navItems} siteName={config.siteName} videoCategories={videoCategories} />
        <main className="flex-1">{children}</main>
        <Footer
          siteName={config.siteName}
          siteDomain={config.siteDomain}
          videoCategories={videoCategories}
        />
      </body>
    </html>
  );
}
