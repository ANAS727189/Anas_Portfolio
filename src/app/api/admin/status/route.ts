import { adminRoute, json } from '@/lib/admin/http';
import { getHistory, getStatus } from '@/lib/status';

export const GET = adminRoute(async (request) => {
  const fresh = new URL(request.url).searchParams.has('fresh');
  const [{ services, checkedAt }, history] = await Promise.all([getStatus(fresh), getHistory(fresh)]);
  return json({ services, checkedAt, history });
});
