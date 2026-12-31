import 'server-only';
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { AdminConfig } from './config';

export class StoreError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// The only files the admin can ever read, write or delete.
const ALLOWED = [
  /^src\/data\/content\/(?:projects|experience|skills|open-source|achievements|site|seo)\.json$/,
  /^src\/data\/blogs\/[a-z0-9]+(?:-[a-z0-9]+)*\.mdx$/,
  /^public\/uploads\/[a-z0-9]+(?:-[a-z0-9]+)*\.(?:png|jpg|webp|gif)$/,
];
export const BLOG_DIR = 'src/data/blogs';

export function assertAllowedPath(file: string): string {
  if (!ALLOWED.some((pattern) => pattern.test(file))) throw new StoreError(400, 'That path is not editable.');
  return file;
}

const conflict = () =>
  new StoreError(409, 'This file changed since you opened it. Copy anything you need, then reload to get the latest.');

export interface StoredFile {
  content: string;
  sha: string;
}

export interface Store {
  kind: 'github' | 'local';
  read(file: string): Promise<StoredFile | null>;
  listBlogs(): Promise<string[]>;
  /** Pass sha to replace a file, or null to create one that must not exist. */
  write(file: string, content: Buffer, sha: string | null, message: string): Promise<string>;
  remove(file: string, sha: string, message: string): Promise<void>;
}

function githubStore({ token, repo, branch }: { token: string; repo: string; branch: string }): Store {
  const api = async (url: string, init?: { method: string; body: unknown }) => {
    const response = await fetch(`https://api.github.com/repos/${repo}/${url}`, {
      method: init?.method ?? 'GET',
      body: init ? JSON.stringify(init.body) : undefined,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'portfolio-admin',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    }).catch(() => {
      throw new StoreError(502, 'Could not reach GitHub. Try again.');
    });
    if (response.ok || response.status === 404 || response.status === 409 || response.status === 422) return response;
    console.error(`GitHub ${response.status} on ${init?.method ?? 'GET'} ${url.split('?')[0]}`);
    throw new StoreError(
      502,
      response.status === 429 || response.headers?.get('x-ratelimit-remaining') === '0' ||
        (response.status === 403 && response.headers?.has('retry-after'))
        ? 'GitHub rate limit reached. Wait a while, then try again.'
        : response.status === 401 || response.status === 403
        ? 'GitHub refused the token. Check GITHUB_ADMIN_TOKEN, its expiry and its Contents permission.'
        : `GitHub returned an error (${response.status}).`
    );
  };
  const contents = (file: string) => `contents/${file}?ref=${encodeURIComponent(branch)}`;
  const writeFailed = (status: number) => {
    if (status === 409 || status === 422) return conflict();
    return new StoreError(502, 'GitHub could not find the repository or branch. Check GITHUB_REPO and GITHUB_BRANCH.');
  };

  return {
    kind: 'github',
    async read(file) {
      const response = await api(contents(assertAllowedPath(file)));
      if (response.status === 404) return null;
      if (!response.ok) throw new StoreError(502, 'GitHub could not read that file.');
      const data = await response.json();
      let encoded: string = data.content;
      if (data.encoding !== 'base64') {
        // Files over 1 MB come back empty from the contents API.
        const blob = await api(`git/blobs/${data.sha}`);
        encoded = (await blob.json()).content;
      }
      return { content: Buffer.from(encoded, 'base64').toString('utf8'), sha: data.sha };
    },
    async listBlogs() {
      const response = await api(contents(BLOG_DIR));
      if (!response.ok) throw new StoreError(502, 'GitHub could not list the blog posts. Check GITHUB_REPO and GITHUB_BRANCH.');
      const entries: { name: string; type: string }[] = await response.json();
      return entries.filter((e) => e.type === 'file' && e.name.endsWith('.mdx')).map((e) => e.name);
    },
    async write(file, content, sha, message) {
      const response = await api(`contents/${assertAllowedPath(file)}`, {
        method: 'PUT',
        body: { message, branch, content: content.toString('base64'), ...(sha ? { sha } : {}) },
      });
      if (!response.ok) throw writeFailed(response.status);
      return (await response.json()).content.sha;
    },
    async remove(file, sha, message) {
      const response = await api(`contents/${assertAllowedPath(file)}`, {
        method: 'DELETE',
        body: { message, branch, sha },
      });
      if (!response.ok) throw writeFailed(response.status);
    },
  };
}

/** Development only: edits the working copy, with the same conflict rules. */
function localStore(): Store {
  if (process.env.NODE_ENV !== 'development') throw new StoreError(503, 'Saving is not configured.');
  const root = () => process.cwd();
  const resolve = (file: string) => path.join(/* turbopackIgnore: true */ root(), assertAllowedPath(file));
  // Same id git (and GitHub) would give the blob.
  const blobSha = (data: Buffer) => createHash('sha1').update(`blob ${data.length}\0`).update(data).digest('hex');
  const load = async (file: string) => {
    try {
      return await fs.readFile(resolve(file));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw error;
    }
  };

  return {
    kind: 'local',
    async read(file) {
      const data = await load(file);
      return data && { content: data.toString('utf8'), sha: blobSha(data) };
    },
    async listBlogs() {
      const names = await fs.readdir(path.join(/* turbopackIgnore: true */ root(), BLOG_DIR));
      return names.filter((name) => name.endsWith('.mdx'));
    },
    async write(file, content, sha) {
      const current = await load(file);
      if (sha === null ? current : !current || blobSha(current) !== sha) throw conflict();
      await fs.mkdir(path.dirname(resolve(file)), { recursive: true });
      await fs.writeFile(resolve(file), content, { flag: sha === null ? 'wx' : 'w' });
      return blobSha(content);
    },
    async remove(file, sha) {
      const current = await load(file);
      if (!current || blobSha(current) !== sha) throw conflict();
      await fs.unlink(resolve(file));
    },
  };
}

export const getStore = (config: AdminConfig): Store =>
  config.storage.kind === 'github' ? githubStore(config.storage) : localStore();
