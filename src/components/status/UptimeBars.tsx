"use client";
import { useState } from "react";
import { lastDays, MAX_DAYS } from "@/lib/status/core.mjs";
import type { Entry, Incident } from "./stats";

const dayLabel = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const onDay = (incident: Incident, day: string, now: Date) => {
  const start = Date.parse(`${day}T00:00:00Z`) / 1000;
  return incident.from < start + 86_400 && (incident.to ?? now.getTime() / 1000) >= start;
};

function describe(entry: Entry | undefined, day: string, now: Date) {
  const [up, degraded, down, msSum = 0, msCount = 0] = entry?.days[day] ?? [0, 0, 0];
  const count = up + degraded + down;
  if (!count) return { day, color: "st-none", lines: ["No data: not checked"] };
  const color = down / count >= 0.5 ? "bg-red-500" : down || degraded > up ? "bg-amber-500" : "bg-emerald-500";
  const causes = new Set((entry?.incidents ?? []).filter((i) => onDay(i, day, now)).map((i) => i.reason ?? "Unknown cause"));
  return {
    day,
    color,
    lines: [
      `${count} checks: ${up} up, ${degraded} degraded, ${down} down`,
      ...(msCount ? [`Average response ${Math.round(msSum / msCount)} ms`] : []),
      ...causes,
    ],
  };
}

/** 90 daily bars. Hover, tap or use the arrow keys to read a day. */
export default function UptimeBars({ title, entry, now }: { title: string; entry?: Entry; now: Date }) {
  const [active, setActive] = useState<number | null>(null);
  const bars = lastDays(now, MAX_DAYS).map((day) => describe(entry, day, now));
  const bar = active === null ? null : bars[active];

  const point = (event: React.PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const index = Math.floor(((event.clientX - box.left) / box.width) * MAX_DAYS);
    setActive(Math.min(MAX_DAYS - 1, Math.max(0, index)));
  };

  const keys = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") return setActive(null);
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const step = event.key === "ArrowLeft" ? -1 : 1;
    setActive((current) => Math.min(MAX_DAYS - 1, Math.max(0, (current ?? MAX_DAYS) + step)));
  };

  return (
    <div className="relative">
      <div
        className="st-bars"
        tabIndex={0}
        role="group"
        aria-label={`${title}: daily uptime, last ${MAX_DAYS} days`}
        onPointerMove={point}
        onPointerDown={point}
        onPointerLeave={(event) => event.pointerType === "mouse" && setActive(null)}
        onKeyDown={keys}
        onBlur={() => setActive(null)}
      >
        {bars.map((item, index) => (
          <span key={item.day} aria-hidden="true" className={`${item.color} ${active === index ? "st-active" : ""}`} />
        ))}
      </div>
      <div aria-live="polite">
        {bar && active !== null && (
          <div
            className="st-tip"
            // Slides from left-aligned to right-aligned so it never leaves the card.
            style={{ left: `${(active / (MAX_DAYS - 1)) * 100}%`, transform: `translateX(-${(active / (MAX_DAYS - 1)) * 100}%)` }}
          >
            <p className="font-semibold">{dayLabel(bar.day)}</p>
            {bar.lines.map((line) => (
              <p key={line} className="a-muted">
                {line}
              </p>
            ))}
          </div>
        )}
      </div>
      <div className="a-muted mt-1 flex justify-between text-xs" aria-hidden="true">
        <span>{MAX_DAYS} days ago</span>
        <span>today (UTC days)</span>
      </div>
    </div>
  );
}
