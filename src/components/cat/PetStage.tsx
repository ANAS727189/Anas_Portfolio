"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import PetArt, { Toys } from "./PetArt";
import { createPet, type Play, type PetControls } from "./engine";
import Panel from "./Panel";
import "./cat.css";

export default function PetStage({ pathname }: { pathname: string }) {
  const router = useRouter();
  const layer = useRef<HTMLDivElement>(null);
  const controls = useRef<PetControls>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; laser: boolean } | null>(null);

  useEffect(() => {
    if (!layer.current) return;
    const pet = createPet(layer.current, {
      openAdmin: () => router.push("/admin"),
      openMenu: setMenu,
    });
    controls.current = pet;
    return pet.destroy;
  }, [router]);

  useEffect(() => controls.current?.page(pathname), [pathname]);

  // The menu closes on Escape or a press elsewhere, and takes focus when it opens.
  useEffect(() => {
    if (!menu) return;
    const menuEl = layer.current?.querySelector<HTMLElement>(".cat-menu");
    menuEl?.querySelector<HTMLElement>(".cat-grid button")?.focus({ preventScroll: true });
    const close = (e: Event) => {
      if (!(e instanceof KeyboardEvent ? e.key === "Escape" : !menuEl?.contains(e.target as Node))) return;
      setMenu(null);
      if (e instanceof KeyboardEvent) layer.current?.querySelector<HTMLElement>(".cat-hit")?.focus({ preventScroll: true });
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", close);
    };
  }, [menu]);

  const play = (what: Play) => {
    setMenu(null);
    controls.current?.play(what);
  };

  // Opens above the cat, kept inside the window.
  const place = (at: { x: number; y: number }) => {
    const width = 252;
    const left = Math.min(Math.max(at.x - width / 2, 8), Math.max(8, window.innerWidth - width - 20));
    const bottom = Math.min(Math.max(window.innerHeight - at.y, 8), Math.max(8, window.innerHeight - 450));
    return { left, bottom, top: "auto" };
  };

  return (
    <div ref={layer} className="cat-layer print:hidden">
      <Toys />
      <div className="cat-body">
        <span className="cat-bounce">
          <PetArt />
        </span>
        <button type="button" className="cat-hit" aria-label="Pet the cat" aria-keyshortcuts="Shift+F10" />
        <button type="button" className="cat-toybtn" aria-label="Play with the cat">
          🧶
        </button>
      </div>
      <p className="cat-bubble" role="status" />
      {menu && <Panel laser={menu.laser} style={place(menu)} onPlay={play} onRename={(name) => controls.current?.rename(name)} onClose={() => setMenu(null)} />}
    </div>
  );
}
