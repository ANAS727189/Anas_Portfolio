// What the cat remembers: pets toward the admin door (this visit) and affection (kept).

/** Pets needed to reach the admin sign-in. */
export const DOOR_CLICKS = 10;
const KEY = "cat-pets";
const LOVE_KEY = "cat-affection";

let count: number | null = null;
let love: number | null = null;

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

/** 0 to 100. Fades by about a heart a day when the cat is left alone. */
export function readAffection() {
  if (love === null) {
    love = 20;
    try {
      const saved = JSON.parse(localStorage.getItem(LOVE_KEY) ?? "null");
      if (saved) love = Math.max(0, saved.value - ((Date.now() - saved.at) / 86_400_000) * 20) || 0;
    } catch {
      /* start fresh */
    }
  }
  return love;
}

export function addAffection(amount: number) {
  love = Math.min(100, readAffection() + amount);
  try {
    localStorage.setItem(LOVE_KEY, JSON.stringify({ value: love, at: Date.now() }));
  } catch {
    /* kept in memory */
  }
}
