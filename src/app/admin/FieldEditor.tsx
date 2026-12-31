'use client';

import { useId, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronRight, ImageUp, Inbox, Plus, Trash2 } from 'lucide-react';
import type { Field } from '@/lib/admin/schema';
import { api, errorText } from './api';
import { Button, Empty, Input, Select, Textarea } from './ui';

export function emptyValue(field: Field): unknown {
  if (field.kind === 'text') return field.options && !field.optional ? field.options[0] : '';
  if (field.kind === 'int') return field.optional ? undefined : field.min;
  if (field.kind === 'bool') return false;
  if (field.kind === 'list') return [];
  return Object.fromEntries(
    Object.entries(field.fields)
      .filter(([, child]) => !child.hidden)
      .map(([key, child]) => [key, emptyValue(child)])
  );
}

// A new upload is not served until the redeploy, so preview it from the chosen file.
export const previews = new Map<string, string>();

export async function uploadImage(file: File): Promise<string> {
  if (file.size > 3 * 1024 * 1024) throw new Error('Images must be 3 MB or smaller.');
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.readAsDataURL(file);
  });
  const { path } = await api<{ path: string }>('upload', 'POST', {
    name: file.name,
    data: dataUrl.slice(dataUrl.indexOf(',') + 1),
  });
  previews.set(path, dataUrl);
  return path;
}

export function UploadButton({ onUploaded }: { onUploaded: (path: string) => void }) {
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <label
        className="a-btn a-btn-secondary a-focus"
      >
        <ImageUp size={16} aria-hidden="true" />
        {busy ? 'Uploading…' : 'Upload image'}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="sr-only"
          disabled={busy}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            setBusy(true);
            setStatus('');
            try {
              onUploaded(await uploadImage(file));
              setStatus('Uploaded.');
            } catch (error) {
              setStatus(errorText(error));
            } finally {
              setBusy(false);
            }
          }}
        />
      </label>
      <span role="status" className="a-muted text-xs">
        {status}
      </span>
    </span>
  );
}

const Help = ({ children }: { children?: string }) =>
  children ? <p className="a-muted mt-1.5 text-xs">{children}</p> : null;

interface EditorProps {
  field: Field;
  value: any;
  onChange: (value: any) => void;
  /** Hide the label and group border (top level, or inside a list card). */
  bare?: boolean;
}

export default function FieldEditor({ field, value, onChange, bare }: EditorProps) {
  const id = useId();
  const label = (
    <label htmlFor={id} className="a-label">
      {field.label}
      {'optional' in field && field.optional && <span className="a-muted font-normal"> (optional)</span>}
    </label>
  );

  if (field.kind === 'text') {
    const common = { id, value: value ?? '' };
    return (
      <div>
        {label}
        {field.options ? (
          <Select id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
            {field.optional && <option value="">None</option>}
            {field.options.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </Select>
        ) : field.multiline ? (
          <Textarea
            {...common}
            maxLength={field.max}
            rows={field.max > 10_000 ? 24 : 4}
            className={field.max > 10_000 ? 'font-mono' : ''}
            onChange={(e) => onChange(e.target.value)}
          />
        ) : (
          <Input
            {...common}
            type={field.format === 'date' ? 'date' : 'text'}
            maxLength={field.max}
            onChange={(e) => onChange(e.target.value)}
          />
        )}
        {field.format === 'image' && (
          <div className="mt-2 flex flex-wrap items-center gap-3">
            {value && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previews.get(value) ?? value} alt="" className="a-line h-12 w-20 rounded-md border object-contain" />
            )}
            <UploadButton onUploaded={onChange} />
          </div>
        )}
        <Help>{field.help}</Help>
      </div>
    );
  }

  if (field.kind === 'int') {
    return (
      <div>
        {label}
        <Input
          id={id}
          type="number"
          min={field.min}
          max={field.max}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
        />
        <Help>{field.help}</Help>
      </div>
    );
  }

  if (field.kind === 'bool') {
    return (
      <div>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" className="size-4 accent-blue-500" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
          {field.label}
        </label>
        <Help>{field.help}</Help>
      </div>
    );
  }

  if (field.kind === 'object') {
    const fields = Object.entries(field.fields)
      .filter(([, child]) => !child.hidden)
      .map(([key, child]) => (
        <FieldEditor key={key} field={child} value={value?.[key]} onChange={(next) => onChange({ ...value, [key]: next })} />
      ));
    if (bare) return <div className="space-y-4">{fields}</div>;
    return (
      <fieldset className="a-line min-w-0 space-y-4 rounded-xl border p-4">
        <legend className="px-1 text-sm font-bold">{field.label}</legend>
        {fields}
      </fieldset>
    );
  }

  if (field.item.kind === 'text') {
    return (
      <div>
        {label}
        <Textarea
          id={id}
          rows={Math.min(Math.max((value?.length ?? 0) + 1, 3), 12)}
          value={(value ?? []).join('\n')}
          onChange={(e) => onChange(e.target.value.split('\n'))}
        />
        <Help>{field.help}</Help>
      </div>
    );
  }

  return <ObjectList field={field} value={value ?? []} onChange={onChange} bare={bare} />;
}

