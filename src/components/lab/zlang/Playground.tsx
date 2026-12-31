"use client";
import { useDeferredValue, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Play, Square } from "lucide-react";
import { compile, type SourceRange } from "@/lib/zlang/compile.js";
import { tokenAt } from "@/lib/zlang/sourceLinks";
import Editor, { lineStartsOf, offsetOf } from "./Editor";
import { Ast, Code, Tokens, countNodes, visibleTokens, type Link as SourceLink } from "./panes";
import { SAMPLES } from "./samples";
import { useRunner } from "./useRunner";

type Tab = "tokens" | "ast" | "ir" | "output";

const BUTTON =
  "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-blue-500";

function Panel({ title, className = "", actions, children }: { title: string; className?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title} className={`min-w-0 flex-col overflow-hidden rounded-xl border bg-card ${className}`}>
      <div className="flex h-9 shrink-0 items-center justify-between border-b px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
        {actions}
      </div>
      {children}
    </section>
  );
}

/** compact is the home page version: one result pane at a time next to the editor. */
export default function Playground({ compact = false }: { compact?: boolean }) {
  const [sample, setSample] = useState(SAMPLES[0].id);
  const [source, setSource] = useState(SAMPLES[0].code);
  const [stdin, setStdin] = useState(SAMPLES[0].input ?? "");
  const [tab, setTab] = useState<Tab>("tokens");
  const [language, setLanguage] = useState<"ir" | "c">("ir");
  const [caret, setCaret] = useState<number | null>(null);
  const [hovered, setHovered] = useState<SourceRange | null>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const runner = useRunner();

  // Typing stays responsive; the stages catch up a moment later.
  const compiled = useDeferredValue(source);
  const result = useMemo(() => compile(compiled), [compiled]);
  const fresh = compiled === source;

  const atCaret = useMemo(() => {
    if (caret === null) return null;
    const before = compiled.slice(0, caret).split("\n");
    return tokenAt(result.tokens, { line: before.length, column: before[before.length - 1].length + 1 })?.range ?? null;
  }, [caret, compiled, result]);
  const active = fresh ? (hovered ?? atCaret) : null;

  const link: SourceLink = {
    active,
    hover: setHovered,
    pick: range => {
      const starts = lineStartsOf(source);
      editor.current?.focus({ preventScroll: true });
      editor.current?.setSelectionRange(
        offsetOf(starts, range.line, range.column),
        offsetOf(starts, range.endLine, range.endColumn)
      );
    },
  };

  const load = (id: string) => {
    const next = SAMPLES.find(s => s.id === id);
    if (!next) return;
    runner.reset();
    setSample(id);
    setSource(next.code);
    setStdin(next.input ?? "");
    setCaret(null);
    setHovered(null);
  };

  const run = () => {
    setTab("output");
    runner.run(source, stdin);
  };

  const errors = result.diagnostics.length;
  const count = (n: number | null | undefined) => (n == null ? "—" : String(n));
  const stages: { id: Tab; name: string; value: string }[] = [
    { id: "tokens", name: "Tokens", value: count(visibleTokens(result.tokens).length) },
    { id: "ast", name: "AST", value: count(countNodes(result.ast)) },
    { id: "ir", name: "LLVM IR", value: count(result.ir?.split("\n").length) },
    { id: "output", name: "Output", value: runner.running ? "…" : runner.stats ? "✓" : "▶" },
  ];

  const needsInput = /\binput\s*\(/.test(source);
  // Which panes show: the selected one, or in the full version all of them on wide screens.
  const pane = (id: Tab) => `${tab === id ? "flex" : "hidden"} ${compact ? "" : "lg:flex"}`;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Sample
          <select
            value={sample}
            onChange={event => load(event.target.value)}
            className="rounded-md border bg-background px-2 py-1.5 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            {SAMPLES.map(s => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        {runner.running ? (
          <button type="button" onClick={runner.stop} className={BUTTON}>
            <Square className="size-3.5" aria-hidden="true" /> Stop
          </button>
        ) : (
          <button
            type="button"
            onClick={run}
            disabled={errors > 0}
            className={`${BUTTON} border-blue-600 bg-blue-600 text-white hover:!bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <Play className="size-3.5" aria-hidden="true" /> Run
          </button>
        )}
        {compact && (
          <Link href="/lab/zlang" className={`${BUTTON} ml-auto`}>
            Open full playground <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>

      {/* The pipeline doubles as the pane switcher. */}
      <div role="group" aria-label="Compiler stages" className={`mt-3 grid grid-cols-4 gap-1 ${compact ? "" : "lg:hidden"}`}>
        {stages.map(stage => (
          <button
            key={stage.id}
            type="button"
            aria-pressed={tab === stage.id}
            onClick={() => setTab(stage.id)}
            className={`min-w-0 rounded-lg border px-1 py-1 text-center outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              tab === stage.id ? "border-blue-500 bg-blue-500/10" : "hover:bg-muted"
            }`}
          >
            <span className="block truncate text-[11px] uppercase tracking-wide text-muted-foreground">{stage.name}</span>
            <span className="block font-mono text-sm font-semibold">{stage.value}</span>
          </button>
        ))}
      </div>

      <div className={`mt-3 grid grid-cols-1 gap-3 ${compact ? "md:grid-cols-2" : "lg:grid-cols-6"}`}>
        <Panel title="main.zmm" className={`flex h-80 ${compact ? "md:h-96" : "lg:col-span-3 lg:h-96"}`}>
          <div className="min-h-0 flex-1">
            <Editor
              source={source}
              onChange={next => {
                setSource(next);
                setHovered(null);
              }}
              onCaret={setCaret}
              onRun={() => errors === 0 && run()}
              tokens={fresh ? result.tokens : []}
              diagnostics={fresh ? result.diagnostics : []}
              active={active}
              inputRef={editor}
            />
          </div>
          <div aria-live="polite" className="max-h-24 shrink-0 overflow-auto border-t text-xs">
            {errors === 0 ? (
              <p className="px-3 py-1.5 text-muted-foreground">No errors. Ctrl/⌘ + Enter runs it.</p>
            ) : (
              result.diagnostics.map((d, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => link.pick({ line: d.line, column: d.startColumn, endLine: d.line, endColumn: d.endColumn })}
                  className="block w-full px-3 py-1 text-left text-red-700 outline-none hover:bg-red-500/10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-red-500 dark:text-red-400"
                >
                  Line {d.line}, col {d.column}: {d.message}
                </button>
              ))
            )}
          </div>
        </Panel>

        <Panel title="Output" className={`h-80 ${compact ? "md:h-96" : "lg:col-span-3 lg:h-96"} ${pane("output")}`}>
          {needsInput && (
            <label className="shrink-0 border-b px-3 py-2 text-xs text-muted-foreground">
              Input for input()
              <input
                value={stdin}
                onChange={event => setStdin(event.target.value)}
                className="mt-1 block w-full rounded border bg-background px-2 py-1 font-mono text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:text-xs"
              />
            </label>
          )}
          <div className="min-h-0 flex-1 overflow-auto bg-muted/40 p-3 font-mono text-xs" tabIndex={0} aria-live="polite">
            {!runner.output && !runner.problem && !runner.stats && (
              <p className="text-muted-foreground">{runner.running ? "Running…" : "Press Run."}</p>
            )}
            <pre className="m-0">{runner.output}</pre>
            {runner.problem && <p className="mt-2 text-red-700 dark:text-red-400">{runner.problem}</p>}
          </div>
          <p className="shrink-0 border-t px-3 py-1.5 text-[11px] text-muted-foreground">
            {runner.stats && runner.stats.bytes > 0
              ? `Ran as ${runner.stats.bytes} bytes of WebAssembly in ${Math.max(1, Math.round(runner.stats.ms))} ms.`
              : "Runs as WebAssembly in your browser."}
          </p>
        </Panel>

        <Panel title="Tokens" className={`h-80 ${compact ? "md:h-96" : "lg:col-span-2 lg:h-[26rem]"} ${pane("tokens")}`}>
          <Tokens result={result} link={link} />
        </Panel>
        <Panel title="AST" className={`h-80 ${compact ? "md:h-96" : "lg:col-span-2 lg:h-[26rem]"} ${pane("ast")}`}>
          <Ast result={result} link={link} />
        </Panel>
        <Panel
          title={language === "ir" ? "LLVM IR" : "C"}
          className={`h-80 ${compact ? "md:h-96" : "lg:col-span-2 lg:h-[26rem]"} ${pane("ir")}`}
          actions={
            <span className="flex gap-1 normal-case">
              {(["ir", "c"] as const).map(id => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={language === id}
                  onClick={() => setLanguage(id)}
                  className={`rounded px-2 py-0.5 outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    language === id ? "bg-muted text-foreground" : ""
                  }`}
                >
                  {id === "ir" ? "IR" : "C"}
                </button>
              ))}
            </span>
          }
        >
          <Code result={result} language={language} link={link} />
        </Panel>
      </div>
    </div>
  );
}
