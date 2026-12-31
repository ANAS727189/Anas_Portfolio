// Two real Yjs documents joined by a pretend network: a queue per direction, a delay and a cable.
import * as Y from "yjs";

export type Side = 0 | 1;
export const NAMES = ["A", "B"] as const;
export const MAX_LENGTH = 600;
const SEED = "Shopping list\n- milk\n";

interface Packet {
  update: Uint8Array;
  timer?: ReturnType<typeof setTimeout>;
}

export interface Snapshot {
  online: boolean;
  /** Updates made on each side that the other side has not received yet. */
  pending: [number, number];
  bytes: [number, number];
  /** How many characters of each client's edits a replica has seen. */
  clocks: [number[], number[]];
  texts: [string, string];
}

/** The smallest single splice that turns `before` into `after`, placed at the caret. */
export function splice(before: string, after: string, caret: number) {
  const maxSuffix = Math.min(after.length - caret, before.length);
  let suffix = 0;
  while (suffix < maxSuffix && before[before.length - 1 - suffix] === after[after.length - 1 - suffix]) suffix++;
  const maxPrefix = Math.min(before.length, after.length) - suffix;
  let prefix = 0;
  while (prefix < maxPrefix && before[prefix] === after[prefix]) prefix++;
  // Never cut a surrogate pair (emoji) in half.
  if (prefix && /[\uD800-\uDBFF]/.test(before[prefix - 1])) prefix--;
  if (suffix && /[\uDC00-\uDFFF]/.test(before[before.length - suffix])) suffix--;
  return { at: prefix, remove: before.length - prefix - suffix, insert: after.slice(prefix, after.length - suffix) };
}

export function createNetwork(onChange: () => void, onRemote: (side: Side, apply: () => void) => void) {
  const docs = [new Y.Doc(), new Y.Doc()] as const;
  const texts = [docs[0].getText("t"), docs[1].getText("t")] as const;
  const queues: [Packet[], Packet[]] = [[], []];
  let online = true;
  let latency = 600;

  const seed = new Y.Doc();
  seed.getText("t").insert(0, SEED);
  const initial = Y.encodeStateAsUpdate(seed);
  docs.forEach((doc) => Y.applyUpdate(doc, initial, "remote"));
  seed.destroy();

  // Packets leave a queue strictly in order, so a later update never overtakes an earlier one.
  function pump(from: Side) {
    const head = queues[from][0];
    if (!online || !head || head.timer !== undefined) return;
    head.timer = setTimeout(() => {
      queues[from].shift();
      const to: Side = from === 0 ? 1 : 0;
      onRemote(to, () => Y.applyUpdate(docs[to], head.update, "remote"));
      // Whatever queued up behind it goes out together, as one merged update.
      if (queues[from].length > 1) {
        queues[from] = [{ update: Y.mergeUpdates(queues[from].map((p) => p.update)) }];
      }
      pump(from);
      onChange();
    }, latency);
  }

  docs.forEach((doc, i) =>
    doc.on("update", (update: Uint8Array, origin: unknown) => {
      if (origin === "remote") return;
      queues[i].push({ update });
      pump(i as Side);
      onChange();
    }),
  );

  const stop = () =>
    queues.flat().forEach((packet) => {
      clearTimeout(packet.timer);
      packet.timer = undefined;
    });

  const edit = (side: Side, at: number, remove: number, insert: string) =>
    docs[side].transact(() => {
      if (remove) texts[side].delete(at, remove);
      if (insert) texts[side].insert(at, insert);
    });

  return {
    docs,
    texts,
    edit,
    setLatency(ms: number) {
      latency = ms;
    },
    setOnline(next: boolean) {
      online = next;
      if (next) {
        pump(0);
        pump(1);
      } else stop();
      onChange();
    },
    snapshot(): Snapshot {
      const clocks = (doc: Y.Doc) => {
        const vector = Y.decodeStateVector(Y.encodeStateVector(doc));
        return docs.map((d) => vector.get(d.clientID) ?? 0);
      };
      const size = (queue: Packet[]) => queue.reduce((sum, p) => sum + p.update.length, 0);
      return {
        online,
        pending: [queues[0].length, queues[1].length],
        bytes: [size(queues[0]), size(queues[1])],
        clocks: [clocks(docs[0]), clocks(docs[1])],
        texts: [texts[0].toString(), texts[1].toString()],
      };
    },
    destroy() {
      stop();
      docs.forEach((doc) => doc.destroy());
    },
  };
}

export type Network = ReturnType<typeof createNetwork>;
