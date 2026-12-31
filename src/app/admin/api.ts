export const SESSION_EXPIRED = 'admin-session-expired';

export async function api<T = any>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`/api/admin/${path}`, {
    method,
    cache: 'no-store',
    headers: method === 'GET' ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => {
    throw new Error('Could not reach the server.');
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) window.dispatchEvent(new Event(SESSION_EXPIRED));
    throw new Error(result.error ?? `Request failed (${response.status}).`);
  }
  return result as T;
}

export const savedMessage = (storage: 'github' | 'local') =>
  storage === 'github'
    ? 'Saved. Vercel is redeploying; live in about a minute.'
    : 'Saved to your local files (development mode, nothing committed).';

export const errorText = (error: unknown) => (error instanceof Error ? error.message : 'Something went wrong.');
