import { adminRoute, json, readJson } from '@/lib/admin/http';
import { getStore } from '@/lib/admin/store';
import { prepareUpload } from '@/lib/admin/upload';

export const POST = adminRoute(async (request, config) => {
  const body = await readJson(request, 4_400_000);
  const { file, data } = prepareUpload(body.name, body.data);
  const store = getStore(config);
  await store.write(file, data, null, `admin: upload ${file.split('/').pop()}`);
  return json({ path: file.slice('public'.length), storage: store.kind }, 201);
});
