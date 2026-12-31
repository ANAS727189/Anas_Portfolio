// Types for the vendored wasm.js (written for this site, not part of Z-Studio).
import type { Diagnostic } from "./compile";

export function compileToWasm(source: string): { wasm: Uint8Array<ArrayBuffer> | null; diagnostics: Diagnostic[] };
