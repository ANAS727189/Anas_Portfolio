"use client";

import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import type { TerminalWindowProps } from "./TerminalWindow";

const isTypingTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    target.closest("input, textarea, select, [contenteditable='true'], [role='textbox'], .monaco-editor, .cm-editor") !== null);

/** Always mounted and deliberately tiny: the terminal itself is downloaded on first open. */
export default function Terminal() {
  const [open, setOpen] = useState(false);
  const [Window, setWindow] = useState<ComponentType<TerminalWindowProps> | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const isOpen = useRef(false);
  const restore = useRef(false);

  const show = useCallback(() => {
    if (isOpen.current) return;
    isOpen.current = true;
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setOpen(true);
    import("./TerminalWindow")
      .then((mod) => setWindow(() => mod.default))
      .catch(() => {
        // Chunk failed to load (offline or a fresh deploy): stay closed so the next try can retry.
        isOpen.current = false;
        setOpen(false);
      });
  }, []);

  const close = useCallback((restoreFocus = true) => {
    isOpen.current = false;
    restore.current = restoreFocus;
    setOpen(false);
  }, []);

  // After the dialog has left the DOM, hand focus back to whatever opened it.
  useEffect(() => {
    if (open || !restore.current) return;
    restore.current = false;
    if (opener.current?.isConnected) opener.current.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "`" || e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.defaultPrevented) return;
      if (isOpen.current || isTypingTarget(e.target)) return;
      e.preventDefault();
      show();
    };
    window.addEventListener("open-terminal", show);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("open-terminal", show);
      window.removeEventListener("keydown", onKey);
    };
  }, [show]);

  return open && Window ? <Window onClose={close} /> : null;
}
