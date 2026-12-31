"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Consumer from "./Consumer";
import { SEED, useBroker } from "./useBroker";

const GROUPS = [
  { id: "billing", chip: "bg-amber-500", autoStart: true },
  { id: "emails", chip: "bg-emerald-500", autoStart: false },
];
const MAX_MESSAGES = 500;
const BURST = ["order created", "order paid", "order shipped", "user signed up", "cart updated"];

const button =
  "rounded-lg border px-3 py-2 text-sm font-semibold hover:bg-muted disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500";

export default function BrokerDemo() {
  const { call, disk, status, error, segmentBytes } = useBroker();
  const [text, setText] = useState("");
  const [lines, setLines] = useState<string[]>([]);
  const [inFlight, setInFlight] = useState<Record<string, number | null>>({});
  const [picked, setPicked] = useState<{ base: number; offset: number | null } | null>(null);
  const [readBack, setReadBack] = useState("");
  const [busy, setBusy] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const tape = useRef<HTMLDivElement>(null);
  const counter = useRef(SEED.length);

  const log = useCallback((line: string) => setLines((l) => [line, ...l].slice(0, 6)), []);
  const onInFlight = useCallback(
    (group: string, offset: number | null) => setInFlight((f) => ({ ...f, [group]: offset })),
    [],
  );

  const { segments, offsets } = disk;
  const active = segments[segments.length - 1];
  const nextOffset = active ? active.base + active.records.length : 0;
  const shown = segments.find((s) => s.base === picked?.base) ?? active;
  const ready = status === "ready" && !busy;
  const full = nextOffset >= MAX_MESSAGES;

  // Keep the newest segment in view.
  useEffect(() => {
    const el = tape.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [nextOffset]);

  async function produce(message: string) {
    const r = await call("produce", message);
    log(r.error ? `produce failed: ${r.error}` : `appended offset ${r.offset}`);
    setPicked(null);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const message = text.trim() || `order-${1001 + counter.current++} created`;
    if (new TextEncoder().encode(message).length > 64) return log("message is over 64 bytes");
    setText("");
    produce(message);
  }

  async function burst() {
    setBusy(true);
    const room = Math.min(10, MAX_MESSAGES - nextOffset);
    for (let i = 0; i < room; i++) {
      await call("produce", `${BURST[i % BURST.length]} #${1001 + counter.current++}`);
    }
    log(`burst: appended ${room} messages`);
    setPicked(null);
    setBusy(false);
  }

  async function restart() {
    setBusy(true);
    const r = await call("restart");
    log(r.error ? `restart failed: ${r.error}` : "broker restarted: segments and offsets re-read from files");
    setBusy(false);
  }

  async function reset() {
    setBusy(true);
    setEpoch((n) => n + 1); // unmounts the consumers, so none can commit late
    setInFlight({});
    setPicked(null);
    setReadBack("");
    await call("reset");
    counter.current = SEED.length;
    for (const message of SEED) await call("produce", message);
    setLines(["disk wiped"]);
    setBusy(false);
  }

  async function read(base: number, offset: number) {
    setPicked({ base, offset });
    const r = await call("read", offset);
    setReadBack(r.error ? r.error : `ReadByID(${offset}) → "${r.message}"`);
  }

  if (status === "failed") {
    return (
      <p role="alert" className="rounded-xl border border-red-500/50 p-4 text-sm">
        {error}
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <form onSubmit={submit} className="flex min-w-0 flex-1 basis-64 gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={64}
            aria-label="Message to produce"
            placeholder="Type a message"
            className="min-w-0 flex-1 rounded-lg border bg-background px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500"
          />
          <button
            type="submit"
            disabled={!ready || full}
            className={`${button} border-blue-500 bg-blue-500 text-white hover:bg-blue-600`}
          >
            Produce
          </button>
        </form>
        <button type="button" onClick={burst} disabled={!ready || full} className={button}>
          Burst ×10
        </button>
        <button type="button" onClick={restart} disabled={!ready} className={button}>
          Restart broker
        </button>
        <button type="button" onClick={reset} disabled={!ready} className={button}>
          Reset
        </button>
      </div>
      {full && <p className="text-sm text-muted-foreground">Demo limit of {MAX_MESSAGES} messages reached. Reset to continue.</p>}

      <section aria-label="The log">
        <div
          ref={tape}
          className="max-h-80 overflow-y-auto rounded-2xl border bg-muted/40 p-3"
          aria-busy={status === "loading"}
        >
          {status === "loading" && <p className="p-4 text-sm text-muted-foreground">Starting the Go broker…</p>}
          <ol className="flex flex-wrap gap-3">
            {segments.map((s) => (
              <li
                key={s.base}
                className={`min-w-0 max-w-full rounded-xl border bg-background p-2 ${s === active ? "border-blue-500" : ""}`}
              >
                <button
                  type="button"
                  onClick={() => setPicked({ base: s.base, offset: null })}
                  aria-pressed={shown === s}
                  className="flex w-full items-center justify-between gap-3 rounded font-mono text-[11px] text-muted-foreground hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500"
                >
                  <span className="truncate">{s.logName}</span>
                  <span className={s === active ? "text-blue-600 dark:text-blue-400" : ""}>
                    {s === active ? "active" : "sealed"}
                  </span>
                </button>
                <div aria-hidden className="mt-1 h-1 overflow-hidden rounded bg-muted">
                  <div
                    className="h-full bg-blue-500 motion-safe:transition-all"
                    style={{ width: `${segmentBytes ? Math.min(100, (s.logBytes / segmentBytes) * 100) : 0}%` }}
                  />
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {s.records.length === 0 && <span className="px-1 font-mono text-xs text-muted-foreground">empty</span>}
                  {s.records.map((r) => {
                    const holders = GROUPS.filter((g) => inFlight[g.id] === r.offset);
                    const marks = GROUPS.filter((g) => offsets[g.id] === r.offset);
                    return (
                      <button
                        key={r.offset}
                        type="button"
                        onClick={() => read(s.base, r.offset)}
                        aria-label={[
                          `Offset ${r.offset}: ${r.message}`,
                          ...marks.map((g) => `${g.id} committed here`),
                          ...holders.map((g) => `${g.id} processing`),
                        ].join(", ")}
                        className={`flex h-9 w-9 flex-col items-center justify-center gap-0.5 rounded-md border font-mono text-xs motion-safe:animate-in motion-safe:zoom-in-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 ${
                          picked?.offset === r.offset ? "bg-blue-500 text-white" : "bg-muted hover:border-blue-500"
                        } ${holders.length ? "border-2 border-dashed border-foreground" : ""}`}
                      >
                        {r.offset}
                        <span aria-hidden className="flex h-1.5 gap-0.5">
                          {marks.map((g) => (
                            <span key={g.id} className={`h-1.5 w-1.5 rounded-full ${g.chip}`} />
                          ))}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </li>
            ))}
          </ol>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Dot = a group&apos;s committed offset. Dashed = being processed. Segments are {segmentBytes || "…"} bytes here.
        </p>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        {status === "ready" &&
          GROUPS.map((g) => (
            <Consumer
              key={`${g.id}-${epoch}`}
              group={g.id}
              chip={g.chip}
              autoStart={g.autoStart && epoch === 0}
              call={call}
              committed={offsets[g.id]}
              nextOffset={nextOffset}
              onInFlight={onInFlight}
              log={log}
            />
          ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <section aria-label="Segment files" className="min-w-0 rounded-2xl border p-4">
          <h3 className="font-mono text-sm font-bold">
            {shown ? `${shown.idxName} → ${shown.logName}` : "files"}
          </h3>
          {shown && (
            <p className="mt-1 text-xs text-muted-foreground">
              .idx {shown.idxBytes} B (16 per entry) · .log {shown.logBytes} B (4-byte length + payload)
            </p>
          )}
          <div className="mt-3 max-h-56 overflow-auto" tabIndex={0} role="region" aria-label="Index entries">
            <table className="w-full text-left font-mono text-xs">
              <thead className="text-muted-foreground">
                <tr>
                  <th className="pr-3 font-normal">offset</th>
                  <th className="pr-3 font-normal">pos</th>
                  <th className="pr-3 font-normal">len</th>
                  <th className="font-normal">payload</th>
                </tr>
              </thead>
              <tbody>
                {shown?.records.map((r) => (
                  <tr key={r.offset} className={picked?.offset === r.offset ? "bg-blue-500/15" : ""}>
                    <td className="pr-3">{r.offset}</td>
                    <td className="pr-3">{r.pos}</td>
                    <td className="pr-3">{r.length}</td>
                    <td className="break-words">{r.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {picked?.offset != null && readBack && <p className="mt-3 break-all font-mono text-xs">{readBack}</p>}
        </section>

        <section aria-label="Activity" className="min-w-0 rounded-2xl border p-4">
          <h3 className="text-sm font-bold">Activity</h3>
          <ul aria-live="polite" className="mt-3 space-y-1.5 font-mono text-xs text-muted-foreground">
            {lines.length === 0 && <li>Produce a message, or kill the billing consumer.</li>}
            {lines.map((line, i) => (
              <li key={`${lines.length - i}-${line}`} className={i === 0 ? "text-foreground" : ""}>
                {line}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
