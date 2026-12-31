'use client';

import { Button, Note } from './ui';

export interface Notice {
  ok: boolean;
  text: string;
}

export default function SaveBar({
  dirty,
  busy,
  notice,
  onSave,
  onReload,
  children,
}: {
  dirty: boolean;
  busy: boolean;
  notice: Notice | null;
  onSave: () => void;
  onReload?: () => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="sticky bottom-3 z-20 mt-5">
      {notice && (
        <Note tone={notice.ok ? 'ok' : 'bad'} className="mb-2 backdrop-blur [background-color:var(--a-raised)]">
          {notice.text}
        </Note>
      )}
      <div className="a-card flex flex-wrap items-center gap-2 p-2 shadow-lg">
        <span className="a-muted mr-auto flex items-center gap-2 pl-2 text-xs">
          <span aria-hidden="true" className={`size-2 rounded-full ${dirty ? 'bg-amber-500' : 'bg-emerald-500'}`} />
          {dirty ? 'Unsaved changes' : 'No changes'}
        </span>
        {children}
        {onReload && (
          <Button variant="secondary" onClick={onReload} disabled={busy}>
            Reload
          </Button>
        )}
        <Button onClick={onSave} disabled={busy || !dirty}>
          {busy ? 'Working…' : 'Save'}
        </Button>
      </div>
    </div>
  );
}
