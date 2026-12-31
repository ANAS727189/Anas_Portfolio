import { clearLoginAttempts, passwordMatches, setSessionCookie, takeLoginAttempt } from '@/lib/admin/auth';
import { getAdminConfig } from '@/lib/admin/config';
import { assertSameOrigin, errorResponse, HttpError, json, readJson } from '@/lib/admin/http';

export async function POST(request: Request) {
  try {
    const result = getAdminConfig();
    if (!('config' in result)) throw new HttpError(503, 'The admin is not set up on this deployment.');
    assertSameOrigin(request);

    // Vercel sets these itself; elsewhere the shared limit still applies.
    const client =
      request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown';
    const wait = takeLoginAttempt(client);
    if (wait) {
      return json({ error: `Too many attempts. Try again in ${Math.ceil(wait / 60)} minutes.` }, 429, {
        'Retry-After': String(wait),
      });
    }

    const { password } = await readJson(request, 4096);
    if (typeof password !== 'string' || !passwordMatches(result.config, password)) {
      await new Promise((resolve) => setTimeout(resolve, 750));
      throw new HttpError(401, 'Wrong password.');
    }

    clearLoginAttempts(client);
    await setSessionCookie(result.config);
    return json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
