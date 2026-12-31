// Shared by the /status page and scripts/status-check.mjs, so it stays dependency-free.

export const SLOW_MS = 4000;
export const DATA_BRANCH = "status-data";
export const DATA_FILE = "status.json";
export const MAX_CHECKS = 96; // ~24h at one run per 15 minutes
export const MAX_DAYS = 90;
export const MAX_INCIDENTS = 40; // per service

/** Check codes, as stored in the history file. */
export const DOWN = 0;
export const DEGRADED = 1;
export const UP = 2;

const VIDEO_HOSTS = ["youtube.com", "www.youtube.com", "youtu.be"];

/** @param {unknown} value */
function webUrl(value) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    const host = url.hostname;
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password) return null;
    // Public host names only: no localhost, internal names or IP literals.
    if (!host.includes(".") || /^[\d.]+$/.test(host) || host.startsWith("[")) return null;
    if (/\.(local|internal|localhost)\.?$/.test(host)) return null;
    return url;
  } catch {
    return null;
  }
}

/**
 * Every live demo, plus the source repository of podium projects (and of
 * projects whose "live" link is only a video) that have no demo to check.
 *
 * @param {ReadonlyArray<{title: string, liveLink?: string, githubLink?: string, weeklyRank?: number}>} projects
 */
export function buildTargets(projects) {
  /** @type {{id: string, title: string, url: string, kind: "demo" | "source", rank: number | null}[]} */
  const targets = [];
  const seen = new Set();
  for (const project of projects) {
    const live = webUrl(project.liveLink);
    const video = live !== null && VIDEO_HOSTS.includes(live.hostname);
    const demo = live !== null && !video;
    const repo = webUrl(project.githubLink);
    const url = demo ? live : repo && (project.weeklyRank || video) ? repo : null;
    if (!url) continue;
    const id = project.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (!id || seen.has(id)) continue;
    seen.add(id);
    targets.push({
      id,
      title: project.title,
      url: url.href,
      kind: demo ? "demo" : "source",
      rank: project.weeklyRank ?? null,
    });
  }
  // Podium first, otherwise keep the order of the project list.
  return targets.sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));
}

/**
 * fetch() that follows redirects the way a browser does, keeping cookies per host.
 * Sign-in middleware often redirects a visitor without cookies forever.
 * Returns the last 3xx response if the redirects never settle.
 */
async function visit(url, init) {
  /** @type {Map<string, Map<string, string>>} */
  const jar = new Map();
  let next = new URL(url);
  for (let hop = 0; ; hop++) {
    const cookies = jar.get(next.host) ?? new Map();
    const headers = { ...init.headers, ...(cookies.size ? { Cookie: [...cookies].map((c) => c.join("=")).join("; ") } : {}) };
    const res = await fetch(next, { ...init, headers, redirect: "manual" });
    const location = res.headers.get("location");
    if (res.status < 300 || res.status >= 400 || !location || hop === 10) return res;
    for (const line of res.headers.getSetCookie()) {
      const [pair] = line.split(";");
      const at = pair.indexOf("=");
      if (at > 0) cookies.set(pair.slice(0, at).trim(), pair.slice(at + 1).trim());
    }
    jar.set(next.host, cookies);
    await res.body?.cancel().catch(() => {});
    next = new URL(location, next);
  }
}

/**
 * @typedef {{code: 0 | 1 | 2, ms: number | null, http: number | null, reason: string | null, dead: boolean}} CheckResult
 */

/**
 * @param {string} url
 * @param {number} timeoutMs
 * @returns {Promise<CheckResult>}
 */
