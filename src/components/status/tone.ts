export const TONE = {
  2: { label: "Operational", dot: "bg-emerald-500", text: "text-emerald-700 dark:text-emerald-400", banner: "st-ok" },
  1: { label: "Degraded", dot: "bg-amber-500", text: "text-amber-700 dark:text-amber-400", banner: "st-warn" },
  0: { label: "Down", dot: "bg-red-500", text: "text-red-700 dark:text-red-400", banner: "st-bad" },
} as const;

export type Code = keyof typeof TONE;
