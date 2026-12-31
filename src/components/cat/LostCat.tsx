"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import ThemedCat from "./ThemedCat";
import { meow } from "./meow";

const REDUCED = "(prefers-reduced-motion: reduce)";

const subscribeMotion = (onChange: () => void) => {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

const subscribePath = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
};

const readPath = () => {
  try {
    return decodeURI(window.location.pathname);
  } catch {
    return window.location.pathname;
  }
};

/** The 404 cat walks over to the address that broke and sits under it. */
export default function LostCat() {
  usePathname(); // re-render on client navigation
  // Empty on the server: the prerendered 404 does not know the visitor's address.
  const path = useSyncExternalStore(subscribePath, readPath, () => "");
  const reduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia(REDUCED).matches, () => false);
  const [walked, setWalked] = useState(false);
  const arrived = reduced || walked;

  const link = "underline-offset-4 hover:underline hover:decoration-wavy";

  return (
    <section className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <h1 className="text-4xl font-bold sm:text-5xl">
        404 ~ <span className="text-gray-400">dead end.</span>
      </h1>

      <div className="mt-8 w-full max-w-xl overflow-hidden">
        <p className="mx-auto min-h-10 w-fit max-w-full break-all rounded-md border border-dashed border-red-400 px-3 py-2 font-mono text-sm text-red-600 dark:text-red-400">
          {path || "…"}
        </p>

        <div className="relative h-24 border-b border-gray-200 dark:border-gray-800">
          {path && (
            <div
              className="nk-arrive absolute bottom-0"
              style={{ left: "calc(50% - 40px)" }}
              onAnimationEnd={(e) => e.target === e.currentTarget && setWalked(true)}
            >
              <button
                type="button"
                onClick={meow}
                aria-label="Pet the cat"
                className="block rounded-full"
                style={{ transform: arrived ? undefined : "scaleX(-1)" }}
              >
                <ThemedCat pose={arrived ? "sit" : "walk"} />
              </button>
            </div>
          )}
        </div>
      </div>

      <p className="mt-4 text-lg text-gray-500" aria-live="polite">
        {arrived ? "Found it. That address doesn't go anywhere." : "Hang on, checking that address."}
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
        <Link href="/" className="rounded-md bg-black px-5 py-2.5 font-medium text-white dark:bg-white dark:text-black">
          Take me home
        </Link>
        <Link href="/projects" className={link}>Projects</Link>
        <Link href="/blogs" className={link}>Blogs</Link>
        <button type="button" className={link} onClick={() => window.dispatchEvent(new CustomEvent("open-terminal"))}>
          Open terminal
        </button>
      </div>
    </section>
  );
}
