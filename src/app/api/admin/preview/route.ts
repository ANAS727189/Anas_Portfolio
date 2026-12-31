import { compileBlogBody } from '@/lib/admin/blog';
import { adminRoute, HttpError, json, readJson } from '@/lib/admin/http';

/** Compiles an unsaved body for the editor preview. Same safety check as saving. */
export const POST = adminRoute(async (request) => {
  const { body } = await readJson(request, 1_000_000);
  if (typeof body !== 'string' || body.length > 200_000) throw new HttpError(422, 'Body: too long to preview.');
  return json({ source: await compileBlogBody(body.replace(/\r\n?/g, '\n')) });
});
