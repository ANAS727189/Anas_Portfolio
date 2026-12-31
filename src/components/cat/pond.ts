// What the fishing rod and the cat share: one live object per cast, handed over with a "cat:fish" event.

export const CATCHES = ["minnow", "chonk", "puffer", "golden", "gator", "octopus", "boot", "duck", "bottle"] as const;
export type CatchId = (typeof CATCHES)[number];

/** A one-off moment for the drawing to act out. */
export type Cue = "puff" | "snap" | "squeak" | "ink" | "pop" | "wrap" | null;

export type Line = {
  // Written by the rod.
  id: CatchId;
  x: number; // the hook, in viewport pixels
  y: number;
  reeling: boolean;
  done: boolean; // put away
  // Written by the cat.
  cat: boolean; // it is coming
  weight: number; // 0..1, how much of a cat is hanging on
  carried: { x: number; y: number; turn: number; flip: number; size: number } | null; // off the hook
  eaten: boolean;
  cue: Cue;
  kick: { x: number; y: number } | null; // a swat
};

export const newLine = (id: CatchId): Line => ({
  id, x: -999, y: -999, reeling: false, done: false, cat: false, weight: 0, carried: null, eaten: false, cue: null, kick: null,
});
