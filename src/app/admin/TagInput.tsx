'use client';

import { useState } from 'react';
import { X } from 'lucide-react';

export default function TagInput({ id, tags, onChange }: { id: string; tags: string[]; onChange: (tags: string[]) => void }) {
  const [text, setText] = useState('');
  const add = () => {
    const next = text.split(',').map((t) => t.trim().slice(0, 40)).filter((t) => t && !tags.includes(t));
    if (next.length) onChange([...tags, ...new Set(next)]);
    setText('');
  };
  return (
    <div className="a-input a-focus !flex !h-auto min-h-10 flex-wrap items-center gap-1.5 !px-2 !py-1.5">
      {tags.map((tag) => (
        <span key={tag} className="inline-flex items-center gap-1 rounded-md bg-[var(--a-hover)] py-0.5 pl-2 pr-1 text-sm">
          {tag}
          <button type="button" aria-label={`Remove tag ${tag}`} onClick={() => onChange(tags.filter((t) => t !== tag))} className="rounded p-0.5 hover:bg-[var(--a-line-strong)]">
            <X size={12} />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={add}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ',') && !e.nativeEvent.isComposing) {
            e.preventDefault();
            add();
          } else if (e.key === 'Backspace' && !text) {
            onChange(tags.slice(0, -1));
          }
        }}
        placeholder={tags.length ? '' : 'Type a tag, press Enter'}
        className="min-w-24 flex-1 bg-transparent py-0.5 text-sm outline-none"
      />
    </div>
  );
}
