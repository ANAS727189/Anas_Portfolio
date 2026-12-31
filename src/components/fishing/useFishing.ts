// When the rod comes out and goes back: hover or focus with a mouse or keys, a long press on touch.
import { useEffect, useRef } from "react";
import type { Rod } from "./rod";

const HOVER_MS = 140;
const PRESS_MS = 420;

export function useFishing(pathname: string) {
  const state = useRef({ rod: null as Rod | null, anchor: null as HTMLElement | null, wanted: false, timer: 0, idle: 0, swallow: false, touch: false, pressed: false, start: { x: 0, y: 0 }, off: null as (() => void) | null });

  const reel = () => {
    const s = state.current;
    s.wanted = false;
    clearTimeout(s.timer);
    clearTimeout(s.idle);
    s.rod?.reel();
    s.off?.();
    s.off = null;
    delete s.anchor?.dataset.fishing;
  };

  /** Reels in by itself once nobody is playing. */
  const rest = (ms: number) => {
    const s = state.current;
    clearTimeout(s.idle);
    s.idle = window.setTimeout(reel, ms);
  };

  const cast = async (anchor: HTMLElement) => {
    const s = state.current;
    if (s.wanted) return;
    s.wanted = true;
    s.anchor = anchor;
    const { castRod } = await import("./rod");
    if (!s.wanted) return;
    s.rod?.destroy();
    anchor.dataset.fishing = "";
    const rod = castRod(anchor, () => {
      if (s.rod === rod) s.rod = null;
    });
    s.rod = rod;

    // While the line is out, the pointer is the hand holding the rod.
    const move = (e: PointerEvent) => {
      if (anchor.contains(e.target as Node) && !s.pressed) return clearTimeout(s.idle);
      const nav = anchor.closest("nav")?.getBoundingClientRect().bottom ?? 80;
      // Off to the links or the buttons: done fishing.
      const r = anchor.getBoundingClientRect();
      const near = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) < r.width;
      if (e.pointerType === "mouse" && e.clientY < nav && !near) return reel();
      if (e.clientY > nav) rod.steer(e.clientX, e.clientY - 30);
      rest(6000);
    };
    const down = (e: PointerEvent) => !anchor.contains(e.target as Node) && reel();
    const key = (e: KeyboardEvent) => e.key === "Escape" && reel();
    const scrolled = window.scrollY;
    const scroll = () => Math.abs(window.scrollY - scrolled) > 40 && reel();
    const leave = (e: PointerEvent) => e.pointerType === "mouse" && reel();
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("keydown", key);
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", reel);
    document.documentElement.addEventListener("pointerleave", leave);
    s.off = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("keydown", key);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", reel);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  };

  useEffect(() => {
    const s = state.current;
    return () => {
      reel();
      s.rod?.destroy();
    };
  }, [pathname]);

  const release = () => {
    const s = state.current;
    if (!s.pressed) return;
    s.pressed = false;
    clearTimeout(s.timer);
    if (s.wanted) rest(7000);
  };

  return {
    /** True when the click was about fishing and should not navigate. */
    click(e: React.MouseEvent<HTMLAnchorElement>) {
      const s = state.current;
      if (s.swallow) {
        s.swallow = false;
        e.preventDefault();
        return true;
      }
      if (e.detail && s.touch && pathname === "/" && window.scrollY < 8) {
        e.preventDefault();
        if (s.wanted) reel();
        else {
          cast(e.currentTarget);
          rest(9000);
        }
        return true;
      }
      reel();
      return false;
    },
    props: {
      onPointerEnter(e: React.PointerEvent<HTMLAnchorElement>) {
        const s = state.current;
        if (e.pointerType !== "mouse") return;
        const el = e.currentTarget;
        clearTimeout(s.idle);
        clearTimeout(s.timer);
        s.timer = window.setTimeout(() => cast(el), HOVER_MS);
      },
      onPointerLeave(e: React.PointerEvent) {
        const s = state.current;
        if (e.pointerType !== "mouse") return;
        clearTimeout(s.timer);
        if (s.wanted) rest(6000);
      },
      onPointerDown(e: React.PointerEvent<HTMLAnchorElement>) {
        const s = state.current;
        s.touch = e.pointerType !== "mouse";
        s.swallow = false;
        if (!s.touch) return;
        const el = e.currentTarget;
        s.pressed = true;
        s.start = { x: e.clientX, y: e.clientY };
        clearTimeout(s.timer);
        s.timer = window.setTimeout(() => {
          s.swallow = true;
          navigator.vibrate?.(12);
          cast(el);
        }, PRESS_MS);
      },
      onPointerMove(e: React.PointerEvent) {
        const s = state.current;
        // A finger that wanders off before the press counts is not a press.
        if (s.pressed && !s.wanted && Math.hypot(e.clientX - s.start.x, e.clientY - s.start.y) > 14) clearTimeout(s.timer);
      },
      onPointerUp: release,
      onPointerCancel: release,
      onContextMenu(e: React.MouseEvent) {
        if (state.current.touch) e.preventDefault();
      },
      onFocus(e: React.FocusEvent<HTMLAnchorElement>) {
        if (e.currentTarget.matches(":focus-visible")) cast(e.currentTarget);
      },
      onBlur() {
        if (!state.current.touch) reel();
      },
    },
  };
}
