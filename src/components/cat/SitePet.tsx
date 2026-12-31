"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { PawPrint } from "lucide-react";
import PetCat from "./PetCat";
import { useIsHosted } from "./pet";

const AWAY_KEY = "site-cat-dismissed";
/** The page column is 1024px wide; the cat needs this much margin beside it to sit in full. */
const ROOM = "(min-width: 1216px)";
const BUSY = "a, button, input, textarea, select, summary, [role=button]";

/**
 * The cat's place in the bottom corner. Where there is margin it sits in it.
 * On narrower screens only its ears peek until tapped, and it ducks out of
 * the way completely when a link or control is underneath.
 */
export default function SitePet() {
  const pathname = usePathname();
  const hosted = useIsHosted();
  const [away, setAway] = useState<boolean | null>(null);
  const [roomy, setRoomy] = useState(false);
  const [up, setUp] = useState(false);
  const [covering, setCovering] = useState(false);
  const spot = useRef<HTMLDivElement>(null);
  const lower = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hidden = hosted || pathname.startsWith("/admin");

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        setAway(sessionStorage.getItem(AWAY_KEY) === "1");
      } catch {
        setAway(false);
      }
    });
    const media = window.matchMedia(ROOM);
    const update = () => setRoomy(media.matches);
    update();
    media.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame);
      media.removeEventListener("change", update);
      clearTimeout(lower.current);
    };
  }, []);

  // Is there a link or control under the corner right now?
  useEffect(() => {
    if (hidden || roomy) return;
    let timer: ReturnType<typeof setTimeout>;
    const look = () => {
      const { innerWidth: w, innerHeight: h } = window;
      const busy = [20, 48, 76].some((dx) =>
        [8, 20].some((dy) =>
          document.elementsFromPoint(w - dx, h - dy).some((el) => !spot.current?.contains(el) && el.closest(BUSY))
        )
      );
      setCovering(busy);
    };
    const soon = () => {
      clearTimeout(timer);
      timer = setTimeout(look, 150);
    };
    soon();
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", soon);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", soon);
      window.removeEventListener("resize", soon);
    };
  }, [hidden, roomy, pathname]);

  if (hidden || away === null) return null;

  const save = (value: boolean) => {
    setAway(value);
    try {
      sessionStorage.setItem(AWAY_KEY, value ? "1" : "0");
    } catch {
      /* private mode: remembered until reload */
    }
  };
  // Stays up for a while after the last touch, so ten pets are easy on a phone.
  const keepUp = () => {
    setUp(true);
    clearTimeout(lower.current);
    lower.current = setTimeout(() => setUp(false), 6000);
  };

  const full = roomy || up;
  const duck = !full && covering;

  return (
    <div
      ref={spot}
      className="pointer-events-none fixed right-3 z-30 print:hidden"
      style={{ bottom: "env(safe-area-inset-bottom)" }}
    >
      {away ? (
        <button
          type="button"
          onClick={() => save(false)}
          aria-label="Bring the cat back"
          title="Bring the cat back"
          className={`pointer-events-auto mb-2 rounded-full border border-gray-200 bg-white p-2 text-gray-400 hover:text-black dark:border-gray-800 dark:bg-black dark:hover:text-white ${duck ? "invisible" : ""}`}
        >
          <PawPrint className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : (
        <div
          className={`transition-transform duration-300 motion-reduce:transition-none ${
            full ? "translate-y-0" : duck ? "invisible translate-y-full" : "translate-y-[52px]"
          }`}
          onClickCapture={keepUp}
          onFocus={keepUp}
        >
          <PetCat roam={roomy} onDismiss={full ? () => save(true) : undefined} />
        </div>
      )}
    </div>
  );
}
