import { clearSessionCookie } from '@/lib/admin/auth';
import { adminRoute, json } from '@/lib/admin/http';

export const POST = adminRoute(async () => {
  await clearSessionCookie();
  return json({ ok: true });
});
