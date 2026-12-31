'use client';

import { useCallback, useEffect, useState } from 'react';
import { Activity, AlertTriangle, ArrowUpRight, CheckCircle2, Github, RefreshCw, XCircle } from 'lucide-react';
import CheckedAgo from '@/components/status/CheckedAgo';
import Incidents, { type Row } from '@/components/status/Incidents';
import Latency from '@/components/status/Latency';
import { recordedDays, uptime, uptimeDay, type Entry } from '@/components/status/stats';
import { TONE, type Code } from '@/components/status/tone';
import UptimeBars from '@/components/status/UptimeBars';
import type { HistoryState, ServiceStatus } from '@/lib/status';
import { api, errorText } from './api';
import { Button, Empty, Loading, Note, PageHeader } from './ui';

interface Report {
  services: ServiceStatus[];
  checkedAt: string;
  history: HistoryState;
}

const GROUPS = [
  { kind: 'demo', title: 'Live demos' },
  { kind: 'source', title: 'Source repositories' },
] as const;

/** Scheduled runs are every 15 minutes; GitHub often delays them, so allow slack. */
const STALE_MS = 90 * 60_000;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function banner(services: ServiceStatus[]) {
  const down = services.filter((s) => s.result.code === 0).length;
  const degraded = services.filter((s) => s.result.code === 1).length;
  const counts = `${services.length - down - degraded} operational · ${degraded} degraded · ${down} down`;
  if (!services.length) return { code: 1 as Code, Icon: AlertTriangle, title: 'Nothing to check yet', counts };
  if (down * 2 > services.length) return { code: 0 as Code, Icon: XCircle, title: 'Major outage', counts };
  if (down) return { code: 0 as Code, Icon: XCircle, title: `Partial outage: ${plural(down, 'service')} down`, counts };
  if (degraded) return { code: 1 as Code, Icon: AlertTriangle, title: `Degraded performance: ${plural(degraded, 'service')}`, counts };
  return { code: 2 as Code, Icon: CheckCircle2, title: 'All systems operational', counts };
}

function Figure({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="a-muted text-xs">{label}</dt>
      <dd className={`text-sm font-semibold tabular-nums ${value === null ? 'a-muted' : ''}`}>{value ?? 'No data'}</dd>
    </div>
  );
}

