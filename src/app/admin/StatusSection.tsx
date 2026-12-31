'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight, Github } from 'lucide-react';
import { Button } from '@/components/ui/button';
import CheckedAgo from '@/components/status/CheckedAgo';
import UptimeBars from '@/components/status/UptimeBars';
import { TONE } from '@/components/status/tone';
import type { HistoryState, ServiceStatus } from '@/lib/status';
import { api, errorText } from './api';

interface Report {
  services: ServiceStatus[];
  checkedAt: string;
  history: HistoryState;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Fetched from an authenticated route, so signed-out visitors get none of it. */
export default function StatusSection() {
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);

  const load = useCallback(async () => {
    setBusy(true);
    setError('');
    try {
      setReport(await api<Report>('status'));
    } catch (problem) {
      setError(errorText(problem));
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const services = report?.services ?? [];
  const history = report?.history;
  const down = services.filter((s) => s.result.code === 0).length;
  const degraded = services.filter((s) => s.result.code === 1).length;
  const overall = down ? 0 : degraded ? 1 : 2;
  const now = new Date();

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Status</h2>
        <Button variant="outline" onClick={load} disabled={busy}>
          {busy ? 'Checking…' : 'Refresh'}
        </Button>
      </div>
      {error && <p role="alert" className="mb-3 text-sm text-rose-600 dark:text-rose-400">{error}</p>}
      {report && (
        <>
          <div className="rounded-2xl border border-gray-200 p-5 dark:border-gray-800">
            <p className="flex items-center gap-3 text-lg font-bold">
              <span className={`h-3 w-3 shrink-0 rounded-full ${TONE[overall].dot}`} aria-hidden="true" />
              {!services.length
                ? 'Nothing to check yet'
                : down
                  ? `${plural(down, 'service')} down`
                  : degraded
                    ? `${plural(degraded, 'service')} degraded`
                    : 'All systems operational'}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              {services.length - down - degraded} up · {degraded} degraded · {down} down · checked{' '}
              <CheckedAgo iso={report.checkedAt} />
            </p>
          </div>
          {history && history.state !== 'ok' && (
            <p className="mt-3 text-sm text-gray-500">
              {history.state === 'collecting'
                ? 'Uptime bars appear after the first scheduled check has been recorded.'
                : 'Uptime history could not be loaded just now. The live checks are unaffected.'}
            </p>
          )}
          <ul className="mt-4 divide-y divide-gray-200 rounded-2xl border border-gray-200 dark:divide-gray-800 dark:border-gray-800">
            {services.map((service) => {
              const { result } = service;
              const tone = TONE[result.code];
              const entry = history?.state === 'ok' ? history.history.targets[service.id] : undefined;
              return (
                <li key={service.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <a
                        href={service.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold hover:text-blue-500"
                      >
                        {service.title}
                        {service.kind === 'source' ? (
                          <Github className="h-4 w-4 text-gray-400" aria-hidden="true" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4 text-gray-400" aria-hidden="true" />
                        )}
                      </a>
                      <p className="truncate text-xs text-gray-500">
                        {service.kind === 'source' && 'Source repository · '}
                        {service.url.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone.pill}`}>{tone.label}</span>
                      {result.ms !== null && <p className="mt-1 text-xs tabular-nums text-gray-500">{result.ms} ms</p>}
                    </div>
                  </div>
                  {result.reason && <p className={`mt-1 text-sm ${tone.text}`}>{result.reason}</p>}
                  {history?.state === 'ok' && (
                    <div className="mt-3">
                      <UptimeBars entry={entry?.url === service.url ? entry : undefined} now={now} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
