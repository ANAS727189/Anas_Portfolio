import 'server-only';
import { isSignedIn } from './auth';
import { getAdminConfig, type AdminConfig } from './config';
import { ValidationError } from './schema';
import { StoreError } from './store';

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

/** Writes must come from this site's own pages. */
export function assertSameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  const site = request.headers.get('sec-fetch-site');
  let originHost = '';
  try {
    originHost = origin ? new URL(origin).host : '';
  } catch {}
  if (!host || originHost !== host || (site && site !== 'same-origin')) {
    throw new HttpError(403, 'Request blocked: it did not come from this site.');
  }
}

/** Reads a JSON body, refusing anything larger than maxBytes. */
export async function readJson(request: Request, maxBytes: number): Promise<Record<string, unknown>> {
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    throw new HttpError(415, 'Send JSON.');
  }
  const tooLarge = new HttpError(413, 'That is too large to save.');
  if (Number(request.headers.get('content-length') ?? 0) > maxBytes) throw tooLarge;

  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = request.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw tooLarge;
    }
    chunks.push(value);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (body && typeof body === 'object' && !Array.isArray(body)) return body;
  } catch {}
  throw new HttpError(400, 'The request was not valid JSON.');
}

export function errorResponse(error: unknown) {
  if (error instanceof HttpError || error instanceof StoreError) return json({ error: error.message }, error.status);
  if (error instanceof ValidationError) return json({ error: error.message }, 422);
  console.error('Admin API error:', error);
  return json({ error: 'Something went wrong on the server.' }, 500);
}

/**
 * Wrapper for every admin route: config present, session valid and, for anything
 * but GET, same origin. Nothing runs if any check fails.
 */
export function adminRoute<C = unknown>(
  handler: (request: Request, config: AdminConfig, context: C) => Promise<Response>
) {
  return async (request: Request, context: C): Promise<Response> => {
    try {
      const result = getAdminConfig();
      if (!('config' in result)) throw new HttpError(503, 'The admin is not set up on this deployment.');
      if (request.method !== 'GET') assertSameOrigin(request);
      if (!(await isSignedIn())) throw new HttpError(401, 'Your session has ended. Sign in again.');
      return await handler(request, result.config, context);
    } catch (error) {
      return errorResponse(error);
    }
  };
}

/** The sha the editor loaded: proves nobody changed the file in between. */
export function readSha(value: unknown): string {
  if (typeof value !== 'string' || !/^[0-9a-f]{40}$/.test(value)) {
    throw new HttpError(400, 'Missing file version. Reload and try again.');
  }
  return value;
}
