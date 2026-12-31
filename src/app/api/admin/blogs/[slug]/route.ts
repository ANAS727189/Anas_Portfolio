import { parseBlog, serializeBlog, validateBlog } from '@/lib/admin/blog';
import { adminRoute, HttpError, json, readJson, readSha } from '@/lib/admin/http';
import { BLOG_SLUG } from '@/lib/admin/schema';
import { BLOG_DIR, getStore } from '@/lib/admin/store';

type Context = { params: Promise<{ slug: string }> };

const target = async (context: Context) => {
  const { slug } = await context.params;
  if (slug.length > 80 || !BLOG_SLUG.test(slug)) throw new HttpError(404, 'No such post.');
  return { slug, file: `${BLOG_DIR}/${slug}.mdx` };
};

export const GET = adminRoute<Context>(async (_request, config, context) => {
  const { file } = await target(context);
  const stored = await getStore(config).read(file);
  if (!stored) throw new HttpError(404, 'No such post.');
  return json({ data: parseBlog(stored.content), sha: stored.sha });
});

export const PUT = adminRoute<Context>(async (request, config, context) => {
  const { slug, file } = await target(context);
  const body = await readJson(request, 1_000_000);
  const post = await validateBlog(body.data);
  const store = getStore(config);
  const content = Buffer.from(serializeBlog(post), 'utf8');
  const sha = await store.write(file, content, readSha(body.sha), `admin: update blog ${slug}`);
  return json({ data: post, sha, storage: store.kind });
});

export const DELETE = adminRoute<Context>(async (request, config, context) => {
  const { slug, file } = await target(context);
  const body = await readJson(request, 4096);
  const store = getStore(config);
  await store.remove(file, readSha(body.sha), `admin: delete blog ${slug}`);
  return json({ storage: store.kind });
});
