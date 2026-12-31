'use client';

import { useEffect, useState } from 'react';
import { Activity, ArrowRight, Briefcase, FilePlus2, FileText, FolderKanban, GitPullRequest, ImageUp, Trophy, UserRound, Wrench } from 'lucide-react';
import { api, errorText } from './api';
import { Note, PageHeader } from './ui';
import type { Section } from './AdminApp';

const CARDS = [
  ['projects', 'Projects', FolderKanban],
  ['experience', 'Experience', Briefcase],
  ['skills', 'Skills', Wrench],
  ['open-source', 'Open source', GitPullRequest],
  ['achievements', 'Achievements', Trophy],
  ['blogs', 'Blog posts', FileText],
] as const;

export default function Overview({ go, newPost }: { go: (section: Section) => void; newPost: () => void }) {
  const [counts, setCounts] = useState<Record<string, { value: number; detail: string } | null>>({});
  const [error, setError] = useState('');

  useEffect(() => {
    let stale = false;
    CARDS.forEach(async ([id]) => {
      try {
        const result = await api(id === 'blogs' ? 'blogs' : `content/${id}`);
        const list: any[] = id === 'blogs' ? result.posts : result.data;
        let value = list.length;
        let detail = value === 1 ? 'entry' : 'entries';
        if (id === 'skills') {
          value = list.reduce((sum, group) => sum + group.items.length, 0);
          detail = `in ${list.length} groups`;
        }
        if (id === 'blogs') {
          const drafts = list.filter((post) => !post.isPublished).length;
          detail = `${list.length - drafts} published · ${drafts} draft${drafts === 1 ? '' : 's'}`;
        }
        if (!stale) setCounts((all) => ({ ...all, [id]: { value, detail } }));
      } catch (problem) {
        if (stale) return;
        setError(errorText(problem));
        setCounts((all) => ({ ...all, [id]: null }));
      }
    });
    return () => {
      stale = true;
    };
  }, []);

  const actions = [
    ['Write a post', 'Start a new Markdown draft', FilePlus2, newPost],
    ['Edit profile', 'Hero text, socials and contact details', UserRound, () => go('site')],
    ['Upload an image', 'Get a path to use anywhere', ImageUp, () => go('images')],
    ['Check status', 'Live checks for your deployments', Activity, () => go('status')],
  ] as const;

  return (
    <div>
      <PageHeader title="Overview" description="Everything on the site, one click away." />
      {error && (
        <Note tone="bad" className="mb-4">
          {error}
        </Note>
      )}
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {CARDS.map(([id, label, Icon]) => (
          <li key={id}>
            <button type="button" onClick={() => go(id)} className="a-card group block h-full w-full p-4 text-left hover:border-[var(--a-line-strong)] hover:bg-[var(--a-hover)]">
              <span className="a-muted flex items-center gap-2 text-sm font-semibold">
                <Icon size={16} aria-hidden="true" />
                <span className="truncate">{label}</span>
                <ArrowRight size={15} aria-hidden="true" className="ml-auto hidden shrink-0 opacity-0 transition-opacity group-hover:opacity-100 sm:block" />
              </span>
              {counts[id] === undefined ? (
                <span role="status" aria-label="Loading" className="a-skeleton mt-3 block h-14" />
              ) : (
                <>
                  <span className="mt-2 block text-3xl font-bold tabular-nums">{counts[id]?.value ?? '—'}</span>
                  <span className="a-muted block text-xs">{counts[id]?.detail ?? 'Could not load'}</span>
                </>
              )}
            </button>
          </li>
        ))}
      </ul>
      <h3 className="mb-3 mt-8 text-sm font-bold">Quick actions</h3>
      <ul className="a-card divide-y divide-[var(--a-line)] overflow-hidden">
        {actions.map(([label, detail, Icon, run]) => (
          <li key={label}>
            <button type="button" onClick={run} className="flex w-full items-center gap-3 p-4 text-left hover:bg-[var(--a-hover)]">
              <span className="a-line flex size-9 shrink-0 items-center justify-center rounded-lg border">
                <Icon size={16} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{label}</span>
                <span className="a-muted block text-xs">{detail}</span>
              </span>
              <ArrowRight size={16} aria-hidden="true" className="a-muted shrink-0" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