export async function checkUrl(url, timeoutMs) {
  const started = Date.now();
  try {
    const res = await visit(url, {
      cache: "no-store",
      headers: { "User-Agent": "portfolio-status-check", Accept: "text/html,*/*" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    const ms = Date.now() - started;
    await res.body?.cancel().catch(() => {});
    const http = res.status;
    if (res.ok) {
      return ms > SLOW_MS
        ? { code: DEGRADED, ms, http, reason: "Slow to respond", dead: false }
        : { code: UP, ms, http, reason: null, dead: false };
    }
    // The server is answering, it just will not let an automated visitor through.
    if (http >= 300 && http < 400) {
      return { code: DEGRADED, ms, http, reason: "Keeps redirecting the check", dead: false };
    }
    // The host answered but turned an automated request away.
    if (http === 401 || http === 403 || http === 429) {
      return { code: DEGRADED, ms, http, reason: `Refused the check (HTTP ${http})`, dead: false };
    }
    const dead = http === 404 || http === 410;
    return { code: DOWN, ms, http, reason: dead ? `Dead link (HTTP ${http})` : `HTTP ${http}`, dead };
  } catch (error) {
    const err = /** @type {{name?: string, cause?: {code?: string}}} */ (error);
    if (err?.name === "TimeoutError" || err?.name === "AbortError") {
      return { code: DOWN, ms: null, http: null, reason: `No response in ${timeoutMs / 1000}s`, dead: false };
    }
    const dead = err?.cause?.code === "ENOTFOUND";
    const detail = err?.cause?.code ? ` (${err.cause.code})` : "";
    return { code: DOWN, ms: null, http: null, reason: dead ? "Domain does not resolve" : `Connection failed${detail}`, dead };
  }
}

/**
 * An unbroken run of checks that were not "up". Times are Unix seconds of checks;
 * `to` is the first good check afterwards, or null while it is still going.
 * @typedef {{from: number, to: number | null, code: number, reason: string | null, http: number | null, checks: number}} Incident
 */

/**
 * A day is [up, degraded, down, summed response ms, timed responses]. The last two,
 * `incidents` and `last` are absent from files written by earlier versions.
 * @typedef {{url: string, title: string, checks: [number, number, number | null][], days: Record<string, [number, number, number, number?, number?]>, incidents?: Incident[], last?: {http: number | null, reason: string | null}}} TargetHistory
 * @typedef {{version: 1, since: string, updatedAt: string, targets: Record<string, TargetHistory>}} History
 */

/** @param {unknown} value @returns {value is History} */
export function isHistory(value) {
  const v = /** @type {any} */ (value);
  return (
    !!v &&
    v.version === 1 &&
    typeof v.since === "string" &&
    typeof v.updatedAt === "string" &&
    !!v.targets &&
    typeof v.targets === "object" &&
    Object.values(v.targets).every(
      (t) => !!t && typeof t === "object" && Array.isArray(/** @type {any} */ (t).checks) && !!(/** @type {any} */ (t).days)
    )
  );
}

/** UTC dates (YYYY-MM-DD), oldest first, ending today. @param {Date} now @param {number} count */
export function lastDays(now, count) {
  return Array.from({ length: count }, (_, i) =>
    new Date(now.getTime() - (count - 1 - i) * 86_400_000).toISOString().slice(0, 10)
  );
}

/**
 * @param {Incident[]} previous
 * @param {CheckResult} result
 * @param {number} stamp
 * @returns {Incident[]}
 */
function trackIncidents(previous, result, stamp) {
  const cutoff = stamp - MAX_DAYS * 86_400;
  const list = previous.filter((i) => i.to === null || i.to >= cutoff).map((i) => ({ ...i }));
  const open = list.find((i) => i.to === null);
  if (result.code === UP) {
    if (open) open.to = stamp;
  } else if (!open) {
    list.push({ from: stamp, to: null, code: result.code, reason: result.reason, http: result.http, checks: 1 });
  } else {
    open.checks += 1;
    // Keep the cause of the worst check seen (a lower code is worse).
    if (result.code < open.code) Object.assign(open, { code: result.code, reason: result.reason, http: result.http });
  }
  return list.slice(-MAX_INCIDENTS);
}

/**
 * Returns a new, bounded history with this run appended. Targets that are no
 * longer listed are dropped.
 *
 * @param {History | null} previous
 * @param {{id: string, title: string, url: string, result: CheckResult}[]} run
 * @param {Date} now
 * @returns {History}
 */
export function appendRun(previous, run, now) {
  const stamp = Math.floor(now.getTime() / 1000);
  const today = now.toISOString().slice(0, 10);
  const keep = new Set(lastDays(now, MAX_DAYS));
  /** @type {Record<string, TargetHistory>} */
  const targets = {};
  for (const { id, title, url, result } of run) {
    const old = previous?.targets[id];
    // A changed URL is a different service: start its history again.
    const base = old && old.url === url ? old : null;
    const days = Object.fromEntries(Object.entries(base?.days ?? {}).filter(([day]) => keep.has(day)));
    const [up, degraded, down, msSum = 0, msCount = 0] = days[today] ?? [0, 0, 0];
    const timed = result.ms !== null;
    days[today] = [
      up + (result.code === UP ? 1 : 0),
      degraded + (result.code === DEGRADED ? 1 : 0),
      down + (result.code === DOWN ? 1 : 0),
      msSum + (result.ms ?? 0),
      msCount + (timed ? 1 : 0),
    ];
    /** @type {[number, number, number | null]} */
    const check = [stamp, result.code, result.ms];
    targets[id] = {
      url,
      title,
      checks: [...(base?.checks ?? []), check].slice(-MAX_CHECKS),
      days,
      incidents: trackIncidents(base?.incidents ?? [], result, stamp),
      last: { http: result.http, reason: result.reason },
    };
  }
  return { version: 1, since: previous?.since ?? now.toISOString(), updatedAt: now.toISOString(), targets };
}
