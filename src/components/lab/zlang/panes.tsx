import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { AstNode, CompilerToken, CompileResult, SourceRange } from "@/lib/zlang/compile.js";
import { astRows } from "@/lib/zlang/astRows";
import { contains, linkedLines, mainRow, nodesAround } from "@/lib/zlang/sourceLinks";
import { tokenColor } from "./Editor";

/** hover is temporary, pick selects the code in the editor. */
export interface Link {
  active: SourceRange | null;
  hover: (range: SourceRange | null) => void;
  pick: (range: SourceRange) => void;
}

const ROW =
  "block w-full whitespace-pre rounded px-1.5 text-left leading-5 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-blue-500";
const MARK = "bg-blue-500/15 hover:bg-blue-500/25";

// One tab stop per list; arrows move inside it.
function roving(event: KeyboardEvent<HTMLDivElement>) {
  const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
  if (!step) return;
  const items = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button[data-row]")];
  const next = items[items.indexOf(event.target as HTMLButtonElement) + step];
  if (!next) return;
  event.preventDefault();
  next.focus();
}

/** Scrolls its own box (never the page) to the marked row, unless the user is in this box. */
function Scroller({ mark, children }: { mark: number | null; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || mark === null || el.matches(":hover, :focus-within")) return;
    const row = el.querySelectorAll<HTMLElement>("button[data-row]")[mark];
    if (!row) return;
    const top = row.getBoundingClientRect().top - el.getBoundingClientRect().top;
    if (top < 0 || top > el.clientHeight - 24) el.scrollTop += top - el.clientHeight / 3;
  }, [mark]);
  return (
    <div ref={box} onKeyDown={roving} className="min-h-0 flex-1 overflow-auto p-2 font-mono text-xs">
      {children}
    </div>
  );
}

const Empty = () => <p className="p-2 text-muted-foreground">Fix the error to see this stage.</p>;

const rowProps = (link: Link, range: SourceRange | null, tabStop: boolean) => ({
  type: "button" as const,
  "data-row": true,
  tabIndex: tabStop ? 0 : -1,
  onMouseEnter: () => link.hover(range),
  onMouseLeave: () => link.hover(null),
  onFocus: () => link.hover(range),
  onBlur: () => link.hover(null),
  onClick: () => range && link.pick(range),
});

export const visibleTokens = (tokens: CompilerToken[]) => tokens.filter(t => t.type !== "NEWLINE");

export function Tokens({ result, link }: { result: CompileResult; link: Link }) {
  const tokens = useMemo(() => visibleTokens(result.tokens), [result]);
  const marked = tokens.map(t => !!link.active && contains(link.active, t.range));
  const first = marked.indexOf(true);
  return (
    <Scroller mark={first < 0 ? null : first}>
      {tokens.map((token, i) => (
        <button key={i} {...rowProps(link, token.range, i === 0)} className={`${ROW} flex gap-2 ${marked[i] ? MARK : ""}`}>
          <span className="w-6 shrink-0 text-right text-muted-foreground">{token.line}</span>
          <span className={`min-w-0 flex-1 truncate ${tokenColor(token)}`}>
            {token.type === "STRING" ? `"${token.text}"` : token.text}
          </span>
          <span className="shrink-0 text-[10px] leading-5 text-muted-foreground">{token.type}</span>
        </button>
      ))}
    </Scroller>
  );
}

const NOTHING: ReadonlySet<string> = new Set();
export const countNodes = (ast: AstNode | null) => (ast ? astRows(ast, NOTHING).filter(r => r.node).length : null);

export function Ast({ result, link }: { result: CompileResult; link: Link }) {
  const rows = useMemo(() => (result.ast ? astRows(result.ast, NOTHING) : []), [result]);
  if (!result.ast) return <Scroller mark={null}><Empty /></Scroller>;
  const deepest = link.active ? nodesAround(result.ast, link.active).at(-1) : null;
  const found = rows.findIndex(r => r.node === deepest);
  const mark = found > 0 ? found : null; // row 0 is the whole program
  return (
    <Scroller mark={mark}>
      {rows.map((row, i) => (
        <button key={row.key} {...rowProps(link, row.range, i === 0)} className={`${ROW} ${i === mark ? MARK : ""}`}>
          <span style={{ paddingLeft: row.depth * 12 }}>
            {row.role && <span className="text-muted-foreground">{row.role}: </span>}
            <span className={row.node ? "font-semibold" : "text-muted-foreground"}>{row.name}</span>
            {row.detail && (
              <span className={row.tone === "operator" ? "text-fuchsia-700 dark:text-fuchsia-300" : "text-blue-700 dark:text-blue-400"}>
                {" "}
                {row.detail}
              </span>
            )}
          </span>
        </button>
      ))}
    </Scroller>
  );
}

/** LLVM IR or C, with the runtime library folded away. */
export function Code({ result, language, link }: { result: CompileResult; language: "ir" | "c"; link: Link }) {
  const [runtimeShown, setRuntimeShown] = useState(false);
  const code = language === "ir" ? result.ir : result.c;
  const sources = language === "ir" ? result.irLines : result.cLines;
  const runtime = language === "ir" ? result.irRuntime : result.cRuntime;
  const lines = useMemo(() => code?.split("\n") ?? [], [code]);
  if (!code || !sources || !result.ast) return <Scroller mark={null}><Empty /></Scroller>;

  const isRuntime = (i: number) => !!runtime?.some(s => i >= s.start && i < s.end);
  const shown = lines.map((text, index) => ({ text, index })).filter(l => runtimeShown || !isRuntime(l.index));
  const linked = new Set(link.active ? linkedLines(result.ast, sources, link.active) : []);
  const main = mainRow([...linked]);
  const mark = main === null ? null : shown.findIndex(l => l.index === main);
  const hidden = lines.length - shown.length;

  return (
    <Scroller mark={mark}>
      <button
        type="button"
        onClick={() => setRuntimeShown(v => !v)}
        className="mb-1 rounded px-1.5 text-muted-foreground underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        {runtimeShown ? "Hide the runtime library" : `Show the runtime library (${hidden} lines)`}
      </button>
      <div className="w-max min-w-full">
        {shown.map((line, i) => (
          <button
            key={line.index}
            {...rowProps(link, sources[line.index], i === 0)}
            className={`${ROW} ${linked.has(line.index) ? MARK : ""} ${/^\s*(;|\/\/)/.test(line.text) ? "text-muted-foreground" : ""}`}
          >
            {line.text || " "}
          </button>
        ))}
      </div>
    </Scroller>
  );
}
