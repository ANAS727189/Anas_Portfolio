'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { MDXRemote, type MDXRemoteSerializeResult } from 'next-mdx-remote';
import Callout from '@/components/Callout';
import ClientBlogPost from '@/components/ClientBlogPost';
import CodeBlock from '@/components/CodeBlock';
import { isAllowedImageSrc } from '@/lib/admin/images';
import { api, errorText } from './api';
import { previews } from './FieldEditor';

// New uploads are not served until the redeploy, so show them from the chosen file.
const components = {
  Callout,
  CodeBlock,
  img: ({ src, alt, ...rest }: React.ImgHTMLAttributes<HTMLImageElement>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img {...rest} alt={alt ?? ''} src={(typeof src === 'string' && previews.get(src)) || src || undefined} />
  ),
  a: ({ href, children, ...rest }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a {...rest} href={href} {...(href?.startsWith('#') ? {} : { target: '_blank', rel: 'noopener noreferrer' })}>
      {children}
    </a>
  ),
};

/** The public post layout, fed by the server's compile of the unsaved body. */
export default function BlogPreview({ data }: { data: any }) {
  const [source, setSource] = useState<MDXRemoteSerializeResult | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let stale = false;
    const timer = window.setTimeout(async () => {
      try {
        const result = await api('preview', 'POST', { body: data.body });
        if (stale) return;
        setSource(result.source);
        setError('');
      } catch (problem) {
        if (!stale) setError(errorText(problem));
      }
    }, 500);
    return () => {
      stale = true;
      window.clearTimeout(timer);
    };
  }, [data.body]);

  const [y, m, d] = String(data.date).split('-').map(Number);
  const date = y && m && d ? format(new Date(y, m - 1, d), 'MMMM dd, yyyy') : 'Unknown Date';
  const cover: string = data.image && isAllowedImageSrc(data.image) ? data.image : '';

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 text-gray-900 dark:text-white">
      {error && (
        <p role="alert" className="mb-4 rounded-md border border-rose-300 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
        </p>
      )}
      <ClientBlogPost
        blog={{
          slug: 'preview',
          title: data.title || 'Untitled post',
          description: data.description,
          date,
          rawDate: date,
          author: data.author,
          tags: data.tags,
          image: previews.get(cover) ?? (cover || undefined),
          isPublished: data.isPublished,
          content: source ? <MDXRemote {...source} components={components} /> : null,
        }}
      />
    </div>
  );
}
