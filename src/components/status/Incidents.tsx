import { History as HistoryIcon } from "lucide-react";
import { duration, when, type Incident } from "./stats";
import { TONE, type Code } from "./tone";

export type Row = Incident & { id: string; title: string; unrecorded?: boolean };

function Item({ item, now }: { item: Row; now: Date }) {
  const tone = TONE[item.code as Code];
  const ongoing = item.to === null;
  return (
    <li className="st-event">
      <span className={`st-event-dot ${tone.dot}`} aria-hidden="true" />
      <p className="text-sm font-semibold">
        {item.title} · <span className={tone.text}>{item.code === 0 ? "Outage" : "Degraded"}</span>
        {ongoing && <span className="ml-2 rounded-full border border-current px-2 py-px text-xs">Ongoing</span>}
      </p>
      <p className="text-sm">
        {item.reason ?? "Cause not recorded"}
        {item.http !== null && !item.reason?.includes("HTTP") && ` (HTTP ${item.http})`}
      </p>
      <p className="a-muted text-xs tabular-nums">
        {item.unrecorded ? (
          "Seen by the live check just now; not in the recorded history yet."
        ) : (
          <>
            Started {when(item.from)}
            {item.to !== null && ` · recovered ${when(item.to)}`} · {ongoing ? "lasting" : "lasted"} about{" "}
            {duration((item.to ?? now.getTime() / 1000) - item.from)} · {item.checks}{" "}
            {item.checks === 1 ? "check" : "checks"} affected
          </>
        )}
      </p>
    </li>
  );
}

export default function Incidents({ rows, since, now }: { rows: Row[]; since: string | null; now: Date }) {
  // Ongoing first, then newest.
  const sorted = [...rows].sort((a, b) => Number(b.to === null) - Number(a.to === null) || b.from - a.from);
  return (
    <section className="a-card mt-6 p-4 sm:p-5" aria-labelledby="incidents-title">
      <h3 id="incidents-title" className="flex items-center gap-2 font-bold">
        <HistoryIcon size={16} aria-hidden="true" /> Incident history
      </h3>
      <p className="a-muted mb-3 text-xs">
        {since
          ? `Built from recorded checks since ${new Date(since).toLocaleDateString()}. Times are those of the checks, so approximate.`
          : "No checks have been recorded yet, so there is no past to show."}
      </p>
      {sorted.length ? (
        <ol className="st-timeline">
          {sorted.map((item) => (
            <Item key={`${item.id}-${item.from}`} item={item} now={now} />
          ))}
        </ol>
      ) : (
        since && <p className="text-sm">No incidents recorded in that time.</p>
      )}
    </section>
  );
}