function Service({ service, entry, now }: { service: ServiceStatus; entry?: Entry; now: Date }) {
  const { result } = service;
  const tone = TONE[result.code];
  const times = entry?.checks.flatMap(([, , ms]) => (ms === null ? [] : [ms])) ?? [];
  const average = times.length ? `${Math.round(times.reduce((a, b) => a + b, 0) / times.length)} ms` : null;
  return (
    <li className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <a
            href={service.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold hover:underline"
          >
            {service.title}
            {service.kind === 'source' ? (
              <Github className="a-muted h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <ArrowUpRight className="a-muted h-4 w-4 shrink-0" aria-hidden="true" />
            )}
          </a>
          <p className="a-muted truncate text-xs">{service.url.replace(/^https?:\/\//, '').replace(/\/$/, '')}</p>
        </div>
        <p className={`flex shrink-0 items-center gap-2 text-sm font-semibold ${tone.text}`}>
          <span className={`h-2.5 w-2.5 rounded-full ${tone.dot}`} aria-hidden="true" />
          {tone.label}
        </p>
      </div>
      <p className="mt-1 text-sm">
        <span className="a-muted tabular-nums">{result.http === null ? 'No HTTP response' : `HTTP ${result.http}`}</span>
        {result.reason && <span className={tone.text}> · {result.reason}</span>}
      </p>
      <dl className="my-3 grid grid-cols-3 gap-x-3 gap-y-2 sm:grid-cols-6">
        <Figure label="Response now" value={result.ms === null ? null : `${result.ms} ms`} />
        <Figure label="Average" value={average} />
        <Figure label="Uptime 24h" value={uptimeDay(entry, now)} />
        <Figure label="7 days" value={uptime([entry], now, 7)} />
        <Figure label="30 days" value={uptime([entry], now, 30)} />
        <Figure label="90 days" value={uptime([entry], now, 90)} />
      </dl>
      <UptimeBars title={service.title} entry={entry} now={now} />
      <details className="mt-3" open={result.code !== 2}>
        <summary className="a-muted cursor-pointer text-xs font-semibold">Response time chart</summary>
        <div className="mt-2">
          <Latency entry={entry} />
        </div>
      </details>
    </li>
  );
}

/** Fetched from an authenticated route, so signed-out visitors get none of it. */
export default function StatusSection() {
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  const [onlyProblems, setOnlyProblems] = useState(false);

  const load = useCallback(async (fresh = false) => {
    setBusy(true);
    setError('');
    try {
      setReport(await api<Report>(fresh ? 'status?fresh=1' : 'status'));
    } catch (problem) {
      setError(errorText(problem));
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    // Deferred a tick so the effect itself sets no state.
    const timer = window.setTimeout(() => load());
    return () => window.clearTimeout(timer);
  }, [load]);

  const services = report?.services ?? [];
  const history = report?.history.state === 'ok' ? report.history.history : null;
  // A changed URL is a different service, so its old record does not count.
  const entryFor = (service: ServiceStatus) => {
    const entry = history?.targets[service.id];
    return entry?.url === service.url ? entry : undefined;
  };
  const now = new Date();
  const entries = services.map(entryFor);
  const problems = services.filter((s) => s.result.code !== 2);
  const days = recordedDays(entries, now);
  const stale = history !== null && now.getTime() - Date.parse(history.updatedAt) > STALE_MS;

  const rows: Row[] = services.flatMap((service, i) => {
    const recorded = (entries[i]?.incidents ?? []).map((incident) => ({ ...incident, id: service.id, title: service.title }));
    const { code, reason, http } = service.result;
    if (code === 2 || recorded.some((incident) => incident.to === null)) return recorded;
    const at = Math.floor(Date.parse(report!.checkedAt) / 1000);
    return [...recorded, { id: service.id, title: service.title, from: at, to: null, code, reason, http, checks: 1, unrecorded: true }];
  });

  const state = banner(services);

  return (
    <div>
      <PageHeader title="Status" description="Health of your deployments. Only you can see this page.">
        <Button variant="secondary" onClick={() => load(true)} disabled={busy}>
          <RefreshCw size={15} aria-hidden="true" className={busy ? 'motion-safe:animate-spin' : ''} />
          {busy ? 'Checking…' : 'Refresh'}
        </Button>
      </PageHeader>
      {error && (
        <Note tone="bad" className="mb-3">
          {error}
        </Note>
      )}
      {!report && busy && <Loading rows={4} />}
      {!report && !busy && <Empty icon={Activity} title="No results to show">Use Refresh to try again.</Empty>}
      {report && (
        <>
          <div className={`st-banner ${TONE[state.code].banner}`} role="status">
            <state.Icon className="h-9 w-9 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-xl font-bold">{state.title}</p>
              <p className="st-banner-sub text-sm">
                {state.counts} · checked <CheckedAgo iso={report.checkedAt} />
              </p>
            </div>
          </div>

          {report.history.state === 'unavailable' && (
            <Note tone="warn" className="mt-3">
              The recorded history could not be loaded. Live checks above are unaffected.
            </Note>
          )}
          {report.history.state === 'collecting' && (
            <Note tone="warn" className="mt-3">
              No history has been recorded yet. Bars, uptime figures and charts fill in once the “Status check” GitHub
              workflow has run; you can start it from the repository’s Actions tab.
            </Note>
          )}
          {history && (
            <p className="a-muted mt-3 text-xs">
              History: {plural(days, 'day')} recorded since {new Date(history.since).toLocaleDateString()}, last scheduled
              check <CheckedAgo iso={history.updatedAt} />. Days without checks show as “no data”.
            </p>
          )}
          {stale && (
            <Note tone="warn" className="mt-3">
              Scheduled checks are behind. See the “Status check” workflow in the repository’s Actions tab.
            </Note>
          )}

          <dl className="a-card mt-4 grid grid-cols-3 gap-3 p-4">
            <Figure label="All services, 7 days" value={uptime(entries, now, 7)} />
            <Figure label="30 days" value={uptime(entries, now, 30)} />
            <Figure label="90 days" value={uptime(entries, now, 90)} />
          </dl>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-1" role="group" aria-label="Filter services">
              <Button variant={onlyProblems ? 'ghost' : 'secondary'} size="sm" aria-pressed={!onlyProblems} onClick={() => setOnlyProblems(false)}>
                All ({services.length})
              </Button>
              <Button variant={onlyProblems ? 'secondary' : 'ghost'} size="sm" aria-pressed={onlyProblems} onClick={() => setOnlyProblems(true)}>
                Problems ({problems.length})
              </Button>
            </div>
            <ul className="a-muted flex flex-wrap gap-x-3 gap-y-1 text-xs" aria-label="Bar colours">
              {[
                ['bg-emerald-500', 'Operational'],
                ['bg-amber-500', 'Degraded or some failures'],
                ['bg-red-500', 'Down half the day or more'],
                ['st-none', 'No data'],
              ].map(([color, label]) => (
                <li key={label} className="flex items-center gap-1.5">
                  <span className={`h-2.5 w-2.5 rounded-sm ${color}`} aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>
          </div>

          {onlyProblems && !problems.length && (
            <div className="mt-4">
              <Empty icon={CheckCircle2} title="No problems right now">Every service answered the latest check.</Empty>
            </div>
          )}
          {GROUPS.map((group) => {
            const all = services.filter((s) => s.kind === group.kind);
            const shown = onlyProblems ? all.filter((s) => s.result.code !== 2) : all;
            if (!shown.length) return null;
            const worst = Math.min(...all.map((s) => s.result.code)) as Code;
            return (
              <section key={group.kind} className="mt-5" aria-label={group.title}>
                <h3 className="mb-2 flex items-center gap-2 text-sm font-bold">
                  <span className={`h-2.5 w-2.5 rounded-full ${TONE[worst].dot}`} aria-hidden="true" />
                  {group.title}
                  <span className="a-muted font-normal">
                    {all.filter((s) => s.result.code === 2).length}/{all.length} operational
                  </span>
                </h3>
                <ul className="a-card divide-y divide-[var(--a-line)]">
                  {shown.map((service) => (
                    <Service key={service.id} service={service} entry={entryFor(service)} now={now} />
                  ))}
                </ul>
              </section>
            );
          })}

          <Incidents rows={rows} since={history?.since ?? null} now={now} />
        </>
      )}
    </div>
  );
}
