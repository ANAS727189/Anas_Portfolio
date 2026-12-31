import Link from "next/link";
import type { ReactNode } from "react";

/** Shared header and layout for every /lab demo page. */
export default function LabFrame({
  title,
  lead,
  sourceUrl,
  children,
}: {
  title: string;
  lead: string;
  sourceUrl: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10">
      <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
        <Link href="/lab" className="hover:text-foreground">← Lab</Link>
        <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="hover:text-foreground">
          Source ↗
        </a>
      </div>
      <h1 className="mt-4 text-3xl font-bold tracking-tight">{title}</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">{lead}</p>
      <div className="mt-8">{children}</div>
    </div>
  );
}
