// The cat's needs, name, achievements and diary. Kept in this browser only.

export type Entry = { at: number; text: string };
export type Life = { name: string; food: number; energy: number; fun: number; bond: number; done: string[]; diary: Entry[]; at: number };

export const BADGES: Record<string, string> = {
  pet: "First head scratch",
  fed: "Dinner is served",
  yarn: "Yarn wrangler",
  feather: "Feather weight",
  mouse: "Mighty hunter",
  bird: "Bird watcher",
  climb: "Mountaineer",
  box: "If it fits, it sits",
  named: "A proper name",
  night: "Night shift",
};

/** Tricks open up as the bond grows. */
export const TRICKS = [
  { id: "five", label: "High five", bond: 10 },
  { id: "spin", label: "Spin", bond: 30 },
  { id: "belly", label: "Roll over", bond: 55 },
  { id: "zoom", label: "Zoomies", bond: 75 },
] as const;

const KEY = "cat-life";
const fresh = (): Life => ({ name: "", food: 65, energy: 85, fun: 60, bond: 12, done: [], diary: [], at: Date.now() });
const limit = (v: unknown, or: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : or);
let life: Life | null = null;
let savedAt = 0;

export function readLife() {
  if (life) return life;
  life = fresh();
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (s) {
      const hours = Math.max(0, (Date.now() - (Number(s.at) || Date.now())) / 3_600_000);
      life = {
        name: typeof s.name === "string" ? s.name.slice(0, 16) : "",
        food: Math.max(15, limit(s.food, 65) - hours * 8),
        energy: Math.min(100, limit(s.energy, 85) + hours * 30),
        fun: Math.max(20, limit(s.fun, 60) - hours * 6),
        bond: Math.max(0, limit(s.bond, 12) - hours * 0.4),
        done: Array.isArray(s.done) ? s.done.filter((d: unknown) => typeof d === "string" && d in BADGES) : [],
        diary: Array.isArray(s.diary) ? s.diary.filter((e: Entry) => typeof e?.text === "string").slice(0, 20) : [],
        at: Date.now(),
      };
    }
  } catch {
    /* start fresh */
  }
  return life;
}

export function saveLife(now = true) {
  if (!life || (!now && Date.now() - savedAt < 15000)) return;
  savedAt = life.at = Date.now();
  try {
    localStorage.setItem(KEY, JSON.stringify(life));
  } catch {
    /* kept in memory */
  }
}

export function change(by: Partial<Record<"food" | "energy" | "fun" | "bond", number>>) {
  const l = readLife();
  for (const [k, v] of Object.entries(by) as [keyof typeof by, number][]) l[k] = limit(l[k] + v, l[k]);
  saveLife(false);
}

export function note(text: string) {
  const l = readLife();
  if (l.diary[0]?.text === text) l.diary[0].at = Date.now();
  else l.diary = [{ at: Date.now(), text }, ...l.diary].slice(0, 20);
  saveLife();
}

/** True the first time only. */
export function earn(id: keyof typeof BADGES) {
  const l = readLife();
  if (l.done.includes(id)) return false;
  l.done.push(id);
  note(`Earned “${BADGES[id]}”.`);
  return true;
}
