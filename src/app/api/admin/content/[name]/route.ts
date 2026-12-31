import { adminRoute, HttpError, json, readJson, readSha } from '@/lib/admin/http';
import { isContentName, validateContent } from '@/lib/admin/schema';
import { getStore } from '@/lib/admin/store';

type Context = { params: Promise<{ name: string }> };

const target = async (context: Context) => {
  const { name } = await context.params;
  if (!isContentName(name)) throw new HttpError(404, 'No such section.');
  return { name, file: `src/data/content/${name}.json` };
};

export const GET = adminRoute<Context>(async (_request, config, context) => {
  const { file } = await target(context);
  const stored = await getStore(config).read(file);
  if (!stored) throw new HttpError(404, `${file} does not exist on the branch yet. Push the content files first.`);
  return json({ data: JSON.parse(stored.content), sha: stored.sha });
});

export const PUT = adminRoute<Context>(async (request, config, context) => {
  const { name, file } = await target(context);
  const body = await readJson(request, 1_000_000);
  const data = validateContent(name, body.data);
  const content = Buffer.from(`${JSON.stringify(data, null, 2)}\n`, 'utf8');
  const store = getStore(config);
  const sha = await store.write(file, content, readSha(body.sha), `admin: update ${name}`);
  return json({ data, sha, storage: store.kind });
});
