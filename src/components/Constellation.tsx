"use client";

import React, { useEffect, useRef } from "react";

const COLORS = [
  "rgba(127,119,221,", // purple
  "rgba(93,202,165,", // teal
  "rgba(55,138,221,", // blue
  "rgba(216,90,48,", // coral
];

interface Node {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  col: string;
  alpha: number;
}

interface ConstellationProps {
  nodeCount?: number;
  maxDist?: number;
}

const createNode = (id: number): Node => ({
  id,
  x: Math.random(),
  y: Math.random(),
  vx: (Math.random() - 0.5) * 0.00028,
  vy: (Math.random() - 0.5) * 0.00028,
  r: Math.random() * 1.8 + 0.8,
  col: COLORS[Math.floor(Math.random() * COLORS.length)],
  alpha: Math.random() * 0.45 + 0.25,
});

export default function Constellation({
  nodeCount = 120,
  maxDist = 0.22,
}: ConstellationProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mouse = { x: 0.5, y: 0.5 };
    const nodes: Node[] = [];
    let width = 0;
    let height = 0;
    let t = 0;
    let rafId = 0;
    let inView = typeof IntersectionObserver === "undefined";

    // Fewer nodes on narrow screens: pair work grows with the square of the count.
    const fitNodeCount = () => {
      const scale = width < 640 ? 0.5 : width < 1024 ? 0.7 : 1;
      const target = Math.round(nodeCount * scale);
      while (nodes.length < target) nodes.push(createNode(nodes.length));
      if (nodes.length > target) {
        nodes.sort((a, b) => a.id - b.id);
        nodes.length = target;
      }
    };

    const update = () => {
      t += 0.004;
      for (const n of nodes) {
        n.x += n.vx + Math.sin(t + n.y * 9) * 0.00007;
        n.y += n.vy + Math.cos(t + n.x * 9) * 0.00007;
        if (n.x < 0) n.x = 1;
        if (n.x > 1) n.x = 0;
        if (n.y < 0) n.y = 1;
        if (n.y > 1) n.y = 0;

        const dx = n.x - mouse.x;
        const dy = n.y - mouse.y;
        if (dx * dx + dy * dy < 0.12 * 0.12) {
          n.x += dx * 0.006;
          n.y += dy * 0.006;
        }
      }
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Sorted by x, so the inner loop can stop at the first node that is too far away.
      nodes.sort((a, b) => a.x - b.x);
      ctx.lineWidth = 0.5;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = b.x - a.x;
          if (dx >= maxDist) break;
          const dy = b.y - a.y;
          const distSq = dx * dx + dy * dy;
          if (distSq >= maxDist * maxDist) continue;
          const opacity = (1 - Math.sqrt(distSq) / maxDist) * 0.3;
          ctx.beginPath();
          ctx.moveTo(a.x * width, a.y * height);
          ctx.lineTo(b.x * width, b.y * height);
          ctx.strokeStyle = (a.id < b.id ? a.col : b.col) + opacity + ")";
          ctx.stroke();
        }
      }

      for (const n of nodes) {
        ctx.beginPath();
        ctx.arc(n.x * width, n.y * height, n.r, 0, Math.PI * 2);
        ctx.fillStyle = n.col + n.alpha + ")";
        ctx.fill();
      }

      const cx = width / 2;
      const cy = height / 2;
      const pulse = 0.5 + Math.sin(t * 1.4) * 0.08;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, width * 0.42 * pulse);
      grad.addColorStop(0, "rgba(83,74,183,0.14)");
      grad.addColorStop(0.5, "rgba(29,158,117,0.05)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    };

    const loop = () => {
      update();
      render();
      rafId = requestAnimationFrame(loop);
    };

    // Animate only while on screen, in a visible tab, and motion is allowed.
    const syncLoop = () => {
      const shouldRun = inView && !document.hidden && !reducedMotion.matches;
      if (shouldRun && !rafId) {
        rafId = requestAnimationFrame(loop);
      } else if (!shouldRun && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.offsetWidth;
      height = canvas.offsetHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fitNodeCount();
      // Resizing clears the canvas, so repaint even when the loop is stopped.
      render();
    };

    // Measured on every event, so it stays correct after scroll and resize.
    const onMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - rect.left) / rect.width;
      mouse.y = (e.clientY - rect.top) / rect.height;
    };

    const parent = canvas.parentElement;
    parent?.addEventListener("mousemove", onMouseMove);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", syncLoop);
    reducedMotion.addEventListener("change", syncLoop);

    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(canvas);

    const intersectionObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver((entries) => {
            inView = entries[entries.length - 1].isIntersecting;
            syncLoop();
          })
        : null;
    intersectionObserver?.observe(canvas);

    resize();
    syncLoop();

    return () => {
      cancelAnimationFrame(rafId);
      parent?.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", syncLoop);
      reducedMotion.removeEventListener("change", syncLoop);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
    };
  }, [maxDist, nodeCount]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ zIndex: 0 }}
    />
  );
}
