/* Runs the Go broker (broker.wasm) off the main thread.
 * The broker's os.* calls land in the in-memory file system below. */
"use strict";

const files = new Map(); // path -> { buf: Uint8Array, size: number }
const dirs = new Set(["."]);
const fds = new Map(); // fd -> { path, pos, append }
let nextFd = 3;

const norm = (p) => p.split("/").filter((s) => s && s !== ".").join("/") || ".";
const fsError = (code) => Object.assign(new Error(code), { code });

function statOf(path) {
  const isDir = dirs.has(path);
  const file = files.get(path);
  if (!isDir && !file) throw fsError("ENOENT");
  const size = file ? file.size : 0;
  return {
    dev: 0, ino: 0, mode: isDir ? 0o040755 : 0o100644, nlink: 1, uid: 0, gid: 0, rdev: 0,
    size, blksize: 4096, blocks: Math.ceil(size / 512), atimeMs: 0, mtimeMs: 0, ctimeMs: 0,
    isDirectory: () => isDir,
  };
}

function resize(file, size) {
  if (size > file.buf.length) {
    const grown = new Uint8Array(Math.max(size, file.buf.length * 2, 256));
    grown.set(file.buf.subarray(0, file.size));
    file.buf = grown;
  } else if (size < file.size) {
    file.buf.fill(0, size, file.size);
  }
  file.size = size;
}

const handle = (fd) => {
  const h = fds.get(fd);
  if (!h) throw fsError("EBADF");
  return h;
};

// Wraps a synchronous function in Node's callback style.
const cb = (fn) => (...args) => {
  const done = args.pop();
  let result;
  try {
    result = fn(...args);
  } catch (err) {
    done(err);
    return;
  }
  done(null, result);
};

const constants = { O_WRONLY: 1, O_RDWR: 2, O_CREAT: 64, O_EXCL: 128, O_TRUNC: 512, O_APPEND: 1024, O_DIRECTORY: 65536 };

let stdout = "";
globalThis.fs = {
  constants,
  writeSync(_fd, buf) {
    stdout += new TextDecoder().decode(buf);
    const nl = stdout.lastIndexOf("\n");
    if (nl !== -1) {
      console.log(stdout.slice(0, nl));
      stdout = stdout.slice(nl + 1);
    }
    return buf.length;
  },
  open: cb((p, flags) => {
    const path = norm(p);
    if (!dirs.has(path)) {
      if (!files.has(path)) {
        if (!(flags & constants.O_CREAT)) throw fsError("ENOENT");
        files.set(path, { buf: new Uint8Array(0), size: 0 });
      } else if (flags & constants.O_TRUNC) {
        resize(files.get(path), 0);
      }
    }
    fds.set(nextFd, { path, pos: 0, append: Boolean(flags & constants.O_APPEND) });
    return nextFd++;
  }),
  close: cb((fd) => void fds.delete(fd)),
  read: cb((fd, buffer, offset, length, position) => {
    const h = handle(fd);
    const file = files.get(h.path);
    const at = position === null ? h.pos : position;
    const n = Math.max(0, Math.min(length, file.size - at));
    buffer.set(file.buf.subarray(at, at + n), offset);
    if (position === null) h.pos += n;
    return n;
  }),
  write(fd, buffer, offset, length, position, done) {
    if (fd <= 2) return done(null, this.writeSync(fd, buffer));
    cb(() => {
      const h = handle(fd);
      const file = files.get(h.path);
      const at = h.append ? file.size : position === null ? h.pos : position;
      resize(file, Math.max(file.size, at + length));
      file.buf.set(buffer.subarray(offset, offset + length), at);
      h.pos = at + length;
      return length;
    })(done);
  },
  stat: cb((p) => statOf(norm(p))),
  lstat: cb((p) => statOf(norm(p))),
  fstat: cb((fd) => statOf(handle(fd).path)),
  mkdir: cb((p) => {
    const path = norm(p);
    if (dirs.has(path) || files.has(path)) throw fsError("EEXIST");
    dirs.add(path);
  }),
  readdir: cb((p) => {
    const prefix = norm(p) + "/";
    return [...files.keys(), ...dirs]
      .filter((k) => k.startsWith(prefix) && !k.slice(prefix.length).includes("/"))
      .map((k) => k.slice(prefix.length))
      .sort();
  }),
  ftruncate: cb((fd, size) => resize(files.get(handle(fd).path), size)),
  fsync: cb(() => {}),
};

importScripts("/lab/wasm_exec.js");

// Reads the broker's files back, byte for byte, for the page to draw.
function snapshot() {
  const segments = [];
  const offsets = {};
  for (const [path, file] of files) {
    const name = path.slice(path.lastIndexOf("/") + 1);
    const bytes = file.buf.subarray(0, file.size);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (name.endsWith(".offset") && file.size === 8) {
      offsets[name.slice(0, -7)] = Number(view.getBigUint64(0));
    }
    if (!name.endsWith(".idx")) continue;
    const logName = name.slice(0, -4) + ".log";
    const log = files.get(path.slice(0, -4) + ".log");
    if (!log) continue;
    const logView = new DataView(log.buf.buffer, log.buf.byteOffset, log.size);
    const records = [];
    for (let at = 0; at + 16 <= file.size; at += 16) {
      const offset = Number(view.getBigUint64(at));
      const pos = Number(view.getBigUint64(at + 8));
      const length = logView.getUint32(pos);
      const message = new TextDecoder().decode(log.buf.subarray(pos + 4, pos + 4 + length));
      records.push({ offset, pos, length, message });
    }
    const base = /-(\d+)\.idx$/.exec(name);
    segments.push({ base: base ? Number(base[1]) : 0, logName, idxName: name, logBytes: log.size, idxBytes: file.size, records });
  }
  segments.sort((a, b) => a.base - b.base);
  return { segments, offsets };
}

const ready = (async () => {
  const go = new Go();
  const response = await fetch("/lab/broker.wasm");
  if (!response.ok) throw new Error("Could not load broker.wasm (" + response.status + ")");
  const { instance } = await WebAssembly.instantiate(await response.arrayBuffer(), go.importObject);
  go.run(instance);
})();

self.onmessage = async ({ data: { id, op, args = [] } }) => {
  try {
    await ready;
    let result;
    if (op === "reset") {
      globalThis.brokerCall("close");
      files.clear();
      fds.clear();
      result = globalThis.brokerCall("open");
    } else if (op === "restart") {
      const closed = globalThis.brokerCall("close");
      result = closed.error ? closed : globalThis.brokerCall("open");
    } else {
      result = globalThis.brokerCall(op, ...args);
    }
    if (!result) throw new Error("The broker stopped. Reload the page.");
    self.postMessage({ id, result, state: snapshot() });
  } catch (err) {
    self.postMessage({ id, result: { error: String((err && err.message) || err) } });
  }
};
