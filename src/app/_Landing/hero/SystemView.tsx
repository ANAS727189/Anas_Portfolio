"use client";

import { useCallback, useEffect, useRef, useState, type Ref, useImperativeHandle } from "react";
import Image from "next/image";
import { ArrowUpRight, RotateCcw, Send } from "lucide-react";
import { projectsData } from "@/data/projects/projects";
import site from "@/data/content/site";
import { along, type Graph, type Point } from "./particles";

const FEATURED = ["Z-Studio", "Lattice", "Message Broker", "ManTRIX"];

// Looked up by name, so renaming or removing one in /admin just drops its node.
// 5x7 dot letters for the miniature name that leads back to the big one.
const GLYPHS: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  N: ["10001", "11001", "11001", "10101", "10011", "10011", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
};
const MINI = [..."ANAS"].flatMap((letter, i) =>
  GLYPHS[letter].flatMap((row, y) => [...row].flatMap((on, x) => (on === "1" ? [[i * 6 + x, y]] : []))),
);

const NODES = FEATURED.flatMap((name) => {
  const project = projectsData.find((p) => p.title.toLowerCase().startsWith(name.toLowerCase()));
  const href = project?.liveLink || project?.githubLink;
  return project && href ? [{ name, href, stack: project.technologies.slice(0, 3).join(" · ") }] : [];
});

export interface SystemHandle {
  /** Lays the wires over the current DOM positions, measured from `origin`. */
  measure(origin: HTMLElement): Graph | null;
}

const curve = (a: Point, b: Point): Point[] => {
  const mid = (a[0] + b[0]) / 2;
  return Array.from({ length: 25 }, (_, i) => {
    const t = i / 24;
    const u = 1 - t;
    return [
      u * u * u * a[0] + 3 * u * u * t * mid + 3 * u * t * t * mid + t * t * t * b[0],
      u * u * u * a[1] + 3 * u * u * t * a[1] + 3 * u * t * t * b[1] + t * t * t * b[1],
    ];
  });
};

const path = (points: Point[]) => "M" + points.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L");

