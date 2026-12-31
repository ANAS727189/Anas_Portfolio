"use client";

import { useEffect, useRef, useState } from "react";
import type { Call, Rec } from "./useBroker";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * A consumer. The loop is JavaScript; every fetch and commit is a call into the
 * Go store. It keeps no position of its own, so a restart can only resume from
 * what the broker has on disk.
 */
export default function Consumer({
  group,
  chip,
  autoStart,
  call,
  committed,
  nextOffset,
  onInFlight,
  log,
}: {
  group: string;
  chip: string;
  autoStart: boolean;
  call: Call;
  committed: number | undefined;
  nextOffset: number;
  onInFlight: (group: string, offset: number | null) => void;
  log: (line: string) => void;
}) {
  const [running, setRunning] = useState(autoStart);
  const [current, setCurrent] = useState<Pick<Rec, "offset" | "message"> | null>(null);
  const [lost, setLost] = useState<number | null>(null);
  const holding = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    let alive = true;
    (async () => {
      while (alive) {
        const r = await call("fetch", group);
        if (!alive) return;
        if (r.error || r.empty || r.offset === undefined) {
          await sleep(500);
          continue;
        }
        holding.current = r.offset;
        setCurrent({ offset: r.offset, message: r.message ?? "" });
        onInFlight(group, r.offset);
        await sleep(1400); // pretend to do the work
        if (!alive) return; // killed before commit
        holding.current = null;
        await call("commit", group, r.offset);
        if (!alive) return;
        setCurrent(null);
        onInFlight(group, null);
      }
    })();
    return () => {
      alive = false;
    };
  }, [running, group, call, onInFlight]);

  function toggle() {
    if (running) {
      const offset = holding.current;
      holding.current = null;
      setLost(offset);
      setCurrent(null);
      onInFlight(group, null);
      log(
        offset === null
          ? `killed ${group} consumer`
          : `killed ${group} consumer while it held offset ${offset} (not committed)`,
      );
    } else {
      const from = committed === undefined ? 0 : committed + 1;
      log(`started ${group} consumer, broker resumes it at offset ${from}`);
      setLost(null);
    }
    setRunning(!running);
  }

  const lag = nextOffset - (committed === undefined ? 0 : committed + 1);

  return (
    <section aria-label={`${group} consumer group`} className="rounded-2xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-bold">
          <span aria-hidden className={`h-3 w-3 rounded-full ${chip}`} />
          {group}
        </h3>
        <button
          type="button"
          onClick={toggle}
          className={`rounded-lg border px-3 py-1.5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 ${
            running
              ? "border-red-500/50 text-red-600 hover:bg-red-500/10 dark:text-red-400"
              : "border-blue-500 bg-blue-500 text-white hover:bg-blue-600"
          }`}
        >
          {running ? "Kill consumer" : "Start consumer"}
        </button>
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
        {[
          ["committed", committed ?? "none"],
          ["lag", lag],
          ["state", running ? "up" : "down"],
        ].map(([k, v]) => (
          <div key={k} className="rounded-lg bg-muted py-1.5">
            <dt className="text-xs text-muted-foreground">{k}</dt>
            <dd className="font-mono text-sm font-bold">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 min-h-10 break-words font-mono text-xs text-muted-foreground">
        {current
          ? `processing #${current.offset}: ${current.message}`
          : running
            ? "waiting for messages"
            : lost !== null
              ? `died holding #${lost}. It was never committed, so it will be delivered again.`
              : "not running"}
      </p>
    </section>
  );
}
