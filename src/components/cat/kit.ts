// The little the engine hands to a routine that lives in its own file.
import type { Act, Mood } from "./rig";

export type Step = (dt: number, t: number) => boolean;

export type Kit = {
  x: number;
  y: number;
  v: number;
  vy: number;
  dir: number;
  mood: Mood | null;
  watch: { x: number; y: number } | null;
  unit: number;
  W: number;
  vw: number;
  vh: number;
  floor: () => number;
  minX: () => number;
  maxX: () => number;
  /** Where the cat can sit without covering a link or button. */
  clearSpot: () => number;
  run: (name: string, ...steps: Step[]) => void;
  /** Called once if something else takes the cat away from the current routine. */
  onLeave: (fn: () => void) => void;
  be: (act: Act) => void;
  face: (to: number) => void;
  drive: (dt: number, to: number, speed: number, stalking?: boolean) => boolean;
  hold: (act: Act, seconds: number) => Step;
  go: (to: () => number, speed: number, stalking?: boolean) => Step;
  leap: (to: () => { x: number; y: number }, height?: number) => Step;
  act: (fn: () => void) => Step;
  land: (speed: number) => void;
  say: (text: string, ms?: number) => void;
  float: (char: string, color: string, count?: number) => void;
  effect: (cls: string) => void;
  put: (toy: string, x: number, y: number, turn?: number, flip?: number) => void;
  hide: (...toys: string[]) => void;
  toy: (name: string) => HTMLElement;
  reward: (by: { food?: number; fun?: number; energy?: number; bond?: number }, note?: string) => void;
  happy: (ms: number) => void;
};
