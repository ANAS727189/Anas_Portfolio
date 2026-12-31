"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type Rec = { offset: number; pos: number; length: number; message: string };
export type Segment = {
  base: number;
  logName: string;
  idxName: string;
  logBytes: number;
  idxBytes: number;
  records: Rec[];
};
export type Disk = { segments: Segment[]; offsets: Record<string, number> };
export type Result = {
  error?: string;
  offset?: number;
  empty?: boolean;
  message?: string;
  segmentBytes?: number;
  maxMessage?: number;
};
export type Call = (op: string, ...args: (string | number)[]) => Promise<Result>;

/** Owns the Web Worker that runs broker.wasm, and mirrors its files. */
export function useBroker() {
  const worker = useRef<Worker | null>(null);
  const pending = useRef(new Map<number, (r: Result) => void>());
  const lastId = useRef(0);
  const [disk, setDisk] = useState<Disk>({ segments: [], offsets: {} });
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [error, setError] = useState("");
  const [segmentBytes, setSegmentBytes] = useState(0);

  const call = useCallback<Call>(
    (op, ...args) =>
      new Promise((resolve) => {
        if (!worker.current) return resolve({ error: "Broker is not running" });
        const id = ++lastId.current;
        pending.current.set(id, resolve);
        worker.current.postMessage({ id, op, args });
      }),
    [],
  );

  useEffect(() => {
    const waiting = pending.current;
    const fail = (message: string) => {
      setError(message);
      setStatus("failed");
    };
    let w: Worker;
    try {
      w = new Worker("/lab/broker-worker.js");
    } catch {
      queueMicrotask(() => fail("This browser cannot start a Web Worker."));
      return;
    }
    worker.current = w;
    w.onmessage = ({ data }) => {
      if (data.state) setDisk(data.state);
      waiting.get(data.id)?.(data.result);
      waiting.delete(data.id);
    };
    w.onerror = () => fail("The broker worker crashed. Reload to start again.");

    let live = true;
    (async () => {
      const opened = await call("open");
      if (!live) return;
      if (opened.error) return fail(opened.error);
      setSegmentBytes(opened.segmentBytes ?? 0);
      for (const message of SEED) await call("produce", message);
      if (live) setStatus("ready");
    })();

    return () => {
      live = false;
      w.terminate();
      worker.current = null;
      waiting.clear();
    };
  }, [call]);

  return { call, disk, status, error, segmentBytes };
}

export const SEED = ["order-1001 created", "order-1002 created", "order-1003 paid", "order-1004 created"];
