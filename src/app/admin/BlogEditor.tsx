'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ImageUp, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BLOG_SLUG, blogSchema, validate } from '@/lib/admin/schema';
import { api, errorText } from './api';
import { Badge } from './BlogBadge';
import BlogPreview from './BlogPreview';
import BlogToolbar, { bullet, heading, link, numbered } from './BlogToolbar';
import { previews, uploadImage } from './FieldEditor';
import { insertBlock, smartKey, wrap } from './markdownEdit';
import type { Notice } from './SaveBar';
import TagInput from './TagInput';

/** sha is empty for a post that has not been created yet. */
export interface Editing {
  slug: string;
  sha: string;
  data: any;
}

type Mode = 'write' | 'split' | 'preview';

export const autosaveKey = (slug: string) => `blog-autosave:${slug || '(new)'}`;

const snapshot = (slug: string, data: any) => JSON.stringify([slug, data]);

const slugify = (title: string) =>
  title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 80)
    .replace(/^-+|-+$/g, '');

function readAutosave(initial: Editing): (Editing & { savedAt: number }) | null {
  try {
    const saved = JSON.parse(window.localStorage.getItem(autosaveKey(initial.slug)) ?? 'null');
    if (!saved?.data || snapshot(saved.slug, saved.data) === snapshot(initial.slug, initial.data)) return null;
    return saved;
  } catch {
    return null;
  }
}

function writeAutosave(key: string, editing: Editing) {
  try {
    window.localStorage.setItem(key, JSON.stringify({ ...editing, savedAt: Date.now() }));
    return true;
  } catch {
    return false; // storage full or blocked
  }
}

const clearAutosave = (slug: string) => {
  try {
    window.localStorage.removeItem(autosaveKey(slug));
  } catch {}
};

const field =
  'w-full rounded-md border border-gray-300 bg-transparent px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700';

