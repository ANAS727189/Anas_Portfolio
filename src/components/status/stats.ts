import { lastDays, MAX_DAYS } from "@/lib/status/core.mjs";
import type { History } from "@/lib/status";

export type Entry = History["targets"][string];
export type Incident = NonNullable<Entry["incidents"]>[number];

/** Rounds down so that a single failure never reads as 100%. */
const percent = (ok: number, total: number) =>
  !total ? null : ok === total ? "100%" : `${(Math.floor((ok / total) * 10000) / 100).toFixed(2)}%`;

/** Share of recorded checks in the last 24 hours that reached the service. */
export function uptimeDay(entry: Entry | undefined, now: Date) {
  const since = now.getTime() / 1000 - 86_400;
  const checks = entry?.checks.filter(([at]) => at >= since) ?? [];
  return percent(checks.filter(([, code]) => code !== 0).length, checks.length);
}

/** Same, over the last `count` UTC days (only the days that were recorded). */
export function uptime(entries: (Entry | undefined)[], now: Date, count: number) {
  let ok = 0;
  let total = 0;
  for (const day of lastDays(now, count)) {
    for (const entry of entries) {
      const [up, degraded, down] = entry?.days[day] ?? [0, 0, 0];
      ok += up + degraded;
      total += up + degraded + down;
    }
  }
  return percent(ok, total);
}

export const recordedDays = (entries: (Entry | undefined)[], now: Date) =>
  lastDays(now, MAX_DAYS).filter((day) => entries.some((entry) => entry?.days[day])).length;

export function duration(seconds: number) {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ${minutes % 60} min`;
  return `${Math.floor(hours / 24)} d ${hours % 24} h`;
}

export const when = (seconds: number) =>
  new Date(seconds * 1000).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
