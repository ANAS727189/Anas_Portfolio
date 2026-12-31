'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BLOG_SLUG, blogSchema, validate } from '@/lib/admin/schema';
import { api, errorText, savedMessage } from './api';
import FieldEditor, { emptyValue } from './FieldEditor';
import SaveBar, { type Notice } from './SaveBar';

interface Post {
  slug: string;
  title: string;
  date: string;
  isPublished: boolean;
}

/** sha is empty for a post that has not been created yet. */
interface Editing {
  slug: string;
  sha: string;
  data: any;
}

export default function BlogSection({ onDirty }: { onDirty: (dirty: boolean) => void }) {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [baseline, setBaseline] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const dirty = !!editing && JSON.stringify([editing.slug, editing.data]) !== baseline;

  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setNotice(null);
    try {
      await task();
    } catch (error) {
      setNotice({ ok: false, text: errorText(error) });
    } finally {
      setBusy(false);
    }
  };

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

  const show = (next: Editing) => {
    setEditing(next);
    setBaseline(JSON.stringify([next.slug, next.data]));
  };

  const open = (slug: string) =>
    run(async () => {
      const result = await api(`blogs/${slug}`);
      show({ slug, sha: result.sha, data: result.data });
    });

  const create = () => {
    setNotice(null);
    const data = emptyValue(blogSchema) as any;
    data.date = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local time
    data.author = 'Anas';
    show({ slug: '', sha: '', data });
  };

  const close = () => {
    if (dirty && !window.confirm('Discard your unsaved changes?')) return;
    setEditing(null);
    setNotice(null);
    loadList();
  };

  if (!editing) {
    return (
      <div>
        <h2 className="mb-4 text-xl font-semibold">Blog posts</h2>
        <Button onClick={create} className="mb-3">
          New post
        </Button>
        {notice && (
          <p role={notice.ok ? 'status' : 'alert'} className={`mb-3 text-sm ${notice.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
            {notice.text}
          </p>
        )}
        {posts === null && <p role="status" className="text-sm text-gray-500">Loading…</p>}
        <ul className="space-y-2">
          {posts?.map((post) => (
            <li key={post.slug}>
              <button
                type="button"
                disabled={busy}
                onClick={() => open(post.slug)}
                className="flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border border-gray-200 p-4 text-left hover:border-blue-500 dark:border-gray-800"
              >
                <span className="font-medium">{post.title}</span>
                <span className="text-xs text-gray-500">
                  {post.isPublished ? post.date : `Draft · ${post.date}`}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const isNew = !editing.sha;

  const save = () =>
    run(async () => {
      validate(blogSchema, editing.data);
      if (isNew && !BLOG_SLUG.test(editing.slug)) {
        throw new Error('The URL slug may use lowercase letters, numbers and single hyphens.');
      }
      const result = isNew
        ? await api('blogs', 'POST', { slug: editing.slug, data: editing.data })
        : await api(`blogs/${editing.slug}`, 'PUT', { data: editing.data, sha: editing.sha });
      show({ slug: editing.slug, sha: result.sha, data: result.data });
      setNotice({ ok: true, text: savedMessage(result.storage) });
    });

  const remove = () => {
    if (!window.confirm(`Delete "${editing.slug}"? This removes the file from the site.`)) return;
    run(async () => {
      const result = await api(`blogs/${editing.slug}`, 'DELETE', { sha: editing.sha });
      setEditing(null);
      setNotice({ ok: true, text: savedMessage(result.storage) });
      await loadList();
    });
  };

  return (
    <div>
      <button type="button" onClick={close} className="mb-3 text-sm text-blue-600 dark:text-blue-400">
        ← All posts
      </button>
      <h2 className="mb-4 break-words text-xl font-semibold">{isNew ? 'New post' : `/blogs/${editing.slug}`}</h2>
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        {isNew && (
          <label className="block text-sm font-medium">
            URL slug
            <Input
              className="mt-1.5 border-gray-300 dark:border-gray-700"
              value={editing.slug}
              maxLength={80}
              placeholder="my-first-post"
              onChange={(e) => setEditing({ ...editing, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
            />
            <span className="mt-1 block text-xs font-normal text-gray-500">The address of the post. It cannot be changed later.</span>
          </label>
        )}
        <p className="text-xs text-gray-500">
          Markdown, plus <code>{'<Callout type="info|tip|best-practice">'}</code> and <code>{'<CodeBlock language="go">'}</code>{' '}
          around a ``` block. Drafts are hidden on the site but still visible in the GitHub repository if it is public.
        </p>
        <FieldEditor field={blogSchema} value={editing.data} onChange={(data) => setEditing({ ...editing, data })} bare />
      </fieldset>
      <SaveBar dirty={dirty} busy={busy} notice={notice} onSave={save}>
        {!isNew && (
          <Button variant="outline" onClick={remove} disabled={busy} className="text-rose-600 dark:text-rose-400">
            Delete
          </Button>
        )}
      </SaveBar>
    </div>
  );
}