export default function SystemView({
  ref,
  onBack,
  backRef,
}: {
  ref: Ref<SystemHandle>;
  onBack: () => void;
  backRef: Ref<HTMLButtonElement>;
}) {
  const { hero } = site;
  const request = useRef<HTMLButtonElement>(null);
  const avatar = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLAnchorElement | null)[]>([]);
  const packet = useRef<SVGCircleElement>(null);
  const frame = useRef(0);
  const [wires, setWires] = useState<Graph["wires"]>([]);
  const [hit, setHit] = useState<number | null>(null);
  const [sending, setSending] = useState(false);

  useImperativeHandle(ref, () => ({
    measure(origin) {
      const o = origin.getBoundingClientRect();
      const box = (el: Element) => {
        const r = el.getBoundingClientRect();
        return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
      };
      if (!request.current || !avatar.current) return null;
      const you = box(request.current);
      const me = box(avatar.current);
      const circle = { x: me.x + me.w / 2, y: me.y + me.h / 2, r: me.w / 2 };
      const found = cards.current.slice(0, NODES.length).flatMap((c) => (c ? [{ ...box(c), r: 12 }] : []));
      const stacked = window.matchMedia("(max-width: 767px)").matches;
      const list: Graph["wires"] = stacked
        ? [
            { request: true, points: curve([you.x + you.w / 2, you.y + you.h], [circle.x, me.y]) },
            // A trunk down the left gutter with a branch into each card.
            ...found.map((c) => {
              const gutter = c.x - 16;
              const y = c.y + c.h / 2;
              return {
                request: false,
                points: [
                  [me.x, circle.y],
                  [gutter, circle.y],
                  [gutter, y],
                  [c.x, y],
                ] as Point[],
              };
            }),
          ]
        : [
            { request: true, points: curve([you.x + you.w, you.y + you.h / 2], [circle.x - circle.r * 0.7, circle.y + circle.r * 0.7]) },
            ...found.map((c) => ({ request: false, points: curve([me.x + me.w, circle.y], [c.x, c.y + c.h / 2]) })),
          ];
      setWires(list);
      return { circle, wires: list, cards: [...found, { ...you, r: 12 }] };
    },
  }));

  const cancel = useCallback(() => {
    cancelAnimationFrame(frame.current);
    packet.current?.setAttribute("opacity", "0");
    setSending(false);
  }, []);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const send = () => {
    if (sending || !NODES.length || wires.length < NODES.length + 1) return;
    let target = Math.floor(Math.random() * NODES.length);
    if (target === hit && NODES.length > 1) target = (target + 1) % NODES.length;
    setHit(null);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setHit(target);
      return;
    }
    setSending(true);
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1100;
      const dot = packet.current;
      if (!dot) return;
      if (t >= 1) {
        dot.setAttribute("opacity", "0");
        setSending(false);
        setHit(target);
        return;
      }
      const inbound = t < 0.45;
      const [x, y] = along(wires[inbound ? 0 : target + 1].points, inbound ? t / 0.45 : (t - 0.45) / 0.55);
      dot.setAttribute("cx", String(x));
      dot.setAttribute("cy", String(y));
      dot.setAttribute("opacity", "1");
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };

  const reached = hit === null ? null : NODES[hit];

  return (
    <div className="hero-system">
      <svg className="hero-wires" aria-hidden="true">
        {wires.map((w, i) => (
          <path
            key={i}
            d={path(w.points)}
            data-request={w.request || undefined}
            data-hit={(!w.request && hit === i - 1) || undefined}
          />
        ))}
        <circle ref={packet} r="7" opacity="0" className="hero-packet" />
      </svg>

      <button
        ref={backRef}
        type="button"
        onClick={() => {
          cancel();
          onBack();
        }}
        className="hero-mini"
        aria-label="Back to my name"
        title="Back to my name"
      >
        <RotateCcw size={13} aria-hidden="true" />
        <svg viewBox="-0.5 -0.5 23 7" aria-hidden="true">
          {MINI.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="0.42" style={{ animationDelay: `${x * 30}ms` }} />
          ))}
        </svg>
      </button>

      <div className="hero-sys-copy">
        <p className="hero-sys-title">
          Hi, I&apos;m {hero.name}.<span>I build systems.</span>
        </p>
        <p className="hero-sys-text">
          {hero.intro}, {hero.outro}
        </p>
      </div>

      <div className="hero-sys-you">
        <button ref={request} type="button" onClick={send} className="hero-node hero-node-you">
          <strong>
            <Send size={14} aria-hidden="true" /> Send a request
          </strong>
          <small>{sending ? "in flight…" : "see where it lands"}</small>
        </button>
        <p className="hero-reply" role="status">
          {reached && (
            <a href={reached.href} target="_blank" rel="noopener noreferrer">
              200 OK from {reached.name}. Open it <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          )}
        </p>
      </div>

      <div className="hero-sys-me">
        <div ref={avatar} className="hero-avatar">
          <Image src={hero.avatar} alt={hero.name} width={160} height={160} sizes="160px" />
        </div>
        <p>
          <strong>{hero.name.toLowerCase().replace(/\s+/g, "-")}-service</strong>
          <small>healthy · open to work</small>
        </p>
      </div>

      <ul className="hero-sys-projects" aria-label="Featured projects">
        {NODES.map((node, i) => (
          <li key={node.name}>
            <a
              ref={(el) => {
                cards.current[i] = el;
              }}
              href={node.href}
              target="_blank"
              rel="noopener noreferrer"
              className="hero-node"
              data-hit={hit === i || undefined}
            >
              <strong>{node.name}</strong>
              <small>{node.stack}</small>
              <i aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
