import { siteConfig } from '@/config/Meta';
import seo from '@/data/content/seo.json';

// These objects are inlined into <script> tags, so no string may contain "<".
function scriptSafe<T>(value: T): T {
  if (typeof value === 'string') return value.replace(/</g, '') as T;
  if (Array.isArray(value)) return value.map(scriptSafe) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, scriptSafe(v)])) as T;
  }
  return value;
}

export function generatePersonSchema() {
  const { person } = seo;
  return scriptSafe({
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: person.name,
    alternateName: person.alternateName,
    url: siteConfig.url,
    image: `${siteConfig.url}/meta/hero.png`,
    email: siteConfig.author.email,
    telephone: siteConfig.author.phone,
    jobTitle: person.jobTitle,
    description: person.description,
    alumniOf: {
      '@type': 'CollegeOrUniversity',
      name: person.school.name,
      address: {
        '@type': 'PostalAddress',
        addressLocality: person.school.locality,
        addressRegion: person.school.region,
        addressCountry: person.school.country,
      },
    },
    sameAs: [
      `https://twitter.com/${siteConfig.author.twitter.replace('@', '')}`,
      `https://github.com/${siteConfig.author.github}`,
      `https://www.linkedin.com/in/${siteConfig.author.linkedin}/`,
      `https://leetcode.com/u/${siteConfig.author.leetcode}/`,
      `https://codeforces.com/profile/${siteConfig.author.codeforces}`,
    ],
    knowsAbout: person.knowsAbout,
    award: person.award,
  });
}

export function generateWebSiteSchema() {
  return scriptSafe({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteConfig.title,
    description: siteConfig.description,
    url: siteConfig.url,
    author: {
      '@type': 'Person',
      name: siteConfig.author.name,
    },
    inLanguage: 'en-US',
  });
}

export function generateBlogPostingSchema(blog: {
  title: string;
  description: string;
  date: string;
  slug: string;
  author?: string;
  tags?: string[];
}) {
  return scriptSafe({
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: blog.title,
    description: blog.description,
    datePublished: blog.date,
    dateModified: blog.date,
    author: {
      '@type': 'Person',
      name: blog.author || siteConfig.author.name,
      url: siteConfig.url,
    },
    publisher: {
      '@type': 'Person',
      name: siteConfig.author.name,
      url: siteConfig.url,
    },
    url: `${siteConfig.url}/blogs/${blog.slug}`,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${siteConfig.url}/blogs/${blog.slug}`,
    },
    keywords: blog.tags?.join(', '),
  });
}

export function generateBreadcrumbSchema(items: { name: string; url: string }[]) {
  return scriptSafe({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  });
}
