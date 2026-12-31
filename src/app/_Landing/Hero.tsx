"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Album, ArrowRight, MessagesSquare, Sparkles, Trophy } from "lucide-react";
import { socialLinks, techBadges } from "@/config/Hero";
import site from "@/data/content/site";
import { ParticleField } from "./hero/particles";
import SystemView, { type SystemHandle } from "./hero/SystemView";

const HIGHLIGHT_ICONS = { trophy: Trophy, sparkles: Sparkles };

type View = "name" | "system";

const Hero = () => {
  const { hero } = site;
  const [view, setView] = useState<View>("name");
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const nameBox = useRef<HTMLDivElement>(null);
  const system = useRef<SystemHandle>(null);
  const field = useRef<ParticleField | null>(null);
  const viewRef = useRef<View>("name");
  const seeButton = useRef<HTMLButtonElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const switched = useRef(false);

  // Sends the particles to whatever the current view needs.
  const shape = useCallback((burst: boolean) => {
    const f = field.current;
    const root = section.current;
    if (!f || !root) return;
    if (viewRef.current === "name") {
      f.showName(burst);
    } else {
      const graph = system.current?.measure(root);
      if (graph) f.showGraph(graph, burst);
    }
  }, []);

  useEffect(() => {
    const root = section.current;
    const el = canvas.current;
    const box = nameBox.current;
    if (!root || !el || !box || !el.getContext("2d")) return;

    const f = new ParticleField(el);
    field.current = f;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const html = document.documentElement;
    const isDark = () => html.classList.contains("dark");
    f.setTheme(isDark());
    f.setStill(still.matches);

    let width = 0;
    let height = 0;
    let alive = true;
    let inView = true;

    const layout = () => {
      width = root.clientWidth;
      height = root.clientHeight;
      const o = root.getBoundingClientRect();
      const r = box.getBoundingClientRect();
      f.resize(width, height);
      f.setName(hero.name.toUpperCase(), { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height }, getComputedStyle(box).fontFamily);
      shape(false);
      root.dataset.ready = "true";
    };

    const resizer = new ResizeObserver(() => {
      if (root.dataset.ready && (root.clientWidth !== width || root.clientHeight !== height)) layout();
    });
    // Wait for the web font (but never long) so the letters are sampled from the right shapes.
    Promise.race([
      document.fonts.load("800 100px 'Hanken Grotesk'").then(() => document.fonts.ready),
      new Promise((done) => setTimeout(done, 700)),
    ])
      .catch(() => {})
      .then(() => {
        if (!alive) return;
        layout();
        resizer.observe(root);
      });

    const theme = new MutationObserver(() => f.setTheme(isDark()));
    theme.observe(html, { attributes: true, attributeFilter: ["class"] });
    const sync = () => f.setVisible(inView && !document.hidden);
    const seen = new IntersectionObserver((entries) => {
      inView = entries[entries.length - 1].isIntersecting;
      sync();
    });
    seen.observe(root);
    const motion = () => f.setStill(still.matches);

    const at = (e: PointerEvent, holdMs: number) => {
      const r = root.getBoundingClientRect();
      f.poke(e.clientX - r.left, e.clientY - r.top, holdMs);
    };
    // Passive listeners only: a finger on the name still scrolls the page.
    const move = (e: PointerEvent) => {
      if (e.pointerType === "mouse") at(e, 0);
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") at(e, 450);
    };
    const leave = (e: PointerEvent) => {
      if (e.pointerType === "mouse") f.release();
    };
    root.addEventListener("pointermove", move, { passive: true });
    root.addEventListener("pointerdown", down, { passive: true });
    root.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", sync);
    still.addEventListener("change", motion);

    return () => {
      alive = false;
      f.destroy();
      field.current = null;
      delete root.dataset.ready;
      resizer.disconnect();
      theme.disconnect();
      seen.disconnect();
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerdown", down);
      root.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", sync);
      still.removeEventListener("change", motion);
    };
  }, [hero.name, shape]);

  useEffect(() => {
    viewRef.current = view;
    if (!switched.current) return;
    shape(true);
    (view === "system" ? backButton : seeButton).current?.focus({ preventScroll: true });
  }, [view, shape]);

  const show = (next: View) => {
    switched.current = true;
    setView(next);
  };

  return (
    <section ref={section} className="hero" data-view={view} aria-label="Introduction">
      <canvas ref={canvas} className="hero-canvas" aria-hidden="true" />

      <div className="hero-layer hero-name" inert={view !== "name"}>
        <p className="hero-hint" aria-hidden="true">
          <span className="hero-hint-mouse">Move your mouse through the name</span>
          <span className="hero-hint-touch">Tap the name</span>
        </p>
        <div ref={nameBox} className="hero-namebox" aria-hidden="true">
          {/* Shown only if the canvas never starts (no JavaScript, very old browser). */}
          <span>{hero.name}</span>
        </div>

        <h1 className="hero-title">
          <span className="sr-only">{hero.name}, </span>
          {hero.headline} <span>{hero.intro}.</span>
        </h1>

        <ul className="hero-chips" aria-label="Tech stack">
          {techBadges.map((tech) => (
            <li key={tech.label}>
              <Image src={tech.src} alt="" width={16} height={16} />
              {tech.label}
            </li>
          ))}
        </ul>

        <ul className="hero-badges">
          {hero.highlights.map((highlight) => {
            const Icon = HIGHLIGHT_ICONS[highlight.icon as keyof typeof HIGHLIGHT_ICONS] ?? Sparkles;
            return (
              <li key={highlight.text} data-icon={highlight.icon}>
                <Icon size={14} aria-hidden="true" /> {highlight.text}
              </li>
            );
          })}
        </ul>

        <div className="hero-actions">
          <a href={hero.resumeUrl} target="_blank" rel="noopener noreferrer" className="hero-btn hero-btn-solid">
            <Album size={18} aria-hidden="true" /> Resume / CV
          </a>
          <Link href="/contact" className="hero-btn hero-btn-ghost">
            <MessagesSquare size={18} aria-hidden="true" /> Get in touch
          </Link>
          <button ref={seeButton} type="button" onClick={() => show("system")} className="hero-btn hero-btn-see">
            See what I build <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="hero-socials">
          {socialLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={link.label}
              title={link.label}
              className={link.hoverColor}
            >
              <link.icon className="h-6 w-6" aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>

      <div className="hero-layer" inert={view !== "system"}>
        <SystemView ref={system} onBack={() => show("name")} backRef={backButton} />
      </div>
    </section>
  );
};

export default Hero;
