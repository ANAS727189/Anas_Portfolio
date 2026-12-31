'use client';

import { useCallback, useEffect, useState } from 'react';
import { contentSchemas, validateContent, type ContentName } from '@/lib/admin/schema';
import { api, errorText, savedMessage } from './api';
import FieldEditor from './FieldEditor';
import SaveBar, { type Notice } from './SaveBar';
import { Loading, PageHeader, Select } from './ui';

function Podium({ projects, onChange }: { projects: any[]; onChange: (next: any[]) => void }) {
  const pick = (rank: number, index: number) =>
    onChange(
      projects.map((project, i) => {
        if (i === index) return { ...project, weeklyRank: rank };
        return project.weeklyRank === rank ? { ...project, weeklyRank: undefined } : project;
      })
    );

  return (
    <fieldset className="a-card mb-5 min-w-0 p-4">
      <legend className="sr-only">Podium</legend>
      <p aria-hidden="true" className="text-sm font-bold">Podium</p>
      <p className="a-muted mb-3 text-xs">
        The home page shows the podium only when all three are picked. The four cards under it are the next projects in
        the list order below.
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        {[1, 2, 3].map((rank) => (
          <label key={rank} className="a-label min-w-0">
            #{rank}
            <Select
              wrapperClassName="mt-1.5 font-normal"
              value={projects.findIndex((p) => p.weeklyRank === rank)}
              onChange={(e) => pick(rank, Number(e.target.value))}
            >
              <option value={-1}>Empty</option>
              {projects.map((project, i) => (
                <option key={i} value={i}>
                  {project.title || `New entry ${i + 1}`}
                </option>
              ))}
            </Select>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function ContentSection({ name, onDirty }: { name: ContentName; onDirty: (dirty: boolean) => void }) {
  const [data, setData] = useState<any>(null);
  const [sha, setSha] = useState('');
  const [baseline, setBaseline] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const dirty = data !== null && JSON.stringify(data) !== baseline;

  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  const load = useCallback(async () => {
    setBusy(true);
    setNotice(null);
    try {
      const result = await api(`content/${name}`);
      setData(result.data);
      setSha(result.sha);
      setBaseline(JSON.stringify(result.data));
    } catch (error) {
      setNotice({ ok: false, text: errorText(error) });
    } finally {
      setBusy(false);
    }
  }, [name]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    setBusy(true);
    setNotice(null);
    try {
      validateContent(name, data); // same rules as the server, reported before sending
      const result = await api(`content/${name}`, 'PUT', { data, sha });
      setData(result.data);
      setSha(result.sha);
      setBaseline(JSON.stringify(result.data));
      setNotice({ ok: true, text: savedMessage(result.storage) });
    } catch (error) {
      setNotice({ ok: false, text: errorText(error) });
    } finally {
      setBusy(false);
    }
  };

  const reload = () => {
    if (!dirty || window.confirm('Discard your unsaved changes and load the latest version?')) load();
  };

  return (
    <div>
      <PageHeader title={contentSchemas[name].label} />
      {data === null ? (
        !notice && <Loading rows={4} />
      ) : (
        <fieldset disabled={busy} className="min-w-0">
          {name === 'projects' && <Podium projects={data} onChange={setData} />}
          {contentSchemas[name].kind === 'object' ? (
            <div className="a-card p-4 sm:p-5">
              <FieldEditor field={contentSchemas[name]} value={data} onChange={setData} bare />
            </div>
          ) : (
            <FieldEditor field={contentSchemas[name]} value={data} onChange={setData} bare />
          )}
        </fieldset>
      )}
      <SaveBar dirty={dirty} busy={busy} notice={notice} onSave={save} onReload={reload} />
    </div>
  );
}