function ObjectList({ field, value, onChange, bare }: EditorProps & { field: Extract<Field, { kind: 'list' }> }) {
  const [open, setOpen] = useState<number | null>(null);
  const name = (item: any, i: number): string => (field.itemTitle && item?.[field.itemTitle]) || `New entry ${i + 1}`;

  const move = (from: number, to: number) => {
    const next = [...value];
    [next[from], next[to]] = [next[to], next[from]];
    onChange(next);
    setOpen((current) => (current === from ? to : current === to ? from : current));
  };

  const add = (
    <Button
      variant="secondary"
      disabled={value.length >= field.max}
      onClick={() => {
        onChange([emptyValue(field.item), ...value]);
        setOpen(0);
      }}
    >
      <Plus size={16} aria-hidden="true" /> Add {field.item.label.toLowerCase()}
    </Button>
  );

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          {!bare && <p className="text-sm font-bold">{field.label}</p>}
          <p className="a-muted text-xs">
            {value.length} {value.length === 1 ? 'entry' : 'entries'}
            {field.help && ` · ${field.help}`}
          </p>
        </div>
        {add}
      </div>
      {value.length === 0 && <Empty icon={Inbox} title="Nothing here yet" />}
      <ul className="space-y-2">
        {value.map((item: any, i: number) => (
          <li key={i} className="a-card">
            <div className="flex items-center gap-0.5 p-1.5">
              <button
                type="button"
                aria-expanded={open === i}
                onClick={() => setOpen(open === i ? null : i)}
                className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm font-semibold hover:bg-[var(--a-hover)]"
              >
                <ChevronRight size={16} aria-hidden="true" className={`a-muted shrink-0 transition-transform ${open === i ? 'rotate-90' : ''}`} />
                <span className="truncate">{name(item, i)}</span>
              </button>
              <Button variant="ghost" size="icon" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`Move ${name(item, i)} up`}>
                <ArrowUp size={15} />
              </Button>
              <Button variant="ghost" size="icon" disabled={i === value.length - 1} onClick={() => move(i, i + 1)} aria-label={`Move ${name(item, i)} down`}>
                <ArrowDown size={15} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="hover:!text-[var(--a-bad)]"
                aria-label={`Delete ${name(item, i)}`}
                onClick={() => {
                  if (!window.confirm(`Delete "${name(item, i)}"? It is only removed from the site once you save.`)) return;
                  onChange(value.filter((_: unknown, j: number) => j !== i));
                  setOpen(null);
                }}
              >
                <Trash2 size={15} />
              </Button>
            </div>
            {open === i && (
              <div className="a-line border-t p-4 sm:p-5">
                <FieldEditor field={field.item} value={item} bare onChange={(next) => onChange(value.map((v: unknown, j: number) => (j === i ? next : v)))} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
