import type { Metadata } from 'next';
import { Anton, Space_Grotesk } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { getNavigationItems } from '@/lib/content';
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

  return (
    <html lang="en" className="h-full scroll-smooth bg-ink antialiased">
      <head>
        <meta name="robots" content="all" />
        <Script
          strategy="afterInteractive"
          id="gtm-script"
          dangerouslySetInnerHTML={{
            __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
        new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
        j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
        'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
        })(window,document,'script','dataLayer','GTM-PBKK8S3');`,
          }}
        />
      </head>
      <body className={`${display.variable} ${body.variable} flex h-full flex-col font-sans`} suppressHydrationWarning>
        <noscript
          dangerouslySetInnerHTML={{
            __html: `<iframe src="https://www.googletagmanager.com/ns.html?id=GTM-PBKK8S3"
            height="0" width="0" style="display:none;visibility:hidden"></iframe>`,
          }}
        />
        <Header navItems={navItems} siteName={config.siteName} />
        <main className="flex-1">{children}</main>
        <Footer siteName={config.siteName} siteDomain={config.siteDomain} />
      </body>
    </html>
  );
}
