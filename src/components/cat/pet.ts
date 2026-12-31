// The one cat's small shared state: how often it was petted, and whether a page is hosting it.
import { useEffect, useSyncExternalStore } from "react";

/** Pets needed to reach the admin sign-in. */
export const DOOR_CLICKS = 10;
const KEY = "cat-pets";

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const notify = () => listeners.forEach((listener) => listener());

let count: number | null = null;
let hosts = 0;

export function readPets() {
  if (count === null) {
    try {
      count = (Number(sessionStorage.getItem(KEY)) || 0) % DOOR_CLICKS;
    } catch {
      count = 0; // private mode: the count lasts until reload
    }
  }
  return count;
}

export function writePets(next: number) {
  count = next;
  try {
    sessionStorage.setItem(KEY, String(next));
  } catch {
    /* kept in memory */
  }
  notify();
}

export const usePetCount = () => useSyncExternalStore(subscribe, readPets, () => 0);

/** True while a page shows the cat in its own layout, so the corner one stays away. */
export const useIsHosted = () => useSyncExternalStore(subscribe, () => hosts > 0, () => false);

export function useHostCat() {
  useEffect(() => {
    hosts += 1;
    notify();
    return () => {
      hosts -= 1;
      notify();
    };
  }, []);
}
