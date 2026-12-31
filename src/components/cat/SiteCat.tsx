"use client";
import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";
import ThemedCat from "./ThemedCat";
import { meow } from "./meow";

const IDLE_MS = 45_000;
const AWAKE_MS = 4_000;
const DISMISS_KEY = "site-cat-dismissed";
const ACTIVITY = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;

type Mood = "away" | "asleep" | "awake";

const isDismissed = () => {
  try {
    return sessionStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
};

/** Curls up in the corner when the visitor goes idle, and wakes when they return. */
export default function SiteCat() {
  const [mood, setMood] = useState<Mood>("away");
  const [dismissed, setDismissed] = useState(false);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (dismissed || isDismissed()) return;
    let timer: ReturnType<typeof setTimeout>;
    const arm = () => {
      clearTimeout(timer);
      if (!document.hidden) timer = setTimeout(() => setMood("asleep"), IDLE_MS);
    };
    const onActivity = () => {
      setMood((m) => (m === "asleep" ? "awake" : m));
      arm();
    };
    const options = { passive: true, capture: true };
    ACTIVITY.forEach((type) => window.addEventListener(type, onActivity, options));
    document.addEventListener("visibilitychange", arm);
    arm();
    return () => {
      clearTimeout(timer);
      ACTIVITY.forEach((type) => window.removeEventListener(type, onActivity, options));
      document.removeEventListener("visibilitychange", arm);
    };
  }, [dismissed]);

  // Leave again shortly after waking, unless the visitor is hovering or focused on it.
  useEffect(() => {
    if (mood !== "awake" || held) return;
    const timer = setTimeout(() => setMood("away"), AWAKE_MS);
    return () => clearTimeout(timer);
  }, [mood, held]);

  const dismiss = useCallback(() => {
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* private mode: dismissal lasts until reload */
    }
    setDismissed(true);
    setHeld(false);
    setMood("away");
  }, []);

  if (dismissed || mood === "away") return null;

  return (
    <div
      className="pointer-events-none fixed right-4 z-30 flex flex-col items-end print:hidden"
      style={{ bottom: "calc(0.5rem + env(safe-area-inset-bottom))" }}
    >
      {mood === "asleep" ? (
        <div className="relative" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="nk-zzz absolute -top-1 font-hanken-grotesk text-xs font-bold text-gray-400"
              style={{ left: 16 - i * 4, animationDelay: `${i}s` }}
            >
              z
            </span>
          ))}
          <ThemedCat pose="sleep" size={68} />
        </div>
      ) : (
        <div
          className="pointer-events-auto relative"
          onPointerEnter={() => setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={() => setHeld(false)}
          onKeyDown={(e) => e.key === "Escape" && dismiss()}
        >
          <button
            type="button"
            onClick={dismiss}
            aria-label="Stop the cat from napping here"
            className="absolute -left-3 -top-3 rounded-full border border-gray-200 bg-white p-1.5 text-gray-500 hover:text-black dark:border-gray-800 dark:bg-black dark:hover:text-white"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
          <button type="button" onClick={meow} aria-label="Pet the cat" className="block rounded-full">
            <ThemedCat pose="sit" size={60} />
          </button>
        </div>
      )}
    </div>
  );
}
