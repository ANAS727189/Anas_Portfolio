import { useCallback, useEffect, useRef, useState } from "react";
import type { FromWorker, ToWorker } from "./zmm.worker";

const RUN_LIMIT_MS = 5_000;
const LOAD_LIMIT_MS = 20_000;

export interface RunState {
  running: boolean;
  output: string;
  /** Why the program ended badly, or was stopped. */
  problem: string | null;
  /** Size of the WebAssembly module and time to compile and run it. Set when a run ends. */
  stats: { bytes: number; ms: number } | null;
}

const IDLE: RunState = { running: false, output: "", problem: null, stats: null };

export function useRunner() {
  const [state, setState] = useState<RunState>(IDLE);
  const current = useRef<{ worker: Worker; timer: ReturnType<typeof setTimeout> } | null>(null);

  const kill = useCallback(() => {
    if (!current.current) return;
    clearTimeout(current.current.timer);
    current.current.worker.terminate();
    current.current = null;
  }, []);

  useEffect(() => kill, [kill]);

  const finish = useCallback(
    (patch: Partial<RunState>) => {
      kill();
      setState(s => ({ ...s, ...patch, running: false }));
    },
    [kill]
  );

  const run = useCallback(
    (code: string, stdin: string) => {
      kill();
      setState({ ...IDLE, running: true });
      const failed = () => finish({ problem: "Couldn't load the part that runs Z--. Reload and try again." });
      let worker: Worker;
      try {
        worker = new Worker(new URL("./zmm.worker.ts", import.meta.url));
      } catch {
        return failed();
      }
      const job = { worker, timer: setTimeout(failed, LOAD_LIMIT_MS) };
      current.current = job;
      // A stopped worker can still deliver a late error; ignore it.
      worker.onerror = () => {
        if (current.current !== job) return;
        finish({ problem: "The worker crashed or could not be loaded." });
      };
      worker.onmessage = ({ data }: MessageEvent<FromWorker>) => {
        if (current.current !== job) return;
        if (data.type === "started") {
          clearTimeout(job.timer);
          job.timer = setTimeout(
            () => finish({ problem: "Stopped after 5 seconds. Is there a loop that never ends?" }),
            RUN_LIMIT_MS
          );
        } else if (data.type === "output") setState(s => ({ ...s, output: s.output + data.text }));
        else if (data.type === "cut") finish({ problem: "Stopped: too much output." });
        else finish({ problem: data.error, stats: { bytes: data.bytes, ms: data.ms } });
      };
      worker.postMessage({ code, stdin } satisfies ToWorker);
    },
    [kill, finish]
  );

  const stop = useCallback(() => finish({ problem: "Stopped." }), [finish]);
  const reset = useCallback(() => {
    kill();
    setState(IDLE);
  }, [kill]);

  return { ...state, run, stop, reset };
}