export default function BlogEditor({
  initial,
  onDirty,
  onClose,
}: {
  initial: Editing;
  onDirty: (dirty: boolean) => void;
  onClose: (message?: string) => void;
}) {
  const [editing, setEditing] = useState<Editing>(initial);
  const [baseline, setBaseline] = useState(() => snapshot(initial.slug, initial.data));
  const [recovered, setRecovered] = useState(() => readAutosave(initial));
  const [autosavedAt, setAutosavedAt] = useState('');
  const [mode, setMode] = useState<Mode>(() => (window.matchMedia('(min-width: 1280px)').matches ? 'split' : 'write'));
  const [slugTouched, setSlugTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploads, setUploads] = useState(0);
  const [notice, setNotice] = useState<Notice | null>(null);
  const body = useRef<HTMLTextAreaElement>(null);
  const imagePicker = useRef<HTMLInputElement>(null);
  const uploadCount = useRef(0);

  const { data, slug, sha } = editing;
  const isNew = !sha;
  // The stored slug decides the autosave key; a new post keeps one key while its slug changes.
  const key = autosaveKey(isNew ? '' : slug);
  const dirty = snapshot(slug, data) !== baseline;

  const set = useCallback(
    (patch: object) => setEditing((current) => ({ ...current, data: { ...current.data, ...patch } })),
    []
  );

  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  // While an older copy waits to be restored or discarded, do not overwrite it.
  useEffect(() => {
    if (!dirty || recovered) return;
    const flush = () => {
      if (writeAutosave(key, editing)) setAutosavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    };
    const timer = window.setTimeout(flush, 800);
    window.addEventListener('pagehide', flush);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pagehide', flush);
    };
  }, [editing, dirty, recovered, key]);

  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  const save = async (publish: boolean) => {
    if (busy) return;
    if (uploads) return setNotice({ ok: false, text: 'Wait for the image upload to finish.' });
    setBusy(true);
    setNotice(null);
    try {
      const next = { ...data, isPublished: publish };
      validate(blogSchema, next);
      if (isNew && !BLOG_SLUG.test(slug)) throw new Error('The URL slug may use lowercase letters, numbers and single hyphens.');
      const result = isNew
        ? await api('blogs', 'POST', { slug, data: next })
        : await api(`blogs/${slug}`, 'PUT', { data: next, sha });
      const saved = { ...result.data, image: result.data.image ?? '' };
      clearAutosave(isNew ? '' : slug);
      setRecovered(null);
      setAutosavedAt('');
      setEditing({ slug, sha: result.sha, data: saved });
      setBaseline(snapshot(slug, saved));
      const what = publish ? 'Published' : data.isPublished ? 'Unpublished' : 'Draft saved';
      setNotice({
        ok: true,
        text:
          result.storage === 'github'
            ? `${what}: committed to GitHub. The site updates after Vercel redeploys, usually in a minute or two.`
            : `${what} to your local files (development mode, nothing committed).`,
      });
    } catch (error) {
      setNotice({ ok: false, text: errorText(error) });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete "${data.title || slug}" permanently? This removes the post file from the site.`)) return;
    setBusy(true);
    setNotice(null);
    try {
      const result = await api(`blogs/${slug}`, 'DELETE', { sha });
      clearAutosave(slug);
      onClose(
        result.storage === 'github'
          ? 'Deleted: committed to GitHub. It leaves the site after Vercel redeploys.'
          : 'Deleted from your local files.'
      );
    } catch (error) {
      setNotice({ ok: false, text: errorText(error) });
      setBusy(false);
    }
  };

  const close = () => {
    if (dirty) {
      const kept = !recovered && writeAutosave(key, editing);
      const question = kept
        ? 'Leave the editor? Your changes are kept on this device but not saved to the site.'
        : 'Leave the editor and lose your unsaved changes?';
      if (!window.confirm(question)) return;
    }
    onClose();
  };

  /** Puts a placeholder at the cursor, then swaps in the uploaded path. */
  const addImages = async (files: File[]) => {
    for (const file of files.filter((f) => f.type.startsWith('image/'))) {
      const el = body.current;
      if (!el) return;
      const token = `![Uploading image ${++uploadCount.current}…]()`;
      insertBlock(el, token);
      setUploads((n) => n + 1);
      const swap = (text: string) =>
        setEditing((current) => ({ ...current, data: { ...current.data, body: current.data.body.replace(token, () => text) } }));
      try {
        const path = await uploadImage(file);
        const alt = file.name.replace(/\.[^.]*$/, '').replace(/[[\]<>{}]/g, '') || 'image';
        swap(`![${alt}](${path})`);
      } catch (error) {
        swap('');
        setNotice({ ok: false, text: errorText(error) });
      } finally {
        setUploads((n) => n - 1);
      }
    }
  };

  const uploadCover = async (file?: File) => {
    if (!file) return;
    setUploads((n) => n + 1);
    try {
      set({ image: await uploadImage(file) });
    } catch (error) {
      setNotice({ ok: false, text: errorText(error) });
    } finally {
      setUploads((n) => n - 1);
    }
  };

  // Save and preview work from anywhere in the editor.
  const onShortcut = (e: React.KeyboardEvent) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key === 's') {
      e.preventDefault();
      if (dirty) save(data.isPublished);
    } else if (key === 'p' && !e.shiftKey) {
      e.preventDefault();
      setMode((m) => (m === 'preview' ? 'write' : 'preview'));
    }
  };

  const onBodyKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    const mod = e.ctrlKey || e.metaKey;
    const run = (fn: () => void) => {
      e.preventDefault();
      fn();
    };
    if (e.nativeEvent.isComposing || busy) return;
    if (!mod && !e.altKey && !e.shiftKey) {
      if ((e.key === 'Enter' || e.key === 'Tab') && smartKey(el, e.key)) e.preventDefault();
      return;
    }
    if (!mod) return;
    if (e.altKey) {
      if (e.code === 'Digit2') run(() => heading(el, 2));
      if (e.code === 'Digit3') run(() => heading(el, 3));
      return;
    }
    const k = e.key.toLowerCase();
    if (e.shiftKey) {
      if (k === 'x') run(() => wrap(el, '~~', '~~', 'struck text'));
      else if (e.code === 'Digit7') run(() => numbered(el));
      else if (e.code === 'Digit8') run(() => bullet(el));
      return;
    }
    if (k === 'b') run(() => wrap(el, '**', '**', 'bold text'));
    else if (k === 'i') run(() => wrap(el, '_', '_', 'italic text'));
    else if (k === 'e') run(() => wrap(el, '`', '`', 'code'));
    else if (k === 'k') run(() => link(el));
  };

  const words = data.body.replace(/<\/?[A-Za-z][^>]*>/g, ' ').match(/[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
  const minutes = Math.max(1, Math.ceil(words / 200));
  const cover: string = data.image;

  return (
    <div role="dialog" aria-modal="true" aria-label="Post editor" onKeyDown={onShortcut} className="fixed inset-0 z-[90] flex flex-col bg-white text-black dark:bg-black dark:text-white">
      <header className="flex shrink-0 flex-wrap items-center gap-2 border-b border-gray-200 px-3 py-2 dark:border-gray-800">
        <Button variant="ghost" size="sm" onClick={close}>
          <ArrowLeft size={16} aria-hidden="true" /> Posts
        </Button>
        <Badge published={data.isPublished} />
        <span className="hidden text-xs text-gray-500 sm:inline">{uploads ? 'Uploading…' : dirty ? 'Unsaved changes' : isNew ? 'New post' : 'Saved'}</span>
        <div className="ml-auto flex rounded-lg border border-gray-200 p-0.5 dark:border-gray-800" role="group" aria-label="View">
          {(['write', 'split', 'preview'] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={`rounded-md px-3 py-1 text-xs font-semibold capitalize ${m === 'split' ? 'hidden md:block' : ''} ${
                mode === m ? 'bg-gray-100 dark:bg-gray-800' : 'text-gray-500'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="flex w-full justify-end gap-2 sm:w-auto">
          {!isNew && (
            <Button variant="ghost" size="sm" onClick={remove} disabled={busy} aria-label="Delete post" className="text-rose-600 dark:text-rose-400">
              <Trash2 size={16} />
            </Button>
          )}
          <Button variant="outline" size="sm" disabled={busy} onClick={() => save(false)}>
            {data.isPublished ? 'Unpublish' : 'Save draft'}
          </Button>
          <Button size="sm" disabled={busy || (data.isPublished && !dirty)} onClick={() => save(true)}>
            {busy ? 'Working…' : data.isPublished ? 'Update' : 'Publish'}
          </Button>
        </div>
      </header>

      {recovered && (
        <div role="alert" className="flex shrink-0 flex-wrap items-center gap-2 border-b border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          <span>
            Unsaved changes from {new Date(recovered.savedAt).toLocaleString()} were found.
            {recovered.sha !== sha && ' The saved post has changed since then.'}
          </span>
          <Button
            size="sm"
            onClick={() => {
              setEditing({ slug: isNew ? recovered.slug : slug, sha, data: recovered.data });
              setSlugTouched(true);
              setRecovered(null);
            }}
          >
            Restore
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              clearAutosave(isNew ? '' : slug);
              setRecovered(null);
            }}
          >
            Discard
          </Button>
        </div>
      )}
      {notice && (
        <p role={notice.ok ? 'status' : 'alert'} className={`shrink-0 border-b border-gray-200 px-4 py-2 text-sm dark:border-gray-800 ${notice.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
          {notice.text}
        </p>
      )}
      {mode !== 'preview' && <BlogToolbar target={() => (busy ? null : body.current)} onImage={() => imagePicker.current?.click()} />}
      <input
        ref={imagePicker}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          addImages(Array.from(e.target.files ?? []));
          e.target.value = '';
        }}
      />

      <div className={`grid min-h-0 flex-1 grid-cols-1 ${mode === 'split' ? 'md:grid-cols-2' : ''}`}>
        {mode !== 'preview' && (
          <div className="min-h-0 overflow-y-auto">
            <div className="mx-auto flex max-w-3xl flex-col gap-3 px-4 py-6">
              <textarea
                aria-label="Title"
                rows={1}
                maxLength={160}
                readOnly={busy}
                placeholder="Post title"
                value={data.title}
                onChange={(e) => {
                  const title = e.target.value.replace(/\n/g, ' ');
                  setEditing((c) => ({
                    ...c,
                    slug: !c.sha && !slugTouched ? slugify(title) : c.slug,
                    data: { ...c.data, title },
                  }));
                }}
                className="w-full resize-none bg-transparent text-3xl font-bold leading-tight outline-none [field-sizing:content] placeholder:text-gray-400 dark:placeholder:text-gray-600"
              />
              <textarea
                aria-label="Description"
                rows={2}
                maxLength={400}
                readOnly={busy}
                placeholder="A short description, shown on the blog cards and in search results"
                value={data.description}
                onChange={(e) => set({ description: e.target.value })}
                className="w-full resize-none bg-transparent text-gray-600 outline-none [field-sizing:content] placeholder:text-gray-400 dark:text-gray-400 dark:placeholder:text-gray-600"
              />

              <details open={isNew} className="rounded-xl border border-gray-200 dark:border-gray-800">
                <summary className="cursor-pointer px-4 py-2.5 text-sm font-semibold">Post settings</summary>
                <fieldset disabled={busy} className="grid min-w-0 gap-3 border-t border-gray-200 p-4 dark:border-gray-800 sm:grid-cols-2">
                  <label className="text-xs font-medium text-gray-500 sm:col-span-2">
                    URL slug
                    <input
                      className={`${field} mt-1 font-mono text-black read-only:opacity-60 dark:text-white`}
                      value={slug}
                      maxLength={80}
                      readOnly={!isNew}
                      placeholder="my-first-post"
                      onChange={(e) => {
                        setSlugTouched(true);
                        setEditing({ ...editing, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-') });
                      }}
                    />
                    <span className="mt-1 block font-normal">
                      /blogs/{slug || '…'}
                      {!isNew && ' · fixed once saved'}
                    </span>
                  </label>
                  <label className="text-xs font-medium text-gray-500">
                    Date
                    <input type="date" className={`${field} mt-1 text-black dark:text-white dark:[color-scheme:dark]`} value={data.date} onChange={(e) => set({ date: e.target.value })} />
                  </label>
                  <label className="text-xs font-medium text-gray-500">
                    Author
                    <input className={`${field} mt-1 text-black dark:text-white`} maxLength={60} value={data.author} onChange={(e) => set({ author: e.target.value })} />
                  </label>
                  <div className="sm:col-span-2">
                    <label htmlFor="post-tags" className="mb-1 block text-xs font-medium text-gray-500">Tags</label>
                    <TagInput id="post-tags" tags={data.tags} onChange={(tags) => set({ tags })} />
                  </div>
                  <div className="sm:col-span-2">
                    <p className="mb-1 text-xs font-medium text-gray-500">Cover image (optional)</p>
                    {cover && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={previews.get(cover) ?? cover} alt="Cover preview" className="mb-2 h-40 w-full rounded-lg object-cover" />
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-gray-300 px-3 text-sm focus-within:ring-2 focus-within:ring-blue-500 dark:border-gray-700">
                        <ImageUp size={16} aria-hidden="true" /> {cover ? 'Replace' : 'Upload'}
                        <input
                          type="file"
                          aria-label="Upload cover image"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          className="sr-only"
                          onChange={(e) => {
                            uploadCover(e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <input aria-label="Cover image path or URL" placeholder="or a path like /react-tut.webp" className={`${field} min-w-0 flex-1 basis-40`} value={cover} onChange={(e) => set({ image: e.target.value })} />
                      {cover && (
                        <Button type="button" variant="ghost" size="sm" onClick={() => set({ image: '' })}>
                          Remove
                        </Button>
                      )}
                    </div>
                  </div>
                </fieldset>
              </details>

              {/* The hidden copy sizes the grid cell, so the textarea grows without scroll jumps. */}
              <div className="grid min-h-[50vh] font-mono text-sm leading-7">
                <div aria-hidden="true" className="invisible whitespace-pre-wrap break-words [grid-area:1/1]">
                  {data.body + ' '}
                </div>
                <textarea
                  ref={body}
                  aria-label="Body (Markdown)"
                  readOnly={busy}
                  maxLength={200_000}
                  placeholder="Write in Markdown. Paste or drop images straight in."
                  value={data.body}
                  onChange={(e) => set({ body: e.target.value })}
                  onKeyDown={onBodyKey}
                  onPaste={(e) => {
                    const files = Array.from(e.clipboardData.files).filter((f) => f.type.startsWith('image/'));
                    if (!files.length) return;
                    e.preventDefault();
                    addImages(files);
                  }}
                  onDragOver={(e) => e.dataTransfer.types.includes('Files') && e.preventDefault()}
                  onDrop={(e) => {
                    if (!e.dataTransfer.files.length) return;
                    e.preventDefault();
                    addImages(Array.from(e.dataTransfer.files));
                  }}
                  className="resize-none overflow-hidden break-words bg-transparent outline-none [grid-area:1/1] placeholder:text-gray-400 dark:placeholder:text-gray-600"
                />
              </div>
            </div>
          </div>
        )}
        {mode !== 'write' && (
          <div aria-label="Preview" className={`min-h-0 overflow-y-auto ${mode === 'split' ? 'hidden border-l border-gray-200 dark:border-gray-800 md:block' : ''}`}>
            <BlogPreview data={data} />
          </div>
        )}
      </div>

      <footer className="flex shrink-0 flex-wrap justify-between gap-x-4 border-t border-gray-200 px-4 py-1.5 text-xs text-gray-500 dark:border-gray-800">
        <span>
          {words} {words === 1 ? 'word' : 'words'} · {minutes} min read
        </span>
        <span>{dirty && autosavedAt ? `Autosaved on this device at ${autosavedAt}` : 'Ctrl+S save · Ctrl+P preview'}</span>
      </footer>
    </div>
  );
}
