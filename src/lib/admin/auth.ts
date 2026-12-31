import 'server-only';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { getAdminConfig, type AdminConfig } from './config';

const SESSION_SECONDS = 8 * 60 * 60;

// __Host- pins the cookie to this exact origin (needs Secure + Path=/).
const COOKIE = process.env.NODE_ENV === 'production' ? '__Host-admin_session' : 'admin_session';

const COOKIE_OPTIONS = { httpOnly: true, secure: true, sameSite: 'strict', path: '/' } as const;

const hmac = (key: string | Buffer, data: string) => createHmac('sha256', key).update(data).digest();

// Derived from both values, so changing the password also ends every session.
const sessionKey = (config: AdminConfig) => hmac(config.secret, `session-key:${config.password}`);

/** Constant time: both sides are hashed to equal length before comparing. */
export function passwordMatches(config: AdminConfig, attempt: string): boolean {
  return timingSafeEqual(hmac(config.secret, `password:${attempt}`), hmac(config.secret, `password:${config.password}`));
}

export function createSessionToken(config: AdminConfig, now = Date.now()): string {
  const payload = Buffer.from(
    JSON.stringify({ exp: Math.floor(now / 1000) + SESSION_SECONDS, n: randomBytes(12).toString('hex') })
  ).toString('base64url');
  return `${payload}.${hmac(sessionKey(config), payload).toString('base64url')}`;
}

export function verifySessionToken(config: AdminConfig, token: string | undefined, now = Date.now()): boolean {
  if (!token || token.length > 500) return false;
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra !== undefined) return false;

  const expected = Buffer.from(hmac(sessionKey(config), payload).toString('base64url'));
  const given = Buffer.from(signature);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return false;

  try {
    const { exp } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return typeof exp === 'number' && exp * 1000 > now;
  } catch {
    return false;
  }
}

export async function setSessionCookie(config: AdminConfig) {
  (await cookies()).set(COOKIE, createSessionToken(config), { ...COOKIE_OPTIONS, maxAge: SESSION_SECONDS });
}

export async function clearSessionCookie() {
  (await cookies()).set(COOKIE, '', { ...COOKIE_OPTIONS, maxAge: 0 });
}

export async function isSignedIn(): Promise<boolean> {
  const result = getAdminConfig();
  if (!('config' in result)) return false;
  return verifySessionToken(result.config, (await cookies()).get(COOKIE)?.value);
}

// ── Login rate limit ─────────────────────────────────────────────────────────
// In memory, so it is per server instance and resets on cold start. A long
// ADMIN_PASSWORD is the real protection against guessing.
const WINDOW_MS = 15 * 60 * 1000;
const PER_CLIENT = 5;
const EVERYONE = 50; // bounds guessing even if client addresses are rotated
const attempts = new Map<string, { count: number; resetAt: number }>();

function bucket(key: string, now: number) {
  let entry = attempts.get(key);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + WINDOW_MS };
    attempts.set(key, entry);
  }
  return entry;
}

/** Counts the attempt before it is checked. Returns seconds to wait, or 0 to proceed. */
export function takeLoginAttempt(client: string, now = Date.now()): number {
  if (attempts.size > 1000) {
    for (const [key, entry] of attempts) if (entry.resetAt <= now) attempts.delete(key);
  }
  const all = bucket('*', now);
  const mine = bucket(`ip:${client}`, now);
  if (mine.count >= PER_CLIENT) return Math.ceil((mine.resetAt - now) / 1000);
  if (all.count >= EVERYONE) return Math.ceil((all.resetAt - now) / 1000);
  mine.count += 1;
  all.count += 1;
  return 0;
}

export function clearLoginAttempts(client: string) {
  attempts.delete(`ip:${client}`);
}
