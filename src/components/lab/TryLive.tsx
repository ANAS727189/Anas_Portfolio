import Link from "next/link";
import { Play } from "lucide-react";

/** "Try it live" button on project cards that have a /lab demo. */
export default function TryLive({ path, title, className = "" }: { path?: string; title: string; className?: string }) {
  if (!path?.startsWith("/lab/")) return null;
  return (
    <Link
      href={path}
      aria-label={`Try it live: ${title}`}
      className={`inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${className}`}
    >
      <Play className="h-3 w-3 fill-current" aria-hidden="true" />
      Try it live
    </Link>
  );
}
