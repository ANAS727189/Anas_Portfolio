"use client";
import React, { useEffect, useState } from "react";
import SyntaxHighlighter from "react-syntax-highlighter/dist/esm/prism-light";
import vs from "react-syntax-highlighter/dist/esm/styles/prism/vs";
import vscDarkPlus from "react-syntax-highlighter/dist/esm/styles/prism/vsc-dark-plus";
import bash from "react-syntax-highlighter/dist/esm/languages/prism/bash";
import c from "react-syntax-highlighter/dist/esm/languages/prism/c";
import cpp from "react-syntax-highlighter/dist/esm/languages/prism/cpp";
import css from "react-syntax-highlighter/dist/esm/languages/prism/css";
import go from "react-syntax-highlighter/dist/esm/languages/prism/go";
import graphql from "react-syntax-highlighter/dist/esm/languages/prism/graphql";
import java from "react-syntax-highlighter/dist/esm/languages/prism/java";
import javascript from "react-syntax-highlighter/dist/esm/languages/prism/javascript";
import json from "react-syntax-highlighter/dist/esm/languages/prism/json";
import jsx from "react-syntax-highlighter/dist/esm/languages/prism/jsx";
import markup from "react-syntax-highlighter/dist/esm/languages/prism/markup";
import python from "react-syntax-highlighter/dist/esm/languages/prism/python";
import rust from "react-syntax-highlighter/dist/esm/languages/prism/rust";
import sql from "react-syntax-highlighter/dist/esm/languages/prism/sql";
import tsx from "react-syntax-highlighter/dist/esm/languages/prism/tsx";
import typescript from "react-syntax-highlighter/dist/esm/languages/prism/typescript";
import yaml from "react-syntax-highlighter/dist/esm/languages/prism/yaml";
import { ClipboardIcon } from "@heroicons/react/24/outline";

// Only what posts and the admin toolbar offer; the full Prism build is several hundred KB.
Object.entries({ bash, c, cpp, css, go, graphql, java, javascript, json, jsx, html: markup, python, rust, sql, tsx, typescript, yaml }).forEach(
  ([name, grammar]) => SyntaxHighlighter.registerLanguage(name, grammar)
);

interface CodeBlockProps {
  language: string;
  children: React.ReactNode;
}

function extractText(node: React.ReactNode): string {
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (React.isValidElement(node)) return extractText((node as React.ReactElement<any>).props.children);
  return "";
}

export default function CodeBlock({ language, children }: CodeBlockProps) {
  const [isDark, setIsDark] = useState(false);
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    // The <html> class is the only source of truth; the OS setting can differ from it.
    const checkTheme = () => setIsDark(document.documentElement.classList.contains("dark"));

    checkTheme();
    const observer = new MutationObserver(checkTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, []);

  const codeString = extractText(children).trim();

  const handleCopy = () => {
    navigator.clipboard.writeText(codeString).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (!mounted) {
    return (
      <div className="relative group my-6 rounded-lg shadow-md overflow-hidden bg-white dark:bg-black">
        <pre className="not-prose m-0 overflow-x-auto p-4 text-sm text-gray-800 dark:text-gray-200">{codeString}</pre>
      </div>
    );
  }

  return (
    <div
      className={`relative group my-6 rounded-lg shadow-md overflow-hidden ${
        isDark ? "bg-black" : "bg-white"
      }`}
    >
      {/* Header */}
      <div className="flex justify-between items-center px-3 py-1.5 text-xs bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <span className="font-semibold text-gray-600 dark:text-gray-300">
          {language.toUpperCase()}
        </span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 px-2 py-0.5 bg-gray-200 dark:bg-gray-700 rounded-md text-gray-600 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600 transition text-xs"
          title={copied ? "Copied!" : "Copy code"}
        >
          <ClipboardIcon className="w-4 h-4" />
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>

      {/* Code block */}
      <SyntaxHighlighter
        language={language}
        style={isDark ? vscDarkPlus : vs}
        showLineNumbers
        wrapLines
        customStyle={{
          borderRadius: "0 0 0.5rem 0.5rem",
          padding: "1rem",
          margin: 0,
          backgroundColor: "inherit",
          fontSize: "0.9rem",
          lineHeight: "1.6",
          fontFamily:
            'ui-monospace, SFMono-Regular, "SF Mono", Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
        }}
        codeTagProps={{
          style: {
            backgroundColor: "transparent",
            color: "inherit",
          },
        }}
        PreTag={(props) => (
          <pre
            {...props}
            style={{
              backgroundColor: "transparent",
              // Without this the surrounding `prose` styles paint the text near-white.
              color: isDark ? "#d4d4d4" : "#393a34",
              margin: 0,
              padding: 0,
              overflowX: "auto",
            }}
          />
        )}
      >
        {typeof children === "string" ? children : codeString}
      </SyntaxHighlighter>
    </div>
  );
}
