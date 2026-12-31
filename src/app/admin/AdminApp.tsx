'use client';

import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import {
  Activity, Briefcase, FileText, FolderKanban, GitPullRequest, Image as ImageIcon, LayoutDashboard, LogOut, PanelLeft,
  SearchCheck, Trophy, UserRound, Wrench, X,
} from 'lucide-react';
import type { ContentName } from '@/lib/admin/schema';
import { api, errorText, SESSION_EXPIRED } from './api';
import ContentSection from './ContentSection';
import { UploadButton } from './FieldEditor';
import LoginForm from './LoginForm';
import Overview from './Overview';
import { Button, Empty, Loading, Note, PageHeader } from './ui';

const loading = () => <Loading />;
const BlogSection = dynamic(() => import('./BlogSection'), { loading });
const StatusSection = dynamic(() => import('./StatusSection'), { loading });

const GROUPS = [
  ['', [['overview', 'Overview', LayoutDashboard]]],
  [
    'Content',
    [
      ['projects', 'Projects', FolderKanban],
      ['experience', 'Experience', Briefcase],
      ['skills', 'Skills', Wrench],
      ['open-source', 'Open source', GitPullRequest],
      ['achievements', 'Achievements', Trophy],
      ['blogs', 'Blog', FileText],
      ['images', 'Images', ImageIcon],
    ],
  ],
  [
    'Settings',
    [
      ['site', 'Profile', UserRound],
      ['seo', 'SEO & meta', SearchCheck],
      ['status', 'Status', Activity],
    ],
  ],
] as const;

const SECTIONS = GROUPS.flatMap(([, items]) => [...items]);

export type Section = (typeof GROUPS)[number][1][number][0];

const LEAVE = 'You have unsaved changes. Leave without saving?';

function Images() {
  const [paths, setPaths] = useState<string[]>([]);
  return (
    <div>
      <PageHeader
        title="Images"
        description="PNG, JPEG, WebP or GIF up to 3 MB. A new image is served once the redeploy finishes; use its path in any image field or blog post."
      />
      <div className="a-card mb-4 flex justify-center p-6">
        <UploadButton onUploaded={(path) => setPaths((all) => [path, ...all])} />
      </div>
      {paths.length === 0 ? (
        <Empty icon={ImageIcon} title="No uploads in this session">
          Paths of the images you upload appear here.
        </Empty>
      ) : (
        <ul className="a-card divide-y divide-[var(--a-line)]">
          {paths.map((path) => (
            <li key={path} className="break-all px-4 py-3 font-mono text-sm">
              {path}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function AdminApp({ initialSection, local }: { initialSection?: string; local: boolean }) {
  const router = useRouter();
  const [section, setSection] = useState<Section>(
    SECTIONS.find(([id]) => id === initialSection)?.[0] ?? 'overview'
  );
  const [menu, setMenu] = useState(false);
  const [compose, setCompose] = useState(false);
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

  useEffect(() => {
    if (!menu) return;
    const escape = (event: KeyboardEvent) => event.key === 'Escape' && setMenu(false);
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [menu]);

  const select = (next: Section) => {
    setMenu(false);
    setCompose(false);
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

  const current = SECTIONS.find(([id]) => id === section)![1];
  const where = local ? 'Development: saves go to your local files.' : 'Each save is a commit; the site redeploys itself.';

  const newPost = () => {
    select('blogs');
    setCompose(true);
  };

  const nav = (
    <nav aria-label="Admin sections" className="space-y-4">
      {GROUPS.map(([group, items]) => (
        <div key={group || 'top'}>
          {group && <p className="a-muted mb-1 px-2.5 text-xs font-semibold">{group}</p>}
          <ul className="space-y-0.5">
            {items.map(([id, label, Icon]) => (
              <li key={id}>
                <button type="button" aria-current={section === id ? 'page' : undefined} onClick={() => select(id)} className="a-nav">
                  <Icon size={16} aria-hidden="true" className="shrink-0" />
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );

  const account = (
    <div className="a-line mt-4 border-t pt-4">
      <p className="a-muted mb-2 px-2.5 text-xs">{where}</p>
      <button type="button" onClick={logout} className="a-nav">
        <LogOut size={16} aria-hidden="true" /> Sign out
      </button>
    </div>
  );

  return (
    <div className="admin-scope pb-8 pt-2">
      <h1 className="sr-only">Site admin</h1>
      <div className="a-card mb-4 flex items-center gap-3 p-2 md:hidden">
        <Button variant="ghost" size="icon" aria-label="Open admin menu" aria-expanded={menu} onClick={() => setMenu(true)}>
          <PanelLeft size={18} aria-hidden="true" />
        </Button>
        <p className="min-w-0 truncate text-sm">
          <span className="a-muted">Admin / </span>
          <span className="font-semibold">{current}</span>
        </p>
      </div>
      {menu && (
        <div className="fixed inset-0 z-[95] bg-black/60 md:hidden" onClick={() => setMenu(false)}>
          <div role="dialog" aria-modal="true" aria-label="Admin menu" onClick={(e) => e.stopPropagation()} className="flex h-full w-64 max-w-[85vw] flex-col overflow-y-auto border-r border-[var(--a-line)] bg-[var(--a-bg)] p-3">
            <div className="mb-3 flex items-center justify-between pl-2.5">
              <p className="font-bold">Admin</p>
              <Button variant="ghost" size="icon" aria-label="Close admin menu" autoFocus onClick={() => setMenu(false)}>
                <X size={18} aria-hidden="true" />
              </Button>
            </div>
            {nav}
            {account}
          </div>
        </div>
      )}

      <div className="md:grid md:grid-cols-[13.5rem_minmax(0,1fr)] md:gap-8">
        <aside className="hidden md:block">
          <div className="sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto pr-1">
            <p className="mb-4 px-2.5 text-lg font-bold">Admin</p>
            {nav}
            {account}
          </div>
        </aside>
        <div className="min-w-0 max-w-4xl">
          {error && (
            <Note tone="bad" className="mb-3">
              {error}
            </Note>
          )}
          {section === 'overview' ? (
            <Overview go={select} newPost={newPost} />
          ) : section === 'blogs' ? (
            <BlogSection onDirty={onDirty} compose={compose} onComposed={() => setCompose(false)} />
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
          <div className="w-full max-w-sm rounded-2xl border border-[var(--a-line)] bg-[var(--a-raised)] p-6">
            <h2 id="expired-title" className="mb-1 text-lg font-bold">Session ended</h2>
            <p className="a-muted mb-4 text-sm">Your edits are still here. Sign in, then save again.</p>
            <LoginForm onSuccess={() => setExpired(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
