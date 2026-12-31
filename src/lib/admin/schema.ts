/**
 * One description of every editable field. The server validates saves against it
 * and the admin screen builds its forms from it, so the two cannot drift.
 * Isomorphic: no server or browser APIs here.
 */
import { allowedImageHosts, isAllowedImageSrc } from './images';

export type StringFormat =
  | 'url' // http(s) only
  | 'link' // http(s), mailto:, tel: or a path on this site
  | 'image'
  | 'labPath' // a demo page on this site, under /lab/
  | 'email'
  | 'color'
  | 'date';

export type Field =
  | {
      kind: 'text';
      label: string;
      max: number;
      optional?: boolean;
      multiline?: boolean;
      format?: StringFormat;
      options?: readonly string[];
      help?: string;
      hidden?: boolean;
    }
  | { kind: 'int'; label: string; min: number; max: number; optional?: boolean; help?: string; hidden?: boolean }
  | { kind: 'bool'; label: string; help?: string; hidden?: boolean }
  | { kind: 'list'; label: string; item: Field; max: number; help?: string; itemTitle?: string; hidden?: boolean }
  | { kind: 'object'; label: string; fields: Record<string, Field>; optional?: boolean; help?: string; hidden?: boolean };

type TextOptions = Partial<Omit<Extract<Field, { kind: 'text' }>, 'kind' | 'label'>>;

const text = (label: string, options: TextOptions = {}): Field => ({ kind: 'text', label, max: 200, ...options });
const long = (label: string, options: TextOptions = {}): Field => text(label, { max: 1500, multiline: true, ...options });
const image = (label: string, options: TextOptions = {}): Field => text(label, { max: 500, format: 'image', ...options });
const url = (label: string, options: TextOptions = {}): Field => text(label, { max: 500, format: 'url', ...options });
const int = (label: string, min: number, max: number): Field => ({ kind: 'int', label, min, max });
const list = (label: string, item: Field, extra: { max?: number; help?: string; itemTitle?: string } = {}): Field => ({
  kind: 'list',
  label,
  item,
  max: 100,
  ...extra,
});
const strings = (label: string, options: TextOptions = {}, help?: string): Field =>
  list(label, text(label, { max: 500, ...options }), { help: help ?? 'One per line.' });
const object = (label: string, fields: Record<string, Field>): Field => ({ kind: 'object', label, fields });

const pageMeta = (label: string) =>
  object(label, {
    title: text('Page title'),
    description: long('Meta description'),
    keywords: strings('Keywords', { optional: true }),
    ogImage: image('Social share image', { optional: true }),
    twitterCard: text('Twitter card', { options: ['summary', 'summary_large_image'], optional: true }),
  });

