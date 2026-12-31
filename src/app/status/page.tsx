import { ArrowUpRight, Github, TriangleAlert } from "lucide-react";
import BackButton from "@/components/BackButton";
import CheckedAgo from "@/components/status/CheckedAgo";
import UptimeBars from "@/components/status/UptimeBars";
import { TONE } from "@/components/status/tone";
import { generateMetadata as getMeta } from "@/config/Meta";
import { getHistory, getStatus } from "@/lib/status";

export const revalidate = 300;

export async function generateMetadata() {
  const base = getMeta("/status");
  const title = "Status | Anas Khan";
  const description = "Live checks of Anas Khan's project demos and repositories.";
  return {
    ...base,
    title,
    description,
    keywords: undefined,
    openGraph: { ...base.openGraph, title, description },
    twitter: { ...base.twitter, title, description },
  };
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default async function StatusPage() {
  const [{ services, checkedAt }, history] = await Promise.all([getStatus(), getHistory()]);
  const now = new Date();
  const down = services.filter((s) => s.result.code === 0);
  const degraded = services.filter((s) => s.result.code === 1);
  const up = services.length - down.length - degraded.length;
  const overall = down.length ? 0 : degraded.length ? 1 : 2;
  const headline = !services.length
    ? "Nothing to check yet"
    : down.length
      ? `${plural(down.length, "service")} down`
      : degraded.length
        ? `${plural(degraded.length, "service")} degraded`
        : "All systems operational";

  return (
    <section className="max-w-3xl mx-auto px-0 sm:px-4 py-10 text-gray-900 dark:text-white">
      <BackButton className="mb-6" />

      <header className="mb-8">
        <p className="text-lg text-blue-500 dark:text-blue-400 font-semibold">Live checks</p>
        <h1 className="text-4xl font-bold">Status</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Are my demos actually up? Each one is requested from the server, and broken links are listed rather than hidden.
        </p>
      </header>

      <div className="rounded-2xl border border-gray-200 dark:border-gray-800 p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="relative flex h-3 w-3 shrink-0" aria-hidden="true">
            <span className={`absolute inset-0 rounded-full opacity-60 motion-safe:animate-ping ${TONE[overall].dot}`} />
            <span className={`relative h-3 w-3 rounded-full ${TONE[overall].dot}`} />
          </span>
          <h2 className="text-2xl font-bold">{headline}</h2>
        </div>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          {up} up · {degraded.length} degraded · {down.length} down · checked <CheckedAgo iso={checkedAt} />
        </p>

        {/* One segment per service; each jumps to its row. */}
        <ul className="mt-5 flex gap-1" aria-label="Jump to a service">
          {services.map((service) => (
            <li key={service.id} className="flex-1 min-w-0">
              <a
                href={`#${service.id}`}
                title={`${service.title}: ${TONE[service.result.code].label}`}
                className="group block rounded py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500"
              >
                <span className={`block h-2 rounded-full transition-opacity group-hover:opacity-70 ${TONE[service.result.code].dot}`} />
                <span className="sr-only">
                  {service.title}: {TONE[service.result.code].label}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      {down.length > 0 && (
        <div className="mt-4 rounded-2xl border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-5">
          <h2 className="flex items-center gap-2 font-semibold text-red-700 dark:text-red-300">
            <TriangleAlert className="h-4 w-4" aria-hidden="true" />
            Broken right now
          </h2>
          <ul className="mt-2 space-y-1 text-sm">
            {down.map((service) => (
              <li key={service.id} className="break-words">
                <a href={`#${service.id}`} className="font-medium underline underline-offset-2">
                  {service.title}
                </a>
                : {service.result.reason}
              </li>
            ))}
          </ul>
        </div>
      )}

      {history.state !== "ok" && (
        <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
          {history.state === "collecting"
            ? "Collecting data: uptime bars appear after the first scheduled check has been recorded."
            : "Uptime history could not be loaded just now. The live checks above are unaffected."}
        </p>
      )}

      <ul className="mt-6 divide-y divide-gray-200 dark:divide-gray-800 rounded-2xl border border-gray-200 dark:border-gray-800">
        {services.map((service) => {
          const { result } = service;
          const tone = TONE[result.code];
          const entry = history.state === "ok" ? history.history.targets[service.id] : undefined;
          return (
            <li key={service.id} id={service.id} className="scroll-mt-24 p-4 sm:p-5 target:bg-blue-50 dark:target:bg-blue-950/30">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-semibold">
                    <a
                      href={service.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex items-center gap-1 rounded hover:text-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500"
                    >
                      {service.title}
                      {service.kind === "source" ? (
                        <Github className="h-4 w-4 text-gray-400" aria-hidden="true" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4 text-gray-400 group-hover:text-blue-500" aria-hidden="true" />
                      )}
                    </a>
                  </h3>
                  <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                    {service.kind === "source" && "Source repository · "}
                    {service.url.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone.pill}`}>{tone.label}</span>
                  {result.ms !== null && (
                    <p className="mt-1 text-xs tabular-nums text-gray-500 dark:text-gray-400">{result.ms} ms</p>
                  )}
                </div>
              </div>
              {result.reason && <p className={`mt-1 text-sm ${tone.text}`}>{result.reason}</p>}
              {history.state === "ok" && (
                <div className="mt-3">
                  <UptimeBars entry={entry?.url === service.url ? entry : undefined} now={now} />
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <p className="mt-6 text-xs leading-relaxed text-gray-500 dark:text-gray-400">
        Current status refreshes about every 5 minutes. Degraded means a response slower than 4 seconds, a refused
        automated request, or no answer within 10 seconds, which free hosting tiers often do while waking up. Uptime
        bars come from a separate scheduled check, meant to run every 15 minutes.
      </p>
    </section>
  );
}
