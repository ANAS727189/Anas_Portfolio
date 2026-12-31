"use client";
import { useState } from "react";
import { when, type Entry } from "./stats";
import { TONE, type Code } from "./tone";

const H = 48;

/** Response time of the recorded checks. Failed checks without a time show as red ticks. */
export default function Latency({ entry }: { entry?: Entry }) {
  const [active, setActive] = useState<number | null>(null);
  const checks = entry?.checks ?? [];
  const times = checks.flatMap(([, , ms]) => (ms === null ? [] : [ms]));
  if (checks.length < 2 || !times.length) {
    return (
      <p className="a-muted text-xs">
        Response time chart needs at least two recorded checks ({checks.length} so far).
      </p>
    );
  }

  const max = Math.max(...times);
  const average = Math.round(times.reduce((sum, ms) => sum + ms, 0) / times.length);
  const x = (i: number) => (i / (checks.length - 1)) * 100;
  const y = (ms: number) => H - 4 - (ms / (max || 1)) * (H - 8);
  // Break the line where a check has no response time.
  const path = checks
    .map(([, , ms], i) => (ms === null ? "" : `${i && checks[i - 1][2] !== null ? "L" : "M"}${x(i)} ${y(ms)}`))
    .join("");
  const point = active === null ? null : checks[active];

  return (
    <div>
      <div className="a-muted mb-1 flex flex-wrap justify-between gap-x-3 text-xs tabular-nums">
        <span>
          Response time, last {checks.length} checks
        </span>
        <span aria-live="polite">
          {point
            ? `${when(point[0])} · ${TONE[point[1] as Code].label} · ${point[2] === null ? "no response" : `${point[2]} ms`}`
            : `min ${Math.min(...times)} · avg ${average} · max ${max} ms`}
        </span>
      </div>
      <svg
        viewBox={`0 0 100 ${H}`}
        preserveAspectRatio="none"
        className="h-12 w-full touch-pan-y"
        role="img"
        aria-label={`Response time: average ${average} ms, highest ${max} ms`}
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          const index = Math.round(((event.clientX - box.left) / box.width) * (checks.length - 1));
          setActive(Math.min(checks.length - 1, Math.max(0, index)));
        }}
        onPointerLeave={() => setActive(null)}
      >
        <path d={path} fill="none" stroke="var(--a-ring)" strokeWidth="1.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {checks.map(([at, code, ms], i) =>
          code === 0 && ms === null ? (
            <line key={at} x1={x(i)} x2={x(i)} y1={H - 14} y2={H} className="stroke-red-500" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          ) : null
        )}
        {active !== null && (
          <line x1={x(active)} x2={x(active)} y1="0" y2={H} stroke="var(--a-muted)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        )}
      </svg>
    </div>
  );
}
