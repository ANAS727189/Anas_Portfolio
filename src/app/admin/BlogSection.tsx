'use client';

import { useCallback, useEffect, useState } from 'react';
import { ChevronRight, FilePlus2, FileText, Search } from 'lucide-react';
import { api, errorText } from './api';
import { Badge } from './BlogBadge';
import BlogEditor, { autosaveKey, type Editing } from './BlogEditor';
import type { Notice } from './SaveBar';
import { Button, Empty, Input, Loading, Note, PageHeader, Select } from './ui';

interface Post {
  slug: string;
  title: string;
  date: string;
  tags: string[];
  isPublished: boolean;
}

export default function BlogSection({
  onDirty,
  compose,
  onComposed,
}: {
  onDirty: (dirty: boolean) => void;
  /** Open a new post straight away (the overview's quick action). */
  compose?: boolean;
  onComposed?: () => void;
}) {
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

  useEffect(() => {
    if (!compose) return;
    create();
    onComposed?.();
  }, [compose, onComposed]);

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
      <PageHeader title="Blog posts" description={posts ? `${posts.length} post${posts.length === 1 ? '' : 's'}` : undefined}>
        <Button onClick={create}>
          <FilePlus2 size={16} aria-hidden="true" /> New post
        </Button>
      </PageHeader>
      <div className="mb-3 flex flex-wrap gap-2">
        <div className="relative min-w-0 flex-1 basis-full sm:basis-48">
          <Search size={16} aria-hidden="true" className="a-muted pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" />
          <Input
            type="search"
            aria-label="Search posts"
            placeholder="Search title, slug or tag"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="!pl-10"
          />
        </div>
        <Select aria-label="Filter by status" value={filter} onChange={(e) => setFilter(e.target.value)} wrapperClassName="grow sm:grow-0 sm:w-44">
          <option value="all">All posts</option>
          <option value="published">Published</option>
          <option value="draft">Drafts</option>
        </Select>
      </div>
      {notice && (
        <Note tone={notice.ok ? 'ok' : 'bad'} className="mb-3">
          {notice.text}
        </Note>
      )}
      {unsavedNew && (
        <Note tone="warn" className="mb-3">
          You have an unsaved new post on this device. Open “New post” to restore it.
        </Note>
      )}
      {posts === null && !notice && <Loading />}
      {shown?.length === 0 && (
        <Empty icon={FileText} title="No posts match.">
          Try another search or filter.
        </Empty>
      )}
      {!!shown?.length && (
        <ul className="a-card divide-y divide-[var(--a-line)] overflow-hidden">
          {shown.map((post) => (
            <li key={post.slug}>
              <button
                type="button"
                disabled={busy}
                onClick={() => open(post.slug)}
                className="flex w-full items-center gap-3 p-4 text-left hover:bg-[var(--a-hover)] disabled:opacity-60"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{post.title}</span>
                  <span className="a-muted mt-0.5 block truncate text-xs">
                    {[post.date, `/blogs/${post.slug}`, post.tags?.join(', ')].filter(Boolean).join(' · ')}
                  </span>
                </span>
                <Badge published={post.isPublished} />
                <ChevronRight size={16} aria-hidden="true" className="a-muted hidden shrink-0 sm:block" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
