"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Cable, RotateCcw, Swords, Unplug } from "lucide-react";
import * as Y from "yjs";
import { createNetwork, MAX_LENGTH, NAMES, splice, type Network, type Side, type Snapshot } from "./network";

const SIDE_STYLE = [
  { border: "border-sky-500/60", text: "text-sky-600 dark:text-sky-400", dot: "bg-sky-500" },
  { border: "border-emerald-500/60", text: "text-emerald-600 dark:text-emerald-400", dot: "bg-emerald-500" },
] as const;

const button =
  "inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-semibold hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500";

export default function CrdtDemo() {
  const network = useRef<Network | null>(null);
  const areas = useRef<(HTMLTextAreaElement | null)[]>([null, null]);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [latency, setLatency] = useState(600);
  // Bumping this throws the two documents away and starts over.
  const [run, setRun] = useState(0);
  const latencyRef = useRef(latency);

  const refresh = useCallback(() => setSnapshot(network.current?.snapshot() ?? null), []);

  useEffect(() => {
    const net = createNetwork(refresh, (side, apply) => {
      const area = areas.current[side];
      if (!area) return apply();
      // Keep the caret next to the same characters while the other side's edits arrive.
      const doc = net.docs[side];
      const pin = (index: number) => Y.createRelativePositionFromTypeIndex(net.texts[side], index);
      const start = pin(area.selectionStart);
      const end = pin(area.selectionEnd);
      apply();
      area.value = net.texts[side].toString();
      const unpin = (position: Y.RelativePosition) =>
        Y.createAbsolutePositionFromRelativePosition(position, doc)?.index ?? area.value.length;
      if (document.activeElement === area) area.setSelectionRange(unpin(start), unpin(end));
    });
    net.setLatency(latencyRef.current);
    network.current = net;
    areas.current.forEach((area, i) => {
      if (area) area.value = net.texts[i].toString();
    });
    refresh();
    return () => {
      net.destroy();
      network.current = null;
    };
  }, [run, refresh]);

  const onInput = (side: Side, area: HTMLTextAreaElement) => {
    const net = network.current;
    if (!net) return;
    const { at, remove, insert } = splice(net.texts[side].toString(), area.value, area.selectionEnd);
    net.edit(side, at, remove, insert);
  };

  const conflict = () => {
    const net = network.current;
    if (!net) return;
    net.setOnline(false);
    // Both sides add a line at the very same spot while they cannot hear each other.
    ["- eggs (added by A)\n", "- coffee (added by B)\n"].forEach((line, i) => {
      const side = i as Side;
      const current = net.texts[side].toString();
      const { length } = current;
      if (length && !current.endsWith("\n")) line = `\n${line}`;
      if (length + line.length > MAX_LENGTH) return;
      net.edit(side, length, 0, line);
      const area = areas.current[side];
      if (area) area.value = net.texts[side].toString();
    });
  };

  const online = snapshot?.online ?? true;
  const waiting = snapshot ? snapshot.pending[0] + snapshot.pending[1] : 0;
  const same = !!snapshot && snapshot.texts[0] === snapshot.texts[1];
  const status = !snapshot
    ? "Starting…"
    : waiting
      ? online
        ? "Syncing…"
        : "Diverged: updates are waiting for the cable"
      : same
        ? "Converged: both replicas are identical"
        : "Replicas differ";

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => network.current?.setOnline(!online)}
          disabled={!snapshot}
          className={`${button} ${online ? "" : "border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300"}`}
        >
          {online ? <Unplug className="h-4 w-4" aria-hidden="true" /> : <Cable className="h-4 w-4" aria-hidden="true" />}
          {online ? "Cut the cable" : "Plug it back in"}
        </button>
        <button type="button" onClick={conflict} disabled={!snapshot} className={button}>
          <Swords className="h-4 w-4" aria-hidden="true" />
          Stage a conflict
        </button>
        <button type="button" onClick={() => setRun((n) => n + 1)} className={button}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset
        </button>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Latency
          <input
            type="range"
            min={0}
            max={3000}
            step={100}
            value={latency}
            onChange={(e) => {
              const ms = Number(e.target.value);
              setLatency(ms);
              latencyRef.current = ms;
              network.current?.setLatency(ms);
            }}
            className="w-28 accent-blue-500"
          />
          <span className="w-14 tabular-nums">{latency} ms</span>
        </label>
      </div>

      <p
        role="status"
        className={`mt-4 rounded-lg border px-3 py-2 text-sm font-medium ${
          waiting || !same
            ? "border-amber-500/50 bg-amber-500/10"
            : "border-emerald-500/50 bg-emerald-500/10"
        }`}
      >
        {status}
      </p>

      <div className="mt-4 grid items-stretch gap-3 md:grid-cols-[minmax(0,1fr)_7rem_minmax(0,1fr)]">
        {([0, 1] as const).map((side) => (
          <section
            key={side}
            aria-label={`Replica ${NAMES[side]}`}
            className={`rounded-2xl border-2 p-3 ${SIDE_STYLE[side].border} ${side === 0 ? "md:col-start-1" : "md:col-start-3"} md:row-start-1`}
            style={{ order: side * 2 }}
          >
            <h2 className={`font-mono text-sm font-bold ${SIDE_STYLE[side].text}`}>Replica {NAMES[side]}</h2>
            <textarea
              ref={(el) => {
                areas.current[side] = el;
              }}
              onInput={(e) => onInput(side, e.currentTarget)}
              maxLength={MAX_LENGTH}
              rows={8}
              spellCheck={false}
              aria-label={`Text of replica ${NAMES[side]}`}
              className="mt-2 w-full resize-y rounded-lg border border-border bg-background p-3 font-mono text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 sm:text-sm"
            />
            <dl className="mt-2 space-y-1 font-mono text-xs text-muted-foreground">
              <div className="flex justify-between gap-2">
                <dt>not yet sent</dt>
                <dd className="tabular-nums">
                  {snapshot?.pending[side] ?? 0} update{snapshot?.pending[side] === 1 ? "" : "s"} ·{" "}
                  {snapshot?.bytes[side] ?? 0} B
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt title="State vector: how much of each replica's typing this copy has seen">has seen</dt>
                <dd className="tabular-nums">
                  A:{snapshot?.clocks[side][0] ?? 0} B:{snapshot?.clocks[side][1] ?? 0}
                </dd>
              </div>
            </dl>
          </section>
        ))}

        {/* The cable. Order 1 puts it between the replicas on phones. */}
        <div
          aria-hidden="true"
          className="relative flex h-16 items-center justify-center md:col-start-2 md:row-start-1 md:h-auto"
          style={{ order: 1 }}
        >
          {[0, 1].map((half) => (
            <span
              key={half}
              className={`absolute left-1/2 h-[calc(50%-0.75rem)] w-0.5 -translate-x-1/2 md:top-1/2 md:h-0.5 md:w-[calc(50%-1rem)] md:-translate-x-0 ${
                half === 0 ? "top-0 md:left-0" : "bottom-0 md:bottom-auto md:left-auto md:right-0"
              } ${online ? "bg-foreground/40" : "bg-rose-500"}`}
            />
          ))}
          <span className={`text-lg ${online ? "text-muted-foreground" : "text-rose-500"}`}>{online ? "⇄" : "✕"}</span>
          {online &&
            ([0, 1] as const).map((side) =>
              snapshot?.pending[side] ? (
                <span
                  key={side}
                  className={`absolute h-2.5 w-2.5 rounded-full motion-safe:animate-ping ${SIDE_STYLE[side].dot} ${
                    side === 0
                      ? "left-[calc(50%-1rem)] top-1 md:left-2 md:top-[calc(50%-1rem)]"
                      : "bottom-1 left-[calc(50%+0.5rem)] md:bottom-[calc(50%-1rem)] md:left-auto md:right-2"
                  }`}
                />
              ) : null,
            )}
        </div>
      </div>

      <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
        <strong>Real:</strong> two Yjs documents in this tab, exchanging genuine Yjs updates. <strong>Simulated:</strong>{" "}
        the network. The cable and latency are a queue in your browser; nothing is sent anywhere, and this is not the
        Lattice servers.
      </p>
    </div>
  );
}
