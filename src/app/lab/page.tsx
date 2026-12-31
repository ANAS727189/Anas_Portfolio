import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LAB_DEMOS, type LabSlug } from "@/components/lab/demos";
import { generateMetadata as getMeta } from "@/config/Meta";

export function generateMetadata() {
  const base = getMeta("/lab");
  const title = "Lab | Anas Khan";
  const description = "Interactive demos of Anas Khan's systems projects that run in your browser.";
  return {
    ...base,
    title,
    description,
    keywords: undefined,
    openGraph: { ...base.openGraph, title, description },
    twitter: { ...base.twitter, title, description },
  };
}

const chip = "rounded border px-1.5 py-0.5";

/** A small drawing of what each demo does. Decorative only. */
const ART: Record<LabSlug, React.ReactNode> = {
  zlang: (
    <div className="flex flex-wrap items-center justify-center gap-1.5 font-mono text-xs">
      {["let", "x", "=", "42"].map((token, i) => (
        <span
          key={token}
          className={`${chip} border-violet-400/50 bg-violet-500/10 text-violet-700 transition-transform motion-safe:group-hover:-translate-y-1 dark:text-violet-300`}
          style={{ transitionDelay: `${i * 50}ms` }}
        >
          {token}
        </span>
      ))}
      <span className="w-full text-center text-muted-foreground">↓ store i32 42</span>
    </div>
  ),
  broker: (
    <div className="space-y-1.5 font-mono text-[10px]">
      {[8, 8, 5].map((filled, row) => (
        <div key={row} className="flex gap-1">
          {Array.from({ length: 8 }, (_, i) => (
            <span
              key={i}
              className={`h-4 w-4 rounded-sm transition-colors ${
                i < filled ? "bg-amber-500/70" : "border border-dashed border-amber-500/50 group-hover:bg-amber-500/40"
              }`}
              style={{ transitionDelay: `${i * 40}ms` }}
            />
          ))}
        </div>
      ))}
    </div>
  ),
  crdt: (
    <div className="flex w-full items-center justify-center font-mono text-xs">
      <span className={`${chip} border-sky-500/50 bg-sky-500/10`}>A|</span>
      <span className="h-px w-10 bg-sky-500 transition-all group-hover:w-6" />
      <span className="w-0 text-center text-rose-500 opacity-0 transition-all group-hover:w-8 group-hover:opacity-100">✕</span>
      <span className="h-px w-10 bg-emerald-500 transition-all group-hover:w-6" />
      <span className={`${chip} border-emerald-500/50 bg-emerald-500/10`}>B|</span>
    </div>
  ),
};

export default function LabPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10">
      <p className="font-mono text-sm text-blue-500 dark:text-blue-400">~/lab</p>
      <h1 className="mt-1 text-4xl font-bold tracking-tight sm:text-5xl">Don&apos;t read about it. Poke it.</h1>
      <p className="mt-3 max-w-xl text-muted-foreground">
        Three ideas from my projects, running right here in your browser. Each page says what is real and what is
        simulated.
      </p>

      <ul className="mt-10 grid gap-5 md:grid-cols-3">
        {LAB_DEMOS.map((demo) => (
          <li key={demo.slug}>
            <Link
              href={demo.href}
              className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border transition hover:border-foreground/40 hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 motion-safe:hover:-translate-y-1"
            >
              <span
                aria-hidden="true"
                className="flex h-36 items-center justify-center border-b border-border bg-muted/40 px-4 [background-image:radial-gradient(hsl(var(--border))_1px,transparent_1px)] [background-size:14px_14px]"
              >
                {ART[demo.slug]}
              </span>
              <span className="flex flex-1 flex-col p-5">
                <span className="font-mono text-xs text-muted-foreground">{demo.project}</span>
                <span className="mt-1 text-xl font-semibold">{demo.title}</span>
                <span className="mt-2 flex-1 text-sm text-muted-foreground">{demo.blurb}</span>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 dark:text-blue-400">
                  {demo.action}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
