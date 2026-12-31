/** Editing operations for the Markdown textarea. They go through insertText so the browser's undo keeps working. */

export function replaceRange(el: HTMLTextAreaElement, from: number, to: number, text: string, select?: [number, number]) {
  el.focus();
  el.setSelectionRange(from, to);
  const done = document.execCommand(text ? 'insertText' : 'delete', false, text);
  if (!done) {
    // Fallback: set through the native setter so React sees the change.
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!;
    setter.call(el, el.value.slice(0, from) + text + el.value.slice(to));
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  const [a, b] = select ?? [from + text.length, from + text.length];
  el.setSelectionRange(a, b);
}

/** Wraps the selection, or removes the marks if it is already wrapped. */
export function wrap(el: HTMLTextAreaElement, before: string, after = before, placeholder = 'text') {
  const { selectionStart: s, selectionEnd: e, value } = el;
  if (value.slice(s - before.length, s) === before && value.slice(e, e + after.length) === after) {
    const inner = value.slice(s, e);
    replaceRange(el, s - before.length, e + after.length, inner, [s - before.length, e - before.length]);
    return;
  }
  const inner = value.slice(s, e) || placeholder;
  replaceRange(el, s, e, before + inner + after, [s + before.length, s + before.length + inner.length]);
}

/** Adds a prefix to every selected line, or removes it if all of them have it. */
export function prefixLines(el: HTMLTextAreaElement, prefix: string | ((index: number) => string), pattern: RegExp) {
  const { selectionStart: s, selectionEnd: e, value } = el;
  const from = value.lastIndexOf('\n', s - 1) + 1;
  const end = value.indexOf('\n', e > s ? e - 1 : e);
  const to = end === -1 ? value.length : end;
  const lines = value.slice(from, to).split('\n');
  const remove = lines.every((line) => pattern.test(line));
  const next = lines
    .map((line, i) =>
      remove
        ? line.replace(pattern, '')
        : (typeof prefix === 'string' ? prefix : prefix(i)) + line.replace(/^(#{1,6} |- \[[ x]\] |[-*] |\d+\. |> )/, '')
    )
    .join('\n');
  replaceRange(el, from, to, next, s === e ? undefined : [from, from + next.length]);
}

/** Inserts a block on its own lines; `marker` is selected afterwards so it can be typed over. */
export function insertBlock(el: HTMLTextAreaElement, block: string, marker?: string) {
  const { selectionStart: s, selectionEnd: e, value } = el;
  const before = value.slice(0, s);
  const lead = !before || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
  const after = value.slice(e);
  const tail = after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n';
  const text = lead + block + tail;
  const at = marker ? text.indexOf(marker, lead.length) : -1;
  replaceRange(el, s, e, text, at === -1 ? undefined : [s + at, s + at + marker!.length]);
}

const insideFence = (value: string, at: number) => (value.slice(0, at).match(/^\s*```/gm)?.length ?? 0) % 2 === 1;

/** Enter continues a list or quote; Tab indents inside a code block. Returns true when handled. */
export function smartKey(el: HTMLTextAreaElement, key: string): boolean {
  const { selectionStart: s, selectionEnd: e, value } = el;
  if (key === 'Tab' && insideFence(value, s)) {
    replaceRange(el, s, e, '  ');
    return true;
  }
  if (key !== 'Enter' || s !== e || insideFence(value, s)) return false;
  const from = value.lastIndexOf('\n', s - 1) + 1;
  const match = value.slice(from, s).match(/^(\s*)(- \[[ x]\] |[-*] |(\d+)\. |> )(.*)$/);
  if (!match) return false;
  const [, indent, mark, number, rest] = match;
  if (!rest.trim()) {
    replaceRange(el, from, s, '');
  } else {
    const next = number ? `${Number(number) + 1}. ` : mark.replace('[x]', '[ ]');
    replaceRange(el, s, s, `\n${indent}${next}`);
  }
  return true;
}
