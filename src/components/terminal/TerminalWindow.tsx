"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import {
  complete,
  execute,
  type Context,
  type Seg,
  type Theme,
  type Tone,
} from "./shell";
import { changeDir, loadBlogs, remember, saveEntries, session, takeId, type Entry } from "./session";

export interface TerminalWindowProps {
  onClose: (restoreFocus?: boolean) => void;
}

const currentTheme = (): Theme => (document.documentElement.classList.contains("dark") ? "dark" : "light");

function applyTheme(value: Theme) {
  document.documentElement.classList.toggle("dark", value === "dark");
  try {
    localStorage.setItem("theme", value);
  } catch {
    // Private mode: the theme still applies for this visit.
  }
}

const promptFor = (cwd: string) => `~${cwd ? `/${cwd}` : ""}`;
// Site pages go through the router; uploaded files (a resume PDF, say) open like external links.
const isPage = (href: string) => href.startsWith("/") && !/\.[a-z0-9]+$/i.test(href);
const isTouch = () => window.matchMedia("(pointer: coarse)").matches;

const TONES: Record<Tone, string> = {
  muted: "text-neutral-500 dark:text-neutral-400",
  accent: "text-blue-700 dark:text-yellow-300",
  strong: "font-bold",
  error: "text-red-600 dark:text-red-400",
  ok: "text-green-700 dark:text-green-400",
};
const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 dark:focus-visible:outline-yellow-300";
const CLICKABLE = `rounded-sm underline-offset-4 hover:underline hover:decoration-wavy ${FOCUS}`;