export const contentSchemas = {
  projects: list(
    'Projects',
    object('Project', {
      id: text('ID', { optional: true, hidden: true }),
      title: text('Title', { max: 100 }),
      image: image('Image', { optional: true }),
      description: long('Description'),
      features: strings('Features'),
      technologies: strings('Technologies', { max: 60 }),
      liveLink: url('Live link', { optional: true }),
      githubLink: url('GitHub link', { optional: true }),
      labPath: text('Lab demo path', { optional: true, format: 'labPath', help: 'e.g. /lab/broker' }),
      weeklyRank: { kind: 'int', label: 'Podium rank', min: 1, max: 3, optional: true, hidden: true },
      weeklyTrend: text('Trend', { optional: true, hidden: true, options: ['up', 'down', 'steady', 'new'] }),
      weeklyDelta: { kind: 'int', label: 'Trend delta', min: -1000, max: 1000, optional: true, hidden: true },
    }),
    { max: 200, itemTitle: 'title' }
  ),
  experience: list(
    'Experience',
    object('Role', {
      companyName: text('Company', { max: 100 }),
      position: text('Position'),
      duration: text('Duration', { max: 60, help: 'e.g. Feb 2025 - May 2025' }),
      type: text('Work type', { optional: true, max: 40, help: 'e.g. Remote' }),
      logo: image('Company logo', { optional: true }),
      link: url('Company website', { optional: true }),
      technologies: strings('Technologies', { max: 60 }),
      description: strings('What you did', { max: 600 }, 'One bullet point per line.'),
    }),
    { itemTitle: 'companyName', help: 'Newest first. The home page shows the first two.' }
  ),
  skills: list(
    'Skill groups',
    object('Group', {
      category: text('Group name', { max: 60, help: '"Languages" and "Frameworks" keep their own colours on the home page.' }),
      items: strings('Skills', { max: 40 }),
    }),
    { max: 12, itemTitle: 'category' }
  ),
  'open-source': list(
    'Open source',
    object('Repository', {
      project: text('Repository', { max: 100 }),
      description: long('Description'),
      merged: int('Merged PRs', 0, 100000),
      open: int('Open PRs', 0, 100000),
      highlights: strings('Highlights'),
      link: url('Link to the work'),
    }),
    { itemTitle: 'project' }
  ),
  achievements: list(
    'Achievements',
    object('Achievement', {
      title: text('Title', { max: 100 }),
      description: long('Description'),
      badge: text('Badge', { optional: true, options: ['Hackathon', 'Competitive', 'Organiser'] }),
    }),
    { itemTitle: 'title' }
  ),
  site: object('Profile', {
    hero: object('Hero', {
      name: text('Name', { max: 40 }),
      headline: text('Headline', { max: 80, help: 'Shown after "Hi, I\'m <name> ~"' }),
      avatar: image('Avatar'),
      intro: long('Intro (before the tech badges)', { max: 300 }),
      outro: long('Intro (after the tech badges)', { max: 400 }),
      resumeUrl: text('Resume / CV link', { max: 500, format: 'link' }),
      highlights: list(
        'Highlight pills',
        object('Pill', { icon: text('Icon', { options: ['trophy', 'sparkles'] }), text: text('Text', { max: 60 }) }),
        { max: 6, itemTitle: 'text' }
      ),
      techBadges: list(
        'Tech badges',
        object('Badge', { label: text('Name', { max: 30 }), alt: text('Image alt text', { max: 60 }), src: image('Icon') }),
        { max: 12, itemTitle: 'label' }
      ),
    }),
    about: object('About', {
      name: text('Name', { max: 40 }),
      image: image('Picture'),
      description: long('About text'),
    }),
    contact: object('Contact', {
      email: text('Email', { format: 'email' }),
      phone: text('Phone', { max: 30 }),
    }),
    socials: list(
      'Social links',
      object('Link', {
        label: text('Network', { options: ['LinkedIn', 'GitHub', 'Twitter', 'Email'] }),
        href: text('Address', { max: 500, format: 'link', help: 'For email use mailto:you@example.com' }),
      }),
      { max: 4, itemTitle: 'label' }
    ),
  }),
  seo: object('SEO & meta', {
    title: text('Site title'),
    description: long('Site description'),
    keywords: strings('Site keywords'),
    url: url('Canonical site URL'),
    ogImage: image('Default social image'),
    themeColor: text('Theme colour', { max: 7, format: 'color' }),
    handles: object('Usernames', {
      twitter: text('Twitter', { max: 40 }),
      github: text('GitHub', { max: 40 }),
      linkedin: text('LinkedIn', { max: 60 }),
      leetcode: text('LeetCode', { max: 40 }),
      codeforces: text('Codeforces', { max: 40 }),
    }),
    pages: object('Pages', {
      '/': pageMeta('Home'),
      '/contact': pageMeta('Contact'),
      '/work-experience': pageMeta('Work experience'),
      '/projects': pageMeta('Projects'),
      '/blogs': pageMeta('Blog'),
      '/open-source': pageMeta('Open source'),
    }),
    person: object('Search-engine profile (JSON-LD)', {
      name: text('Full name'),
      alternateName: strings('Also known as'),
      jobTitle: text('Job title'),
      description: long('Description'),
      knowsAbout: strings('Knows about'),
      award: strings('Awards'),
      school: object('School', {
        name: text('Name'),
        locality: text('City'),
        region: text('State'),
        country: text('Country code', { max: 2 }),
      }),
    }),
  }),
} satisfies Record<string, Field>;

export type ContentName = keyof typeof contentSchemas;

export const isContentName = (value: string): value is ContentName =>
  Object.prototype.hasOwnProperty.call(contentSchemas, value);

export const blogSchema: Field = object('Blog post', {
  title: text('Title', { max: 160 }),
  description: long('Description', { max: 400 }),
  date: text('Date', { max: 10, format: 'date', help: 'YYYY-MM-DD' }),
  author: text('Author', { max: 60 }),
  tags: strings('Tags', { max: 40 }),
  image: image('Cover image', { optional: true }),
  isPublished: { kind: 'bool', label: 'Published', help: 'Off keeps it as a draft: hidden from the site.' },
  body: long('Body (MDX)', { max: 200_000 }),
});

export const BLOG_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class ValidationError extends Error {}

const fail = (path: string, message: string): never => {
  throw new ValidationError(`${path}: ${message}`);
};

