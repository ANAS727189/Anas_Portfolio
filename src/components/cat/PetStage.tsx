"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import PetArt, { Toys } from "./PetArt";
import { createPet, type PetControls } from "./engine";
import "./cat.css";

export default function PetStage({ pathname }: { pathname: string }) {
  const router = useRouter();
  const layer = useRef<HTMLDivElement>(null);
  const controls = useRef<PetControls>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; hearts: number; laser: boolean } | null>(null);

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
    menuEl?.querySelector("button")?.focus({ preventScroll: true });
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !menuEl?.contains(e.target as Node)) setMenu(null);
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", close);
    };
  }, [menu]);

  const play = (what: "fish" | "yarn" | "laser") => {
    setMenu(null);
    controls.current?.play(what);
  };

  return (
    <div ref={layer} className="cat-layer print:hidden">
      <Toys />
      <div className="cat-body">
        <span className="cat-flip">
          <span className="cat-bounce">
            <PetArt />
          </span>
        </span>
        <button type="button" className="cat-hit" aria-label="Pet the cat" aria-keyshortcuts="Shift+F10" />
        <button type="button" className="cat-toybtn" aria-label="Play with the cat">
          🧶
        </button>
      </div>
      <p className="cat-bubble" role="status" />
      {menu && (
        <div className="cat-menu" role="group" aria-label="Play with the cat" style={{ transform: `translate(${menu.x}px, ${menu.y}px)` }}>
          <p aria-label={`Affection ${menu.hearts} of 5`}>{"♥".repeat(menu.hearts) + "♡".repeat(5 - menu.hearts)}</p>
          <button type="button" onClick={() => play("fish")}>🐟 Feed a fish</button>
          <button type="button" onClick={() => play("yarn")}>🧶 Throw yarn</button>
          {menu.laser && <button type="button" onClick={() => play("laser")}>🔴 Laser pointer</button>}
        </div>
      )}
    </div>
  );
}
