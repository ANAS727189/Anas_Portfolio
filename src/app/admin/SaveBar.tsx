'use client';

import { Button } from '@/components/ui/button';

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
    <div className="sticky bottom-0 z-20 -mx-1 mt-4 border-t border-gray-200 bg-white/95 px-1 py-3 backdrop-blur dark:border-gray-800 dark:bg-black/95">
      {notice && (
        <p
          role={notice.ok ? 'status' : 'alert'}
          className={`mb-2 text-sm ${notice.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}
        >
          {notice.text}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={onSave} disabled={busy || !dirty}>
          {busy ? 'Working…' : 'Save'}
        </Button>
        {onReload && (
          <Button variant="outline" onClick={onReload} disabled={busy}>
            Reload
          </Button>
        )}
        {children}
        <span className="text-xs text-gray-500">{dirty ? 'Unsaved changes' : 'No changes'}</span>
      </div>
    </div>
  );
}
