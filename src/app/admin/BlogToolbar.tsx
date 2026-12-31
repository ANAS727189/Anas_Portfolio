'use client';

import {
  Bold, Code, Heading1, Heading2, Heading3, ImagePlus, Italic, Link, List, ListChecks, ListOrdered, Minus, Quote,
  Strikethrough, Table,
} from 'lucide-react';
import { insertBlock, prefixLines, wrap } from './markdownEdit';

const LANGUAGES = [
  'typescript', 'tsx', 'javascript', 'jsx', 'go', 'python', 'cpp', 'c', 'java', 'rust', 'bash', 'json', 'yaml', 'sql',
  'graphql', 'css', 'html',
];

export function link(el: HTMLTextAreaElement) {
  wrap(el, '[', '](https://)', 'link text');
}

export function heading(el: HTMLTextAreaElement, level: number) {
  const mark = `${'#'.repeat(level)} `;
  prefixLines(el, mark, new RegExp(`^${mark}`));
}

export const bullet = (el: HTMLTextAreaElement) => prefixLines(el, '- ', /^- (?!\[[ x]\])/);
export const numbered = (el: HTMLTextAreaElement) => prefixLines(el, (i) => `${i + 1}. `, /^\d+\. /);

const button =
  'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-gray-600 hover:bg-gray-100 hover:text-black dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white';
const select =
  'h-8 shrink-0 rounded-md border border-gray-300 bg-white pl-2 text-sm dark:border-gray-700 dark:bg-black';
const Divider = () => <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-gray-200 dark:bg-gray-800" />;

export default function BlogToolbar({ target, onImage }: { target: () => HTMLTextAreaElement | null; onImage: () => void }) {
  const act = (fn: (el: HTMLTextAreaElement) => void) => () => {
    const el = target();
    if (el) fn(el);
  };
  const tool = (label: string, Icon: typeof Bold, fn: (el: HTMLTextAreaElement) => void) => (
    <button type="button" className={button} title={label} aria-label={label} onMouseDown={(e) => e.preventDefault()} onClick={act(fn)}>
      <Icon size={16} />
    </button>
  );

  return (
    <div role="toolbar" aria-label="Formatting" className="flex shrink-0 items-center gap-0.5 overflow-x-auto border-b border-gray-200 px-2 py-1.5 dark:border-gray-800 md:justify-center">
      {tool('Heading 1', Heading1, (el) => heading(el, 1))}
      {tool('Heading 2 (Ctrl+Alt+2)', Heading2, (el) => heading(el, 2))}
      {tool('Heading 3 (Ctrl+Alt+3)', Heading3, (el) => heading(el, 3))}
      <Divider />
      {tool('Bold (Ctrl+B)', Bold, (el) => wrap(el, '**', '**', 'bold text'))}
      {tool('Italic (Ctrl+I)', Italic, (el) => wrap(el, '_', '_', 'italic text'))}
      {tool('Strikethrough (Ctrl+Shift+X)', Strikethrough, (el) => wrap(el, '~~', '~~', 'struck text'))}
      {tool('Inline code (Ctrl+E)', Code, (el) => wrap(el, '`', '`', 'code'))}
      {tool('Link (Ctrl+K)', Link, link)}
      <Divider />
      {tool('Bulleted list (Ctrl+Shift+8)', List, bullet)}
      {tool('Numbered list (Ctrl+Shift+7)', ListOrdered, numbered)}
      {tool('Checklist', ListChecks, (el) => prefixLines(el, '- [ ] ', /^- \[[ x]\] /))}
      {tool('Quote', Quote, (el) => prefixLines(el, '> ', /^> /))}
      <Divider />
      {tool('Table', Table, (el) => insertBlock(el, '| Column | Column |\n| --- | --- |\n| Cell | Cell |', 'Column'))}
      {tool('Divider', Minus, (el) => insertBlock(el, '---'))}
      <button type="button" className={button} title="Image (or paste / drop one)" aria-label="Insert image" onClick={onImage}>
        <ImagePlus size={16} />
      </button>
      <Divider />
      <select
        aria-label="Insert code block"
        value=""
        className={select}
        onChange={(e) => {
          const language = e.target.value;
          const el = target();
          if (!el) return;
          const code = el.value.slice(el.selectionStart, el.selectionEnd) || 'your code here';
          insertBlock(el, `<CodeBlock language="${language}">\n\`\`\`${language}\n${code}\n\`\`\`\n</CodeBlock>`, code);
        }}
      >
        <option value="" disabled>Code block</option>
        {LANGUAGES.map((language) => (
          <option key={language}>{language}</option>
        ))}
      </select>
      <select
        aria-label="Insert callout"
        value=""
        className={`${select} ml-1`}
        onChange={(e) => {
          const type = e.target.value;
          const el = target();
          if (!el) return;
          const inner = el.value.slice(el.selectionStart, el.selectionEnd) || 'Write the callout here.';
          insertBlock(el, `<Callout type="${type}">\n  ${inner}\n</Callout>`, inner);
        }}
      >
        <option value="" disabled>Callout</option>
        <option value="info">Info</option>
        <option value="tip">Tip</option>
        <option value="best-practice">Best practice</option>
      </select>
    </div>
  );
}
