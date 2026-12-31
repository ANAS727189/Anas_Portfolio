"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const COUNT = 28;
const DOTS = Array.from({ length: COUNT }, (_, i) => {
  const angle = (i / COUNT) * Math.PI * 2 - Math.PI / 2;
  return { x: (26 + 23.5 * Math.cos(angle)).toFixed(2), y: (26 + 23.5 * Math.sin(angle)).toFixed(2) };
});
// The back of the coin: an "A" in the same dot lettering as the hero.
const LETTER = ["01110", "10001", "10001", "11111", "10001", "10001", "10001"].flatMap((row, y) =>
  [...row].flatMap((on, x) => (on === "1" ? [[x, y]] : [])),
);

/** The navbar photo: a dot ring that fills as you read, and flips to a dotted "A" on hover. */
export default function AvatarLogo() {
  const pathname = usePathname();
  const ring = useRef<SVGSVGElement>(null);

  useEffect(() => {
    let frame = 0;
    const paint = () => {
      frame = 0;
      const room = document.documentElement.scrollHeight - window.innerHeight;
      const lit = room > 0 ? Math.round(Math.min(1, window.scrollY / room) * COUNT) : 0;
      ring.current?.querySelectorAll("circle").forEach((dot, i) => dot.toggleAttribute("data-lit", i < lit));
    };
    const queue = () => {
      frame ||= requestAnimationFrame(paint);
    };
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    const grown = new ResizeObserver(queue);
    grown.observe(document.body);
    queue();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      grown.disconnect();
    };
  }, [pathname]);

  return (
    <Link
      href="/"
      aria-label="Home"
      className="avatar-logo"
      onClick={(e) => {
        // Already home: go back to the top instead of doing nothing.
        if (pathname !== "/" || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
      }}
    >
      <svg ref={ring} viewBox="0 0 52 52" className="avatar-ring" aria-hidden="true">
        {DOTS.map((dot, i) => (
          <circle key={i} cx={dot.x} cy={dot.y} r="1.6" style={{ animationDelay: `${i * 22}ms` }} />
        ))}
      </svg>
      <span className="avatar-coin">
        <Image src="/my-cartoon.png" alt="" width={48} height={48} className="avatar-face bg-blue-300 dark:bg-yellow-300" />
        <span className="avatar-face avatar-back">
          <svg viewBox="-0.5 -0.5 5 7" aria-hidden="true">
            {LETTER.map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="0.42" />
            ))}
          </svg>
        </span>
      </span>
    </Link>
  );
}
