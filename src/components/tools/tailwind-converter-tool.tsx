"use client";

import { RotateCcw, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { CodeBlock, CopyButton } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";

const SAMPLES: Array<{ name: string; classes: string }> = [
  {
    name: "Signal Orange Button",
    classes:
      "inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-orange-700 focus:outline-none",
  },
  {
    name: "Swiss-Bento Card",
    classes:
      "flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8 hover:border-orange-500",
  },
  {
    name: "Centered Hero Grid",
    classes:
      "mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-12 md:grid-cols-3 lg:gap-8",
  },
];

const STATIC_MAP: Record<string, string[]> = {
  block: ["display: block;"],
  "inline-block": ["display: inline-block;"],
  inline: ["display: inline;"],
  flex: ["display: flex;"],
  "inline-flex": ["display: inline-flex;"],
  grid: ["display: grid;"],
  hidden: ["display: none;"],
  relative: ["position: relative;"],
  absolute: ["position: absolute;"],
  fixed: ["position: fixed;"],
  sticky: ["position: sticky;"],
  "flex-row": ["flex-direction: row;"],
  "flex-col": ["flex-direction: column;"],
  "flex-wrap": ["flex-wrap: wrap;"],
  "flex-nowrap": ["flex-wrap: nowrap;"],
  "items-start": ["align-items: flex-start;"],
  "items-center": ["align-items: center;"],
  "items-end": ["align-items: flex-end;"],
  "items-stretch": ["align-items: stretch;"],
  "justify-start": ["justify-content: flex-start;"],
  "justify-center": ["justify-content: center;"],
  "justify-end": ["justify-content: flex-end;"],
  "justify-between": ["justify-content: space-between;"],
  "justify-around": ["justify-content: space-around;"],
  "mx-auto": ["margin-left: auto;", "margin-right: auto;"],
  "w-full": ["width: 100%;"],
  "h-full": ["height: 100%;"],
  "min-h-screen": ["min-height: 100vh;"],
  "w-screen": ["width: 100vw;"],
  border: ["border-width: 1px;", "border-style: solid;"],
  "border-0": ["border-width: 0px;"],
  "border-2": ["border-width: 2px;"],
  "rounded-none": ["border-radius: 0px;"],
  "rounded-sm": ["border-radius: 0.125rem;"],
  rounded: ["border-radius: 0.25rem;"],
  "rounded-md": ["border-radius: 0.375rem;"],
  "rounded-lg": ["border-radius: 0.5rem;"],
  "rounded-xl": ["border-radius: 0.75rem;"],
  "rounded-2xl": ["border-radius: 1rem;"],
  "rounded-3xl": ["border-radius: 1.5rem;"],
  "rounded-full": ["border-radius: 9999px;"],
  "text-xs": ["font-size: 0.75rem;", "line-height: 1rem;"],
  "text-sm": ["font-size: 0.875rem;", "line-height: 1.25rem;"],
  "text-base": ["font-size: 1rem;", "line-height: 1.5rem;"],
  "text-lg": ["font-size: 1.125rem;", "line-height: 1.75rem;"],
  "text-xl": ["font-size: 1.25rem;", "line-height: 1.75rem;"],
  "text-2xl": ["font-size: 1.5rem;", "line-height: 2rem;"],
  "text-3xl": ["font-size: 1.875rem;", "line-height: 2.25rem;"],
  "text-left": ["text-align: left;"],
  "text-center": ["text-align: center;"],
  "text-right": ["text-align: right;"],
  "font-normal": ["font-weight: 400;"],
  "font-medium": ["font-weight: 500;"],
  "font-semibold": ["font-weight: 600;"],
  "font-bold": ["font-weight: 700;"],
  "font-extrabold": ["font-weight: 800;"],
  uppercase: ["text-transform: uppercase;"],
  lowercase: ["text-transform: lowercase;"],
  capitalize: ["text-transform: capitalize;"],
  italic: ["font-style: italic;"],
  underline: ["text-decoration-line: underline;"],
  truncate: ["overflow: hidden;", "text-overflow: ellipsis;", "white-space: nowrap;"],
  "overflow-hidden": ["overflow: hidden;"],
  "overflow-auto": ["overflow: auto;"],
  "shadow-sm": ["box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);"],
  shadow: ["box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);"],
  "shadow-md": ["box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);"],
  "shadow-lg": ["box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);"],
  transition: ["transition-property: color, background-color, border-color, opacity, box-shadow, transform;", "transition-duration: 150ms;"],
  "cursor-pointer": ["cursor: pointer;"],
  "select-none": ["user-select: none;"],
  "outline-none": ["outline: 2px solid transparent;", "outline-offset: 2px;"],
  "max-w-md": ["max-width: 28rem;"],
  "max-w-lg": ["max-width: 32rem;"],
  "max-w-xl": ["max-width: 36rem;"],
  "max-w-2xl": ["max-width: 42rem;"],
  "max-w-4xl": ["max-width: 56rem;"],
  "max-w-6xl": ["max-width: 72rem;"],
  "max-w-7xl": ["max-width: 80rem;"],
};

const COLORS: Record<string, string> = {
  white: "#ffffff",
  black: "#000000",
  transparent: "transparent",
  "slate-100": "#f1f5f9",
  "slate-200": "#e2e8f0",
  "slate-500": "#64748b",
  "slate-800": "#1e293b",
  "slate-900": "#0f172a",
  "gray-100": "#f3f4f6",
  "gray-200": "#e5e7eb",
  "gray-500": "#6b7280",
  "gray-900": "#111827",
  "orange-50": "#fff7ed",
  "orange-500": "#f97316",
  "orange-600": "#ea580c",
  "orange-700": "#c2410c",
  "blue-500": "#3b82f6",
  "blue-600": "#2563eb",
  "emerald-500": "#10b981",
  "red-500": "#ef4444",
  "violet-600": "#7c3aed",
};

function spacingRem(token: string): string | null {
  if (token === "px") return "1px";
  if (token === "auto") return "auto";
  if (/^\[.+\]$/.test(token)) return token.slice(1, -1);
  const num = Number(token);
  if (!Number.isFinite(num)) return null;
  return num === 0 ? "0px" : `${num * 0.25}rem`;
}

function translateSingleUtility(util: string): string[] | null {
  if (STATIC_MAP[util]) return STATIC_MAP[util];

  // Padding / Margin / Gap
  const spaceMatch = util.match(/^(p|px|py|pt|pr|pb|pl|m|mx|my|mt|mr|mb|ml|gap|w|h)-(.+)$/);
  if (spaceMatch) {
    const [, prefix, valToken] = spaceMatch;
    const val = spacingRem(valToken);
    if (val) {
      if (prefix === "p") return [`padding: ${val};`];
      if (prefix === "px") return [`padding-left: ${val};`, `padding-right: ${val};`];
      if (prefix === "py") return [`padding-top: ${val};`, `padding-bottom: ${val};`];
      if (prefix === "pt") return [`padding-top: ${val};`];
      if (prefix === "pr") return [`padding-right: ${val};`];
      if (prefix === "pb") return [`padding-bottom: ${val};`];
      if (prefix === "pl") return [`padding-left: ${val};`];
      if (prefix === "m") return [`margin: ${val};`];
      if (prefix === "mx") return [`margin-left: ${val};`, `margin-right: ${val};`];
      if (prefix === "my") return [`margin-top: ${val};`, `margin-bottom: ${val};`];
      if (prefix === "mt") return [`margin-top: ${val};`];
      if (prefix === "mr") return [`margin-right: ${val};`];
      if (prefix === "mb") return [`margin-bottom: ${val};`];
      if (prefix === "ml") return [`margin-left: ${val};`];
      if (prefix === "gap") return [`gap: ${val};`];
      if (prefix === "w") return [`width: ${val};`];
      if (prefix === "h") return [`height: ${val};`];
    }
  }

  // Grid columns
  const gridMatch = util.match(/^grid-cols-(\d+)$/);
  if (gridMatch) {
    return [`grid-template-columns: repeat(${gridMatch[1]}, minmax(0, 1fr));`];
  }

  // Opacity
  const opMatch = util.match(/^opacity-(\d+)$/);
  if (opMatch) {
    return [`opacity: ${Number(opMatch[1]) / 100};`];
  }

  // Colors: bg-*, text-*, border-*
  const colorMatch = util.match(/^(bg|text|border)-(.+)$/);
  if (colorMatch) {
    const [, kind, token] = colorMatch;
    const resolved = /^\[.+\]$/.test(token) ? token.slice(1, -1) : COLORS[token];
    if (resolved) {
      if (kind === "bg") return [`background-color: ${resolved};`];
      if (kind === "text") return [`color: ${resolved};`];
      if (kind === "border") return [`border-color: ${resolved};`];
    }
  }

  return null;
}

const BREAKPOINTS: Record<string, string> = {
  sm: "640px",
  md: "768px",
  lg: "1024px",
  xl: "1280px",
};

export function TailwindConverterTool() {
  const [input, setInput] = useState(SAMPLES[0].classes);
  const [selector, setSelector] = useState(".component");

  const result = useMemo(() => {
    const tokens = input
      .replace(/className=|class=/g, "")
      .replace(/["'`{}]/g, " ")
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    const baseRules: string[] = [];
    const hoverRules: string[] = [];
    const focusRules: string[] = [];
    const mediaGroups: Record<string, string[]> = {};
    const unknown: string[] = [];

    for (const raw of tokens) {
      const parts = raw.split(":");
      const util = parts[parts.length - 1];
      const variants = parts.slice(0, -1);
      const decls = translateSingleUtility(util);

      if (!decls) {
        unknown.push(raw);
        continue;
      }

      if (variants.length === 0) {
        baseRules.push(...decls);
      } else if (variants.includes("hover")) {
        hoverRules.push(...decls);
      } else if (variants.includes("focus")) {
        focusRules.push(...decls);
      } else {
        const bp = variants.find((v) => BREAKPOINTS[v]);
        if (bp) {
          mediaGroups[bp] = [...(mediaGroups[bp] ?? []), ...decls];
        } else {
          baseRules.push(...decls);
        }
      }
    }

    const sel = selector.trim() || ".component";
    const blocks: string[] = [];
    if (baseRules.length > 0) {
      blocks.push(`${sel} {\n${baseRules.map((r) => `  ${r}`).join("\n")}\n}`);
    }
    if (hoverRules.length > 0) {
      blocks.push(`${sel}:hover {\n${hoverRules.map((r) => `  ${r}`).join("\n")}\n}`);
    }
    if (focusRules.length > 0) {
      blocks.push(`${sel}:focus {\n${focusRules.map((r) => `  ${r}`).join("\n")}\n}`);
    }
    for (const [bp, rules] of Object.entries(mediaGroups)) {
      blocks.push(
        `@media (min-width: ${BREAKPOINTS[bp]}) {\n  ${sel} {\n${rules.map((r) => `    ${r}`).join("\n")}\n  }\n}`,
      );
    }

    return {
      css: blocks.join("\n\n") || "/* Enter Tailwind utility classes above */",
      total: tokens.length,
      translated: tokens.length - unknown.length,
      unknown,
    };
  }, [input, selector]);

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="Tailwind utility classes"
            meta="Paste any class or className string — supports spacing, flex/grid, colors, hover:, focus:, and sm/md/lg:"
            actions={
              <div className="flex items-center gap-1.5">
                <CopyButton text={result.css} label="Copy CSS" variant="primary" />
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setInput("")}>
                  <Trash2 className="h-3.5 w-3.5" /> Clear
                </button>
              </div>
            }
            footer={
              <PreviewFooter>
                Translated {result.translated}/{result.total} classes locally
              </PreviewFooter>
            }
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              rows={5}
              spellCheck={false}
              aria-label="Tailwind classes"
              placeholder="flex items-center justify-between gap-4 rounded-xl bg-white p-6 shadow-md"
              className="input font-mono text-[12.5px] leading-relaxed"
            />
            {result.unknown.length > 0 ? (
              <p className="mt-2.5 text-[11px] text-muted">
                Skipped custom/unmapped tokens:{" "}
                <span className="font-mono text-ink">{result.unknown.join(", ")}</span>
              </p>
            ) : null}
          </PreviewCard>

          <PreviewCard title="Vanilla CSS output" meta="Clean standard CSS rules grouped by state and media query">
            <CodeBlock code={result.css} label="STANDARD CSS" language="css" maxHeight={420} />
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="Converter options"
          subtitle="Target selector & starter examples"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setInput(SAMPLES[0].classes);
                setSelector(".component");
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="CSS selector">
            <input
              type="text"
              value={selector}
              onChange={(e) => setSelector(e.target.value)}
              placeholder=".component"
              className="input font-mono text-xs font-bold"
            />
          </ControlSection>

          <ControlSection title="Starter snippets">
            <div className="grid grid-cols-1 gap-1.5">
              {SAMPLES.map((s) => (
                <button
                  key={s.name}
                  type="button"
                  onClick={() => setInput(s.classes)}
                  className="rounded-xl border border-line bg-panel px-3 py-2 text-left text-xs font-bold text-ink transition hover:border-accent hover:text-accent"
                >
                  {s.name}
                </button>
              ))}
            </div>
          </ControlSection>

          <ControlSection title="Stats">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Translated" value={result.translated} />
              <MiniStat label="Skipped" value={result.unknown.length} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
