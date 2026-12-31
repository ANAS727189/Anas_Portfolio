"use client";
import { useEffect, useRef, useState, type ComponentType } from "react";
import Link from "next/link";

type Loaded = ComponentType<{ compact?: boolean }>;

/** Home page Z-- playground. The compiler is only downloaded once this is close to the screen. */
export default function ZPlayground() {
  const box = useRef<HTMLElement>(null);
  const [wanted, setWanted] = useState(false);
  const [failed, setFailed] = useState(false);
  const [Playground, setPlayground] = useState<Loaded | null>(null);

  useEffect(() => {
    if (wanted || !box.current) return;
    const observer = new IntersectionObserver(
      entries => entries.some(e => e.isIntersecting) && setWanted(true),
      { rootMargin: "100px" }
    );
    observer.observe(box.current);
    return () => observer.disconnect();
  }, [wanted]);

  useEffect(() => {
    if (!wanted || Playground || failed) return;
    import("@/components/lab/zlang/Playground").then(
      module => setPlayground(() => module.default),
      () => setFailed(true)
    );
  }, [wanted, Playground, failed]);

  return (
    <section ref={box} id="playground" className="px-4 py-8 sm:px-6">
      <span className="text-sm font-semibold uppercase tracking-wide text-blue-500 dark:text-blue-400">
        Live in your browser
      </span>
      <h3 className="mt-1 text-3xl font-bold sm:text-4xl">My compiler, running here</h3>
      <p className="mb-4 mt-2 text-muted-foreground">Z--, from source to LLVM IR. Change a line and watch.</p>
      {Playground ? (
        <Playground compact />
      ) : (
        // Same height as the loaded playground, so anchor links below it land correctly.
        <div className="flex h-[50rem] sm:h-[47.25rem] md:h-[30.5rem] flex-col items-center justify-center gap-3 rounded-xl border border-dashed text-sm text-muted-foreground">
          {failed ? (
            <p>The playground could not load.</p>
          ) : (
            <button
              type="button"
              onClick={() => setWanted(true)}
              className="rounded-md border px-4 py-2 font-medium text-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              {wanted ? "Loading…" : "Load the playground"}
            </button>
          )}
          <Link href="/lab/zlang" className="underline underline-offset-4">
            Open the full playground
          </Link>
        </div>
      )}
    </section>
  );
}