export default function TerminalWindow({ onClose }: TerminalWindowProps) {
  const router = useRouter();
  const pathname = usePathname();
  const openedOn = useRef(pathname);
  const [entries, setEntries] = useState(session.entries);
  const [cwd, setCwd] = useState(session.cwd);
  const [value, setValue] = useState("");
  const [viewport, setViewport] = useState<{ height: number; top: number }>();
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const cursor = useRef<number | null>(null);
  const draft = useRef("");

  const context = (): Context => ({
    cwd: session.cwd,
    history: session.history,
    theme: currentTheme(),
    blogs: session.blogs,
  });

  const commit = (next: Entry[]) => {
    setEntries(saveEntries(next));
  };

  const focusInput = useCallback(() => {
    // On touch screens, don't force the keyboard up after a tap.
    if (isTouch()) dialogRef.current?.focus({ preventScroll: true });
    else inputRef.current?.focus({ preventScroll: true });
  }, []);

  const submit = async (raw: string) => {
    const input = raw.trim();
    const prompt = promptFor(session.cwd);
    setValue("");
    cursor.current = null;
    if (input) remember(input);
    if (/blog/i.test(input) || session.cwd === "blogs") await loadBlogs();

    const result = execute(input, context());
    const { effect } = result;
    if (result.cwd !== undefined) {
      changeDir(result.cwd);
      setCwd(result.cwd);
    }
    if (effect?.type === "clear") return commit([]);
    if (effect?.type === "exit") return onClose();

    commit([...session.entries, { id: takeId(), prompt, input, lines: result.lines }]);

    if (effect?.type === "theme") applyTheme(effect.value);
    if (effect?.type === "open") {
      if (isPage(effect.href)) {
        onClose(false);
        router.push(effect.href);
      } else if (/^(https?:|\/)/i.test(effect.href)) {
        window.open(effect.href, "_blank", "noopener,noreferrer");
      } else {
        window.location.assign(effect.href);
      }
    }
  };

  const onInputKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    const key = e.key.toLowerCase();
    if (e.ctrlKey && key === "l") {
      e.preventDefault();
      commit([]);
    } else if (e.ctrlKey && key === "c" && e.currentTarget.selectionStart === e.currentTarget.selectionEnd) {
      e.preventDefault();
      commit([...session.entries, { id: takeId(), prompt: promptFor(cwd), input: `${value}^C`, lines: [] }]);
      setValue("");
      cursor.current = null;
    } else if (e.key === "Tab" && !e.shiftKey && value.trim()) {
      const result = complete(value, context());
      // With nothing to complete, Tab moves focus as usual so keyboard users are never stuck.
      if (result.input === value && !result.options.length) return;
      e.preventDefault();
      setValue(result.input);
      if (result.options.length) {
        commit([
          ...session.entries,
          { id: takeId(), prompt: promptFor(cwd), input: value, lines: [{ segs: [result.options.join("   ")] }] },
        ]);
      }
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const { history } = session;
      if (!history.length) return;
      if (cursor.current === null) {
        if (e.key === "ArrowDown") return;
        draft.current = value;
        cursor.current = history.length - 1;
      } else {
        cursor.current = Math.max(0, cursor.current + (e.key === "ArrowUp" ? -1 : 1));
      }
      if (cursor.current >= history.length) {
        cursor.current = null;
        setValue(draft.current);
      } else setValue(history[cursor.current]);
    }
  };

  const onDialogKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab" || e.defaultPrevented) return;
    const items = [...dialogRef.current!.querySelectorAll<HTMLElement>("button, a[href], input, [tabindex='0']")];
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === dialogRef.current)) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first?.focus();
    }
  };

  useEffect(() => {
    void loadBlogs();
    focusInput();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Keep the prompt above the on-screen keyboard.
    const vv = window.visualViewport;
    const fit = () => vv && setViewport({ height: vv.height, top: vv.offsetTop });
    fit();
    vv?.addEventListener("resize", fit);
    vv?.addEventListener("scroll", fit);

    // Esc must work even if focus slipped to the page (e.g. a clicked line was cleared away).
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) onClose();
    };
    window.addEventListener("keydown", onEscape);

    return () => {
      document.body.style.overflow = overflow;
      vv?.removeEventListener("resize", fit);
      vv?.removeEventListener("scroll", fit);
      window.removeEventListener("keydown", onEscape);
    };
  }, [focusInput, onClose]);

  // Browser back/forward while open: get out of the way.
  useEffect(() => {
    if (pathname !== openedOn.current) onClose(false);
  }, [pathname, onClose]);

  // Long output starts at its own prompt; short output just sticks to the bottom.
  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    const last = log.querySelector<HTMLElement>("[data-entry]:last-of-type");
    log.scrollTop = last ? Math.min(last.offsetTop - 8, log.scrollHeight) : 0;
  }, [entries]);

  const renderSeg = (seg: Seg, key: number) => {
    if (typeof seg === "string") return <span key={key}>{seg}</span>;
    const tone = seg.tone ? TONES[seg.tone] : "";
    if (seg.cmd) {
      const { cmd } = seg;
      return (
        <button
          key={key}
          type="button"
          className={`inline text-left ${tone} ${CLICKABLE}`}
          onClick={() => {
            void submit(cmd);
            focusInput();
          }}
        >
          {seg.t}
        </button>
      );
    }
    if (seg.href) {
      const internal = isPage(seg.href);
      return (
        <a
          key={key}
          href={seg.href}
          className={`${tone} underline decoration-dotted underline-offset-4 hover:decoration-wavy ${FOCUS}`}
          {...(!internal && /^(https?:|\/)/i.test(seg.href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          onClick={(e) => {
            if (!internal || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            onClose(false);
            router.push(seg.href!);
          }}
        >
          {seg.t}
        </a>
      );
    }
    return (
      <span key={key} className={tone}>
        {seg.t}
      </span>
    );
  };

  const chips = [
    ...(cwd ? ["ls", "cd .."] : ["help", "cat about", "ls projects"]),
    "git log --oneline",
    "contact",
    "theme",
    "clear",
  ];
  const shortPath = promptFor(cwd);

  return createPortal(
    <div
      className="fixed inset-x-0 top-0 z-[1000] flex h-[100dvh] items-center justify-center bg-black/40 backdrop-blur-sm motion-safe:animate-in motion-safe:fade-in dark:bg-black/70 sm:p-6"
      style={viewport}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Portfolio terminal"
        tabIndex={-1}
        onKeyDown={onDialogKey}
        style={{ fontFamily: "var(--font-geist-mono), ui-monospace, monospace" }}
        className="flex h-full w-full flex-col overflow-hidden bg-white text-[13px] leading-6 text-black outline-none motion-safe:animate-in motion-safe:zoom-in-95 dark:bg-neutral-950 dark:text-neutral-100 sm:h-[min(36rem,100%)] sm:max-w-3xl sm:rounded-lg sm:border sm:border-gray-200 sm:text-sm sm:shadow-2xl sm:dark:border-neutral-800"
      >
        <div className="flex items-center gap-3 border-b border-gray-200 px-3 py-2 dark:border-neutral-800">
          <Image
            src="/my-cartoon.png"
            alt=""
            width={28}
            height={28}
            className="h-7 w-7 rounded-md border border-gray-200 bg-blue-300 dark:border-neutral-800 dark:bg-yellow-300"
          />
          <p className="min-w-0 flex-1 truncate">
            anas@portfolio<span className={TONES.muted}>: {shortPath}</span>
          </p>
          <button
            type="button"
            onClick={() => onClose()}
            aria-label="Close terminal"
            className={`flex h-9 w-9 items-center justify-center rounded-md hover:bg-gray-100 dark:hover:bg-neutral-900 ${FOCUS}`}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div
          ref={logRef}
          // Focusable so long output can be scrolled from the keyboard.
          tabIndex={0}
          className={`relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3 focus-visible:-outline-offset-2 sm:px-4 ${FOCUS}`}
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a, button") || window.getSelection()?.toString()) return;
            if (!isTouch()) inputRef.current?.focus({ preventScroll: true });
          }}
        >
          <p className={TONES.muted}>
            The portfolio, minus the mouse. Type{" "}
            <button type="button" className={`${TONES.accent} ${CLICKABLE}`} onClick={() => void submit("help")}>
              help
            </button>
            , or tap anything underlined or highlighted.
          </p>
          <div role="log" aria-live="polite" aria-label="Terminal output">
            {entries.map((entry) => (
              <div key={entry.id} data-entry className="mt-3">
                {entry.input !== undefined && (
                  <p className="break-words">
                    <span className={TONES.accent}>{entry.prompt} $</span> {entry.input}
                  </p>
                )}
                {entry.lines.map((line, i) =>
                  "name" in line ? (
                    <div key={i} className="flex flex-col sm:flex-row sm:gap-3">
                      <span className="shrink-0 break-all sm:min-w-[22ch]">{renderSeg(line.name, 0)}</span>
                      {line.note && <span className={`min-w-0 pl-3 sm:pl-0 ${TONES.muted}`}>{line.note}</span>}
                    </div>
                  ) : (
                    <p
                      key={i}
                      className="min-h-[1.5rem] whitespace-pre-wrap break-words"
                      style={line.indent ? { paddingLeft: `${line.indent}ch`, textIndent: `-${Math.min(line.indent, 2)}ch` } : undefined}
                    >
                      {line.segs.map(renderSeg)}
                    </p>
                  ),
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-gray-200 pb-[env(safe-area-inset-bottom)] dark:border-neutral-800">
          <div className="flex gap-2 overflow-x-auto px-3 py-2" role="group" aria-label="Suggested commands">
            {chips.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  void submit(chip);
                  focusInput();
                }}
                className={`shrink-0 whitespace-nowrap rounded-md border border-gray-200 px-2.5 py-1 text-xs hover:bg-gray-100 dark:border-neutral-800 dark:hover:bg-neutral-900 ${FOCUS}`}
              >
                {chip}
              </button>
            ))}
          </div>
          <form
            className="flex items-center gap-2 px-3 pb-2 sm:px-4"
            onSubmit={(e) => {
              e.preventDefault();
              void submit(value);
            }}
          >
            <label htmlFor="terminal-input" className={`shrink-0 ${TONES.accent}`}>
              {shortPath} $<span className="sr-only"> command</span>
            </label>
            {/* 16px on phones stops iOS zooming in on focus. */}
            <input
              ref={inputRef}
              id="terminal-input"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={onInputKey}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              placeholder="help"
              className="h-9 min-w-0 flex-1 bg-transparent text-base caret-blue-600 outline-none placeholder:text-neutral-400 dark:caret-yellow-300 dark:placeholder:text-neutral-600 sm:text-sm"
            />
          </form>
          <p className={`hidden px-4 pb-2 text-xs sm:block ${TONES.muted}`}>
            tab completes · ↑↓ history · ctrl+l clears · esc closes · ` reopens
          </p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
