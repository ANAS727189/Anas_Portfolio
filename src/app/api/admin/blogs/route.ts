import { parseBlog, serializeBlog, validateBlog } from '@/lib/admin/blog';
import { adminRoute, HttpError, json, readJson } from '@/lib/admin/http';
import { BLOG_SLUG } from '@/lib/admin/schema';
import { BLOG_DIR, getStore } from '@/lib/admin/store';

export const GET = adminRoute(async (_request, config) => {
  const store = getStore(config);
  const names = await store.listBlogs();
  const posts = await Promise.all(
    names
      .filter((name) => BLOG_SLUG.test(name.slice(0, -4)))
      .map(async (name) => {
        const slug = name.slice(0, -4);
        try {
          const stored = await store.read(`${BLOG_DIR}/${name}`);
          const { title, date, isPublished, tags } = parseBlog(stored!.content);
          return { slug, title, date, isPublished, tags };
        } catch {
          return { slug, title: `${slug} (could not be read)`, date: '', isPublished: false, tags: [] };
        }
      })
  );
  posts.sort((a, b) => b.date.localeCompare(a.date));
  return json({ posts });
});

export const POST = adminRoute(async (request, config) => {
  const body = await readJson(request, 1_000_000);
  const slug = body.slug;
  if (typeof slug !== 'string' || slug.length > 80 || !BLOG_SLUG.test(slug)) {
    throw new HttpError(422, 'The URL slug may use lowercase letters, numbers and single hyphens.');
  }
  const post = await validateBlog(body.data);
  const store = getStore(config);
  const file = `${BLOG_DIR}/${slug}.mdx`;
  if (await store.read(file)) throw new HttpError(409, 'A post with that slug already exists.');
  const sha = await store.write(file, Buffer.from(serializeBlog(post), 'utf8'), null, `admin: add blog ${slug}`);
  return json({ data: post, sha, storage: store.kind }, 201);
});