function checkFormat(value: string, format: StringFormat, path: string) {
  const webUrl = (protocols: string[]) => {
    if (/[\s\\]/.test(value)) return false;
    try {
      const parsed = new URL(value);
      return protocols.includes(parsed.protocol) && !parsed.username && !parsed.password;
    } catch {
      return false;
    }
  };

  switch (format) {
    case 'url':
      if (!webUrl(['https:', 'http:'])) fail(path, 'must be a full http(s) URL');
      break;
    case 'link': {
      const sitePath = value.startsWith('/') && !value.startsWith('//') && !/[\s\\]/.test(value);
      if (!sitePath && !webUrl(['https:', 'http:', 'mailto:', 'tel:'])) {
        fail(path, 'must be an http(s), mailto: or tel: URL, or a path starting with "/"');
      }
      break;
    }
    case 'image':
      if (!isAllowedImageSrc(value)) {
        fail(path, `must be a path starting with "/" (no "?") or an https URL on ${allowedImageHosts.join(', ')}`);
      }
      break;
    case 'labPath':
      if (!/^\/lab\/[a-z0-9-]+$/.test(value)) fail(path, 'must look like /lab/name');
      break;
    case 'email':
      if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(value)) fail(path, 'must be an email address');
      break;
    case 'color':
      if (!/^#[0-9a-fA-F]{6}$/.test(value)) fail(path, 'must look like #00ff00');
      break;
    case 'date': {
      const time = Date.parse(`${value}T00:00:00Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== value) {
        fail(path, 'must be a real date as YYYY-MM-DD');
      }
      break;
    }
  }
}

/** Returns a clean copy (trimmed, blanks dropped, unknown keys rejected) or throws. */
export function validate(field: Field, value: unknown, path: string = field.label): unknown {
  switch (field.kind) {
    case 'text': {
      if (value === undefined || value === null) value = '';
      if (typeof value !== 'string') return fail(path, 'must be text');
      const clean = value.replace(/\r\n?/g, '\n').trim();
      if (!clean) return field.optional ? undefined : fail(path, 'is required');
      if (clean.length > field.max) fail(path, `must be at most ${field.max} characters`);
      // Tabs and newlines only where multiline; no other control characters anywhere.
      const control = field.multiline ? /[\u0000-\u0008\u000b-\u001f\u007f]/ : /[\u0000-\u001f\u007f\u2028\u2029]/;
      if (control.test(clean)) fail(path, 'contains characters that are not allowed');
      if (field.options && !field.options.includes(clean)) fail(path, `must be one of ${field.options.join(', ')}`);
      if (field.format) checkFormat(clean, field.format, path);
      return clean;
    }
    case 'int': {
      if (value === undefined || value === null || value === '') {
        return field.optional ? undefined : fail(path, 'is required');
      }
      if (typeof value !== 'number' || !Number.isInteger(value) || value < field.min || value > field.max) {
        return fail(path, `must be a whole number from ${field.min} to ${field.max}`);
      }
      return value;
    }
    case 'bool':
      return typeof value === 'boolean' ? value : fail(path, 'must be on or off');
    case 'list': {
      if (!Array.isArray(value)) return fail(path, 'must be a list');
      // Blank lines from the one-per-line editors are not entries.
      const items = field.item.kind === 'text' ? value.filter((v) => typeof v !== 'string' || v.trim()) : value;
      if (items.length > field.max) fail(path, `can hold at most ${field.max} entries`);
      return items.map((item, i) => validate(field.item, item, `${path} #${i + 1}`));
    }
    case 'object': {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return fail(path, 'must be a group of fields');
      const input = value as Record<string, unknown>;
      for (const key of Object.keys(input)) {
        if (!Object.prototype.hasOwnProperty.call(field.fields, key)) fail(path, `has an unknown field "${key}"`);
      }
      const out: Record<string, unknown> = {};
      for (const [key, child] of Object.entries(field.fields)) {
        const result = validate(child, input[key], `${path} › ${child.label}`);
        if (result !== undefined) out[key] = result;
      }
      return out;
    }
  }
}

const requireUnique = (values: unknown[], what: string) => {
  const seen = new Set<unknown>();
  for (const value of values) {
    if (seen.has(value)) throw new ValidationError(`${what} must be unique ("${String(value)}" appears twice)`);
    seen.add(value);
  }
};

/** Schema check plus the rules that span entries (the public pages use these as React keys). */
export function validateContent(name: ContentName, value: unknown): unknown {
  const clean = validate(contentSchemas[name], value) as any;
  if (name === 'projects') {
    requireUnique(clean.map((p: any) => p.id || p.title), 'Project titles');
    requireUnique(clean.filter((p: any) => p.weeklyRank).map((p: any) => p.weeklyRank), 'Podium ranks');
  }
  if (name === 'skills') {
    requireUnique(clean.map((g: any) => g.category), 'Skill group names');
    requireUnique(clean.flatMap((g: any) => g.items), 'Skills');
  }
  if (name === 'open-source') {
    requireUnique(clean.map((r: any) => r.project), 'Repository names');
    clean.forEach((r: any) => requireUnique(r.highlights, `${r.project} highlights`));
  }
  if (name === 'achievements') requireUnique(clean.map((a: any) => a.title), 'Achievement titles');
  if (name === 'site') {
    requireUnique(clean.socials.map((s: any) => s.label), 'Social networks');
    requireUnique(clean.hero.highlights.map((h: any) => h.text), 'Highlight pills');
  }
  return clean;
}
