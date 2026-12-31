"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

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

/** The site cat jumps up to the ledge under the address that broke. */
export default function LostCat() {
  usePathname(); // re-render on client navigation
  // Empty on the server: the prerendered 404 does not know the visitor's address.
  const path = useSyncExternalStore(subscribePath, readPath, () => "");
  const [arrived, setArrived] = useState(false);
  // The cat says when it gets there; the timer covers a cat that is busy or calm.
  useEffect(() => {
    const done = () => setArrived(true);
    const timer = setTimeout(done, 5000);
    window.addEventListener("cat:arrived", done);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("cat:arrived", done);
    };
  }, []);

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

        <div className="h-32 border-b border-gray-200 dark:border-gray-800" />
        {/* Where the cat perches. */}
        {path && <div data-cat-ledge aria-hidden="true" className="h-0 w-full" />}
      </div>

      <p className="mt-4 text-lg text-gray-500" aria-live="polite">
        {arrived ? "That address doesn't go anywhere." : "Hang on, checking that address."}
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
