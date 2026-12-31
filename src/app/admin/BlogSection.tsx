'use client';

import { useCallback, useEffect, useState } from 'react';
import { FilePlus2, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api, errorText } from './api';
import { Badge } from './BlogBadge';
import BlogEditor, { autosaveKey, type Editing } from './BlogEditor';
import type { Notice } from './SaveBar';

interface Post {
  slug: string;
  title: string;
  date: string;
  tags: string[];
  isPublished: boolean;
}

export default function BlogSection({ onDirty }: { onDirty: (dirty: boolean) => void }) {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const loadList = useCallback(async () => {
    try {
      setPosts((await api('blogs')).posts);
    } catch (error) {
      setNotice({ ok: false, text: errorText(error) });
    }
  }, []);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const open = async (slug: string) => {
    setBusy(true);
    setNotice(null);
    try {
      const result = await api(`blogs/${slug}`);
      setEditing({ slug, sha: result.sha, data: { ...result.data, image: result.data.image ?? '' } });
    } catch (error) {
      setNotice({ ok: false, text: errorText(error) });
    } finally {
      setBusy(false);
    }
  };

  const create = () => {
    setNotice(null);
    const date = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local time
    setEditing({
      slug: '',
      sha: '',
      data: { title: '', description: '', date, author: 'Anas', tags: [], image: '', isPublished: false, body: '' },
    });
  };

  const close = useCallback(
    (message?: string) => {
      setEditing(null);
      onDirty(false);
      setNotice(message ? { ok: true, text: message } : null);
      loadList();
    },
    [loadList, onDirty]
  );

  if (editing) return <BlogEditor initial={editing} onDirty={onDirty} onClose={close} />;

  const needle = query.trim().toLowerCase();
  const shown = posts?.filter(
    (post) =>
      (filter === 'all' || post.isPublished === (filter === 'published')) &&
      `${post.title} ${post.slug} ${post.tags?.join(' ')}`.toLowerCase().includes(needle)
  );
  const unsavedNew = posts !== null && !!window.localStorage.getItem(autosaveKey(''));

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Blog posts</h2>
        <Button onClick={create}>
          <FilePlus2 size={16} aria-hidden="true" /> New post
        </Button>
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        <div className="relative min-w-0 flex-1 basis-48">
          <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <Input
            type="search"
            aria-label="Search posts"
            placeholder="Search title, slug or tag"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="border-gray-300 pl-9 dark:border-gray-700"
          />
        </div>
        <select
          aria-label="Filter by status"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="h-9 rounded-md border border-gray-300 bg-white pl-3 text-sm dark:border-gray-700 dark:bg-black"
        >
          <option value="all">All posts</option>
          <option value="published">Published</option>
          <option value="draft">Drafts</option>
        </select>
      </div>
      {notice && (
        <p role={notice.ok ? 'status' : 'alert'} className={`mb-3 text-sm ${notice.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
          {notice.text}
        </p>
      )}
      {unsavedNew && <p className="mb-3 text-sm text-amber-700 dark:text-amber-400">You have an unsaved new post on this device. Open “New post” to restore it.</p>}
      {posts === null && !notice && <p role="status" className="text-sm text-gray-500">Loading…</p>}
      {shown?.length === 0 && <p className="text-sm text-gray-500">No posts match.</p>}
      <ul className="space-y-2">
        {shown?.map((post) => (
          <li key={post.slug}>
            <button
              type="button"
              disabled={busy}
              onClick={() => open(post.slug)}
              className="flex w-full items-center justify-between gap-3 rounded-2xl border border-gray-200 p-4 text-left hover:border-blue-500 disabled:opacity-60 dark:border-gray-800"
            >
              <span className="min-w-0">
                <span className="block font-medium">{post.title}</span>
                <span className="mt-0.5 block truncate text-xs text-gray-500">
                  {[post.date, `/blogs/${post.slug}`, post.tags?.join(', ')].filter(Boolean).join(' · ')}
                </span>
              </span>
              <Badge published={post.isPublished} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
