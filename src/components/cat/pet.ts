// Pets toward the admin door, counted for this visit.

/** Pets needed to reach the admin sign-in. */
export const DOOR_CLICKS = 10;
const KEY = "cat-pets";

let count: number | null = null;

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
}
