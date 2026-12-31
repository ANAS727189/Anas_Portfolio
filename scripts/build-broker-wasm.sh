#!/usr/bin/env bash
# Rebuilds public/lab/broker.wasm and wasm_exec.js. The output is committed,
# because the Vercel build has no Go toolchain.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
GO="${GO:-$(command -v go || echo /usr/local/go/bin/go)}"
cd "$root/lab/broker-wasm"
"$GO" vet ./store
GOOS=js GOARCH=wasm "$GO" build -trimpath -ldflags="-s -w" -o "$root/public/lab/broker.wasm" .
cp "$("$GO" env GOROOT)/lib/wasm/wasm_exec.js" "$root/public/lab/wasm_exec.js"
ls -l "$root/public/lab/broker.wasm"
