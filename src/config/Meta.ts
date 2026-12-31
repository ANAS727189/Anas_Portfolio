// Text lives in ../data/content/seo.json and is edited from /admin.
import { about } from './About';
import { heroConfig } from './Hero';
import seo from '../data/content/seo.json';
import site from '../data/content/site';

export interface PageMeta {
  title: string;
  description: string;
  keywords?: string[];
  ogImage?: string;
  twitterCard?: 'summary' | 'summary_large_image';
}

export const siteConfig = {
  name: heroConfig.name,
  title: seo.title,
  description: seo.description,
  url: seo.url,
  ogImage: seo.ogImage,
  locale: 'en_US',
  themeColor: seo.themeColor,
  author: {
    name: about.name,
    ...seo.handles,
    email: site.contact.email,
    phone: site.contact.phone.replace(/[^+\d]/g, ''),
  },
  keywords: seo.keywords,
};

export const pageMetadata = seo.pages as Record<string, PageMeta>;

export function getPageMetadata(pathname: string): PageMeta {
  return pageMetadata[pathname] || pageMetadata['/'];
}

export function generateMetadata(pathname: string) {
  const pageMeta = getPageMetadata(pathname);

  return {
    metadataBase: new URL(siteConfig.url),
    title: pageMeta.title,
    description: pageMeta.description,
    keywords: pageMeta.keywords?.join(', '),
    authors: [{ name: siteConfig.author.name }],
    creator: siteConfig.author.name,
    publisher: siteConfig.author.name,
    generator: 'Next.js',
    manifest: '/manifest.json',
    icons: [
      { rel: 'icon', url: '/Anas-192.png', sizes: '192x192', type: 'image/png' },
      { rel: 'apple-touch-icon', url: '/Anas-256.jpg', sizes: '256x256' },
    ],
    openGraph: {
      type: 'website',
      url: `${siteConfig.url}${pathname}`,
      title: pageMeta.title,
      description: pageMeta.description,
      siteName: siteConfig.title,
      locale: siteConfig.locale,
      images: [
        {
          url: pageMeta.ogImage || siteConfig.ogImage,
          width: 1200,
          height: 630,
          alt: pageMeta.title,
        },
      ],
    },
    twitter: {
      card: pageMeta.twitterCard || 'summary_large_image',
      title: pageMeta.title,
      description: pageMeta.description,
      creator: siteConfig.author.twitter,
      images: [pageMeta.ogImage || siteConfig.ogImage],
    },
    robots: {
      index: true,
      follow: true,
      nocache: false,
      googleBot: {
        index: true,
        follow: true,
        'max-snippet': -1,
        'max-image-preview': 'large',
        'max-video-preview': -1,
      },
    },
    alternates: {
      canonical: `${siteConfig.url}${pathname}`,
    },
    verification: {
      google: 'c057d3f165776920',
    },
    other: {
      'google-site-verification': 'c057d3f165776920',
    },
  };
}
