import { adminRoute, json } from '@/lib/admin/http';
import { getHistory, getStatus } from '@/lib/status';

export const GET = adminRoute(async () => {
  const [{ services, checkedAt }, history] = await Promise.all([getStatus(), getHistory()]);
  return json({ services, checkedAt, history });
});
