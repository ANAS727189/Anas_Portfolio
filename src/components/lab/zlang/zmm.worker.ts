// Compiles to WebAssembly and runs it off the main thread, so the page can kill a program that never ends.
import { compileToWasm } from "@/lib/zlang/wasm.js";
import { runWasm } from "@/lib/zlang/wasm-runtime.js";

const MAX_OUTPUT = 20_000;

export type ToWorker = { code: string; stdin: string };
export type FromWorker =
  | { type: "started" }
  | { type: "output"; text: string }
  | { type: "cut" }
  | { type: "end"; error: string | null; bytes: number; ms: number };

const send = (message: FromWorker) => postMessage(message);

onmessage = ({ data }: MessageEvent<ToWorker>) => {
  send({ type: "started" });
  let bytes = 0;
  const startedAt = performance.now();
  const end = (error: string | null) => send({ type: "end", error, bytes, ms: performance.now() - startedAt });
  try {
    const { wasm, diagnostics } = compileToWasm(data.code);
    if (!wasm) {
      const first = diagnostics[0];
      return end(first ? `Line ${first.line}: ${first.message}` : "The program did not compile.");
    }
    bytes = wasm.length;
    let size = 0;
    const { error } = runWasm(wasm, {
      stdin: data.stdin,
      write: (text: string) => {
        if (size > MAX_OUTPUT) return;
        send({ type: "output", text: text.slice(0, MAX_OUTPUT - size) });
        size += text.length;
        if (size > MAX_OUTPUT) send({ type: "cut" });
      },
    });
    end(error);
  } catch (error) {
    console.error(error);
    end("This browser could not run the WebAssembly. Updating it may help.");
  }
};
