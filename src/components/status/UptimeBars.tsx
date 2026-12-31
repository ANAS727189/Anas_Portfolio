import { lastDays, MAX_DAYS } from "@/lib/status/core.mjs";
import type { History } from "@/lib/status";

const MOBILE_DAYS = 30;

export default function UptimeBars({ entry, now }: { entry?: History["targets"][string]; now: Date }) {
  const totals = { ok: 0, checks: 0, days: 0 };
  const bars = lastDays(now, MAX_DAYS).map((day) => {
    const [up, degraded, down] = entry?.days[day] ?? [0, 0, 0];
    const count = up + degraded + down;
    if (!count) return { day, color: "bg-gray-200 dark:bg-gray-800", note: "no data" };
    totals.ok += up + degraded;
    totals.checks += count;
    totals.days += 1;
    const color = down / count >= 0.5 ? "bg-red-500" : down || degraded > up ? "bg-amber-500" : "bg-emerald-500";
    return { day, color, note: `${up} up, ${degraded} degraded, ${down} down` };
  });

  const { ok, checks: total, days: recorded } = totals;
  if (!total) {
    return <p className="text-xs text-gray-500 dark:text-gray-400">Uptime history: collecting data.</p>;
  }

  // Round down so that a single failure never reads as 100%.
  const percent = ok === total ? "100" : (Math.floor((ok / total) * 1000) / 10).toFixed(1);
  const summary = `${percent}% reachable across ${total} checks on ${recorded} ${recorded === 1 ? "day" : "days"}`;

  return (
    <div>
      <div role="img" aria-label={summary} className="flex h-7 items-stretch gap-px sm:gap-[2px]">
        {bars.map((bar, index) => (
          <span
            key={bar.day}
            title={`${bar.day}: ${bar.note}`}
            className={`flex-1 rounded-[2px] ${bar.color} ${index < MAX_DAYS - MOBILE_DAYS ? "hidden sm:block" : ""}`}
          />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between gap-3 text-xs text-gray-500 dark:text-gray-400">
        <span aria-hidden="true">
          <span className="sm:hidden">{MOBILE_DAYS}</span>
          <span className="hidden sm:inline">{MAX_DAYS}</span> days ago
        </span>
        <span className="text-center">{summary}</span>
        <span aria-hidden="true">today</span>
      </div>
    </div>
  );
}
