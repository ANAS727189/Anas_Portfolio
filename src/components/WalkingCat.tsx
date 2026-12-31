"use client";
import { useEffect, useRef } from "react";
import CatSVG, { CAT_PALETTES, type CatVariant } from "@/components/cat/CatSVG";
import { meow } from "@/components/cat/meow";

export type { CatVariant };

const CAT_W  = 80;
const FACE_R = 32;
const FACE_L = 44;
const SPEED  = 110;

interface WalkingCatProps {
  variant?: CatVariant;
}

export default function WalkingCat({ variant = "black" }: WalkingCatProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const catRef       = useRef<HTMLDivElement>(null);
  const innerRef     = useRef<HTMLDivElement>(null);
  const timerRef     = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isActiveRef  = useRef(true);
  const palette      = CAT_PALETTES[variant];

  const setPoseClass = (p: "walk" | "sit") => {
    if (innerRef.current) {
      const g = innerRef.current.querySelector("g[class^='nk-']") as SVGGElement | null;
      if (g) g.setAttribute("class", `nk-${p}`);
    }
  };

  const setPos = (l: number, transition: string) => {
    if (!catRef.current) return;
    catRef.current.style.transition = transition;
    catRef.current.style.left = `${l}px`;
  };

  const setFacing = (sx: number, transition: string) => {
    if (!innerRef.current) return;
    innerRef.current.style.transition = transition;
    innerRef.current.style.transform = `scaleX(${sx})`;
  };

  const after = (ms: number, fn: () => void) => {
    timerRef.current = setTimeout(fn, ms);
  };

  useEffect(() => {
    const W = () => containerRef.current?.offsetWidth ?? 800;

    const clearTimer = () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const pauseMotion = () => {
      clearTimer();
      if (catRef.current) {
        const currentLeft = parseFloat(getComputedStyle(catRef.current).left || "0");
        catRef.current.style.transition = "none";
        catRef.current.style.left = `${currentLeft}px`;
      }
      setPoseClass("sit");
    };

    const peek_right = () => {
      if (!isActiveRef.current) return;
      setFacing(1, "none");
      setPos(W() - FACE_R, "none");
      setPoseClass("sit");
      after(1600, enter_right);
    };

    const enter_right = () => {
      if (!isActiveRef.current) return;
      setFacing(1, "transform 0.25s ease");
      after(160, () => {
        if (!isActiveRef.current) return;
        setPoseClass("walk");
        setPos(W() - CAT_W, "left 500ms ease-out");
        after(600, walk_left);
      });
    };

    const walk_left = () => {
      if (!isActiveRef.current) return;
      const startL = W() - CAT_W;
      const endL   = -CAT_W;
      const dur    = Math.round(((startL - endL) / SPEED) * 1000);
      setPos(endL, `left ${dur}ms linear`);
      after(dur, peek_left);
    };

    const peek_left = () => {
      if (!isActiveRef.current) return;
      setFacing(-1, "none");
      setPos(-CAT_W, "none");
      setPoseClass("sit");
      after(120, () => setPos(-FACE_L, "left 220ms ease-out"));
      after(1600, enter_left);
    };

    const enter_left = () => {
      if (!isActiveRef.current) return;
      setFacing(-1, "transform 0.25s ease");
      after(160, () => {
        if (!isActiveRef.current) return;
        setPoseClass("walk");
        setPos(0, "left 500ms ease-out");
        after(600, walk_right);
      });
    };

    const walk_right = () => {
      if (!isActiveRef.current) return;
      const endL = W();
      const dur  = Math.round((endL / SPEED) * 1000);
      setPos(endL, `left ${dur}ms linear`);
      after(dur, peek_right);
    };

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let inView = typeof IntersectionObserver === "undefined";

    // Reduced motion: a still, sitting cat in the bottom-right corner.
    const restCat = () => {
      clearTimer();
      setFacing(1, "none");
      setPos(0, "none");
      if (catRef.current) catRef.current.style.left = `calc(100% - ${CAT_W}px)`;
      setPoseClass("sit");
    };

    const startMotion = () => {
      if (reducedMotion.matches) {
        restCat();
        return;
      }
      clearTimer();
      timerRef.current = setTimeout(peek_right, 200);
    };

    const onPreferenceChange = () => {
      if (reducedMotion.matches) restCat();
      else if (inView) startMotion();
    };
    reducedMotion.addEventListener("change", onPreferenceChange);

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              inView = entry.isIntersecting;
              if (entry.isIntersecting) {
                isActiveRef.current = true;
                startMotion();
              } else {
                isActiveRef.current = false;
                pauseMotion();
              }
            },
            { threshold: 0.05 }
          )
        : null;

    if (observer && containerRef.current) {
      observer.observe(containerRef.current);
    } else {
      startMotion();
    }

    return () => {
      clearTimer();
      observer?.disconnect();
      reducedMotion.removeEventListener("change", onPreferenceChange);
    };
  }, []);

  return (
    // "clip" rather than "hidden": focusing the off-screen cat must not scroll the box.
    <div
      ref={containerRef}
      style={{ position: "absolute", inset: 0, overflow: "clip", pointerEvents: "none", zIndex: 20 }}
    >
      <div ref={catRef} style={{ position: "absolute", bottom: 12, left: 0, willChange: "left" }}>
        <div ref={innerRef} style={{ willChange: "transform" }}>
          {/* Only the body takes clicks, so content around the cat stays usable. */}
          <button
            type="button"
            onClick={meow}
            aria-label="Pet the cat"
            className="pointer-events-auto block cursor-pointer rounded-full focus-visible:outline focus-visible:outline-2"
          >
            <CatSVG pose="sit" palette={palette} />
          </button>
        </div>
      </div>
    </div>
  );
}