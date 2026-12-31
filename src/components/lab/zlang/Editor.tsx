import { useMemo, type KeyboardEvent, type Ref } from "react";
import type { CompilerToken, Diagnostic, SourceRange } from "@/lib/zlang/compile.js";

export const MAX_SOURCE = 8000;

/** Offset in the source of a 1-based line and column. */
export function offsetOf(lineStarts: number[], line: number, column: number) {
  return (lineStarts[line - 1] ?? lineStarts[lineStarts.length - 1]) + column - 1;
}

export function lineStartsOf(source: string) {
  const starts = [0];
  for (let i = 0; i < source.length; i++) if (source[i] === "\n") starts.push(i + 1);
  return starts;
}

export function tokenColor({ type, text }: CompilerToken) {
  if (type === "STRING") return "text-emerald-700 dark:text-emerald-300";
  if (type === "NUMBER" || type === "BOOLEAN") return "text-amber-700 dark:text-amber-300";
  if (type === "IDENT") return "text-foreground";
  if (/^[a-z]/i.test(text)) return "text-blue-700 dark:text-blue-400 font-semibold";
  return "text-fuchsia-700 dark:text-fuchsia-300";
}

// Both layers must lay text out identically. 16px on phones stops iOS zooming in on focus.
const TEXT = "m-0 whitespace-pre p-3 font-mono text-base leading-6 sm:text-[13px] [tab-size:2]";

interface Props {
  source: string;
  onChange: (source: string) => void;
  onCaret: (offset: number) => void;
  onRun: () => void;
  tokens: CompilerToken[];
  diagnostics: Diagnostic[];
  active: SourceRange | null;
  inputRef: Ref<HTMLTextAreaElement>;
}

export default function Editor({ source, onChange, onCaret, onRun, tokens, diagnostics, active, inputRef }: Props) {
  const spans = useMemo(() => {
    const starts = lineStartsOf(source);
    // Whatever no token covers is space or a comment.
    const classes = new Array<string>(source.length).fill("text-muted-foreground italic");
    const paint = (from: number, to: number, add: (old: string) => string) => {
      for (let i = Math.max(0, from); i < Math.min(to, classes.length); i++) classes[i] = add(classes[i]);
    };
    for (const token of tokens) {
      if (token.type === "NEWLINE") continue;
      const { line, column, endLine, endColumn } = token.range;
      paint(offsetOf(starts, line, column), offsetOf(starts, endLine, endColumn), () => tokenColor(token));
    }
    if (active) {
      paint(
        offsetOf(starts, active.line, active.column),
        offsetOf(starts, active.endLine, active.endColumn),
        old => `${old} bg-blue-500/20`
      );
    }
    for (const d of diagnostics) {
      paint(
        offsetOf(starts, d.line, d.startColumn),
        offsetOf(starts, d.line, d.endColumn),
        old => `${old} bg-red-500/10 underline decoration-red-500 decoration-wavy underline-offset-4`
      );
    }
    const out: { text: string; className: string }[] = [];
    for (let i = 0; i < source.length; i++) {
      const last = out[out.length - 1];
      if (last && last.className === classes[i]) last.text += source[i];
      else out.push({ text: source[i], className: classes[i] });
    }
    return out;
  }, [source, tokens, diagnostics, active]);

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      onRun();
    }
  };

  return (
    <div className="h-full overflow-auto focus-within:ring-2 focus-within:ring-inset focus-within:ring-blue-500">
      <div className="relative min-h-full w-max min-w-full">
        <pre aria-hidden="true" className={TEXT}>
          {spans.map((span, i) => (
            <span key={i} className={span.className}>
              {span.text}
            </span>
          ))}
          {"\n "}
        </pre>
        <textarea
          ref={inputRef}
          value={source}
          onChange={event => {
            onChange(event.target.value);
            onCaret(event.target.selectionStart);
          }}
          onSelect={event => onCaret(event.currentTarget.selectionStart)}
          onKeyDown={onKeyDown}
          wrap="off"
          maxLength={MAX_SOURCE}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          aria-label="Z-- source code. Control or Command plus Enter runs it."
          className={`${TEXT} absolute inset-0 h-full w-full resize-none overflow-hidden border-0 bg-transparent text-transparent caret-foreground outline-none selection:bg-blue-500/30`}
        />
      </div>
    </div>
  );
}
