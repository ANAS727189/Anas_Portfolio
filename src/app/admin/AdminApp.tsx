'use client';

import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import type { ContentName } from '@/lib/admin/schema';
import { api, errorText, SESSION_EXPIRED } from './api';
import ContentSection from './ContentSection';
import { UploadButton } from './FieldEditor';
import LoginForm from './LoginForm';

const loading = () => <p role="status" className="text-sm text-gray-500">Loading…</p>;
const BlogSection = dynamic(() => import('./BlogSection'), { loading });
const StatusSection = dynamic(() => import('./StatusSection'), { loading });

const SECTIONS = [
  ['projects', 'Projects'],
  ['experience', 'Experience'],
  ['skills', 'Skills'],
  ['open-source', 'Open source'],
  ['achievements', 'Achievements'],
  ['site', 'Profile'],
  ['seo', 'SEO & meta'],
  ['blogs', 'Blog'],
  ['images', 'Images'],
  ['status', 'Status'],
] as const;

type Section = (typeof SECTIONS)[number][0];

const LEAVE = 'You have unsaved changes. Leave without saving?';

function Images() {
  const [paths, setPaths] = useState<string[]>([]);
  return (
    <div>
      <h2 className="mb-2 text-xl font-semibold">Images</h2>
      <p className="mb-4 text-sm text-gray-500">
        PNG, JPEG, WebP or GIF up to 3 MB. A new image is served once the redeploy finishes; use its path in any image
        field or blog post.
      </p>
      <UploadButton onUploaded={(path) => setPaths((all) => [path, ...all])} />
      <ul className="mt-4 space-y-1">
        {paths.map((path) => (
          <li key={path} className="break-all font-mono text-sm">
            {path}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AdminApp({ initialSection, local }: { initialSection?: string; local: boolean }) {
  const router = useRouter();
  const [section, setSection] = useState<Section>(
    SECTIONS.find(([id]) => id === initialSection)?.[0] ?? 'projects'
  );
  const [dirty, setDirty] = useState(false);
  const [expired, setExpired] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onExpired = () => setExpired(true);
    window.addEventListener(SESSION_EXPIRED, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED, onExpired);
  }, []);

  // Covers reload/close and clicks on links (the navbar navigates without unloading).
  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    const click = (event: MouseEvent) => {
      const link = (event.target as Element).closest?.('a[href]');
      if (link && link.getAttribute('target') !== '_blank' && !link.getAttribute('href')?.startsWith('#') && !window.confirm(LEAVE)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener('beforeunload', beforeUnload);
    document.addEventListener('click', click, true);
    return () => {
      window.removeEventListener('beforeunload', beforeUnload);
      document.removeEventListener('click', click, true);
    };
  }, [dirty]);

  const onDirty = useCallback((value: boolean) => setDirty(value), []);

  const select = (next: Section) => {
    if (next === section || (dirty && !window.confirm(LEAVE))) return;
    setDirty(false);
    setSection(next);
    window.history.replaceState(null, '', `/admin?section=${next}`);
  };

  const logout = async () => {
    if (dirty && !window.confirm(LEAVE)) return;
    try {
      await api('logout', 'POST', {});
      setDirty(false);
      router.refresh();
    } catch (problem) {
      setError(errorText(problem));
    }
  };

  return (
    <div className="admin-scope py-4">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-semibold text-blue-500 dark:text-blue-400">Admin</p>
          <h1 className="text-3xl font-bold">Edit site</h1>
          <p className="text-sm text-gray-500">
            {local ? 'Development: saves go to your local files.' : 'Each save is a commit; the site redeploys itself.'}
          </p>
        </div>
        <Button variant="outline" onClick={logout}>
          Sign out
        </Button>
      </div>
      {error && <p role="alert" className="mb-3 text-sm text-rose-600">{error}</p>}

      <div className="grid gap-5 md:grid-cols-[10rem_minmax(0,1fr)]">
        <nav aria-label="Admin sections" className="min-w-0">
          <ul className="flex gap-1 overflow-x-auto pb-1 md:flex-col">
            {SECTIONS.map(([id, label]) => (
              <li key={id} className="shrink-0">
                <button
                  type="button"
                  aria-current={section === id ? 'page' : undefined}
                  onClick={() => select(id)}
                  className={`w-full whitespace-nowrap rounded-md px-3 py-2 text-left text-sm font-medium ${
                    section === id
                      ? 'bg-gray-100 text-black dark:bg-gray-800 dark:text-white'
                      : 'text-gray-500 hover:text-black dark:hover:text-white'
                  }`}
                >
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0">
          {section === 'blogs' ? (
            <BlogSection onDirty={onDirty} />
          ) : section === 'images' ? (
            <Images />
          ) : section === 'status' ? (
            <StatusSection />
          ) : (
            <ContentSection key={section} name={section as ContentName} onDirty={onDirty} />
          )}
        </div>
      </div>

      {expired && (
        <div role="dialog" aria-modal="true" aria-labelledby="expired-title" className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-black">
            <h2 id="expired-title" className="mb-1 text-lg font-semibold">Session ended</h2>
            <p className="mb-4 text-sm text-gray-500">Your edits are still here. Sign in, then save again.</p>
            <LoginForm onSuccess={() => setExpired(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
