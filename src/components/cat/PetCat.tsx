"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import PetArt, { type Pose } from "./PetArt";
import { meow, purr } from "./meow";
import { DOOR_CLICKS, readPets, usePetCount, writePets } from "./pet";

const NAP_AFTER_MS = 45_000;
const LINES = [
  "mrrp?",
  "prrr…",
  "behind the ear, please.",
  "prrrrr",
  "you're persistent.",
  "there's a door, you know.",
  "keep going…",
  "two more.",
  "…fine. one more.",
  "go on, then.",
];

function useMedia(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false
  );
}

const subscribeTheme = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
};
const isDark = () => document.documentElement.classList.contains("dark");

/**
 * The cat itself: awake in light, asleep in dark, petted anywhere.
 * `roam` lets it take a few steps when there is margin to do it in.
 */
export default function PetCat({ roam = false, onDismiss }: { roam?: boolean; onDismiss?: () => void }) {
  const router = useRouter();
  const pets = usePetCount();
  const dark = useSyncExternalStore(subscribeTheme, isDark, () => false);
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const [happy, setHappy] = useState(false);
  const [bubble, setBubble] = useState("");
  const [idle, setIdle] = useState(false);
  const [step, setStep] = useState({ x: 0, walking: false });
  const artRef = useRef<SVGSVGElement>(null);
  const calm = useRef<ReturnType<typeof setTimeout>>(undefined);

  const asleep = !happy && (dark || idle);
  const pose: Pose = asleep ? "sleep" : step.walking ? "walk" : "sit";

  useEffect(() => () => clearTimeout(calm.current), []);

  // Naps when the visitor stops doing things.
  useEffect(() => {
    let timer = setTimeout(() => setIdle(true), NAP_AFTER_MS);
    const wake = () => {
      clearTimeout(timer);
      setIdle(false);
      timer = setTimeout(() => setIdle(true), NAP_AFTER_MS);
    };
    const events = ["pointerdown", "pointermove", "keydown", "scroll"] as const;
    events.forEach((type) => window.addEventListener(type, wake, { passive: true }));
    return () => {
      clearTimeout(timer);
      events.forEach((type) => window.removeEventListener(type, wake));
    };
  }, []);

  // A short stroll now and then: out, pause, and back.
  const canStroll = roam && !reduced && !asleep && !happy;
  useEffect(() => {
    if (!canStroll) return;
    let timer: ReturnType<typeof setTimeout>;
    const go = (x: number) => {
      setStep({ x, walking: true });
      timer = setTimeout(() => {
        setStep({ x, walking: false });
        timer = setTimeout(() => go(x ? 0 : -48), x ? 3000 : 12000);
      }, 1600);
    };
    timer = setTimeout(() => go(-48), 8000);
    return () => {
      clearTimeout(timer);
      // Stop where it stands rather than gliding on without legs moving.
      setStep((s) => ({ ...s, walking: false }));
    };
  }, [canStroll]);

  // Pupils follow the mouse.
  useEffect(() => {
    if (reduced || asleep) return;
    const look = (e: PointerEvent) => {
      const art = artRef.current;
      if (!art || e.pointerType !== "mouse") return;
      const box = art.getBoundingClientRect();
      const dx = e.clientX - (box.left + box.width / 2);
      const dy = e.clientY - (box.top + box.height / 3);
      const far = Math.max(Math.hypot(dx, dy), 1);
      art.style.setProperty("--look-x", `${((dx / far) * 2.4).toFixed(1)}px`);
      art.style.setProperty("--look-y", `${((dy / far) * 1.8).toFixed(1)}px`);
    };
    window.addEventListener("pointermove", look, { passive: true });
    return () => window.removeEventListener("pointermove", look);
  }, [reduced, asleep]);

  const pet = () => {
    if (asleep) purr();
    else meow();
    const next = readPets() + 1;
    if (next > DOOR_CLICKS) return; // the door is already opening
    writePets(next);
    setHappy(true);
    setIdle(false);
    setStep((s) => ({ ...s, walking: false }));
    setBubble(LINES[next - 1]);
    clearTimeout(calm.current);
    calm.current = setTimeout(() => {
      setHappy(false);
      setBubble("");
    }, 4000);
    if (next < DOOR_CLICKS) return;
    router.push("/admin");
    calm.current = setTimeout(() => {
      writePets(0);
      setHappy(false);
      setBubble("");
    }, 1500);
  };

  return (
    <div
      className="group pointer-events-none relative h-[72px] w-20 select-none transition-transform [transition-duration:1600ms] ease-linear motion-reduce:transition-none"
      style={{ transform: `translateX(${step.x}px)` }}
      onKeyDown={(e) => e.key === "Escape" && onDismiss?.()}
    >
      <p role="status" className="absolute bottom-full right-0 mb-1 w-max max-w-[11rem] text-right">
        {bubble && (
          <span className="inline-block rounded-xl rounded-br-sm border border-gray-200 bg-white px-2.5 py-1 text-xs text-gray-700 shadow-sm dark:border-gray-700 dark:bg-black dark:text-gray-200">
            {bubble}
            {/* A hint that something is filling up. */}
            {pets >= 5 && (
              <span className="mt-1 flex justify-end gap-0.5" aria-hidden="true">
                {Array.from({ length: DOOR_CLICKS }, (_, i) => (
                  <span key={i} className={`h-1 w-1 rounded-full ${i < pets ? "bg-blue-500" : "bg-gray-300 dark:bg-gray-700"}`} />
                ))}
              </span>
            )}
          </span>
        )}
      </p>

      {asleep &&
        [0, 1, 2].map((i) => (
          <span key={i} aria-hidden="true" className="pet-zzz absolute top-2 text-xs font-bold text-gray-400" style={{ right: 4 + i * 5, animationDelay: `${i}s` }}>
            z
          </span>
        ))}
      {happy && (
        <span key={pets} aria-hidden="true" className="pet-heart absolute left-1 top-0 text-sm text-pink-500">
          ♥
        </span>
      )}

      <button type="button" onClick={pet} aria-label="Pet the cat" className="pointer-events-auto block h-full w-full cursor-pointer touch-manipulation rounded-2xl">
        {/* Re-keyed per pet so the little hop replays. */}
        <span key={pets} className={`block h-full w-full ${happy ? "pet-hop" : ""}`}>
          <PetArt ref={artRef} pose={pose} happy={happy} />
        </span>
      </button>

      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Send the cat away"
          className="pointer-events-auto absolute -left-2 top-0 rounded-full border border-gray-200 bg-white p-1 text-gray-500 opacity-0 transition-opacity hover:text-black focus-visible:opacity-100 group-hover:opacity-100 dark:border-gray-800 dark:bg-black dark:hover:text-white [@media(hover:none)]:opacity-70"
        >
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
