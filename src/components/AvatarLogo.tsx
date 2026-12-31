"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useFishing } from "@/components/fishing/useFishing";

const COUNT = 28;
const DOTS = Array.from({ length: COUNT }, (_, i) => {
  const angle = (i / COUNT) * Math.PI * 2 - Math.PI / 2;
  return { x: (26 + 23.5 * Math.cos(angle)).toFixed(2), y: (26 + 23.5 * Math.sin(angle)).toFixed(2) };
});
/** The navbar photo: a dot ring that fills as you read, and a fishing rod tucked behind it. */
export default function AvatarLogo() {
  const pathname = usePathname();
  const ring = useRef<SVGSVGElement>(null);
  const fishing = useFishing(pathname);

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
      draggable={false}
      {...fishing.props}
      onClick={(e) => {
        if (fishing.click(e)) return;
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
        <Image src="/my-cartoon.png" alt="" width={48} height={48} draggable={false} className="avatar-face bg-blue-300 dark:bg-yellow-300" />
      </span>
    </Link>
  );
}
