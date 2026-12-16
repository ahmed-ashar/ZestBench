"use client";

import { Download, Eraser, Sparkles, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { CopyButton, useToast } from "@/components/ui";
import { downloadText } from "@/lib/utils";

const SAMPLE_TEXT = `ZestBench is a fast, browser-native workbench built for developers, designers, and makers.

Every tool runs 100% locally in your browser — zero sign-ups, zero server uploads, and instant exports. Use this word counter and case converter to inspect reading time, check keyword density, or transform variable names between camelCase, snake_case, and Title Case in a single click.`;

const STOP_WORDS = new Set([
  "the", "and", "for", "that", "this", "with", "from", "your", "are", "was", "were",
  "have", "has", "had", "not", "but", "all", "can", "you", "our", "out", "use", "its",
  "into", "than", "then", "also", "just", "over", "more", "some", "very", "about",
]);

function splitWords(input: string): string[] {
  return input
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_\-]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function toTitleCase(input: string) {
  return input.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
}

function toSentenceCase(input: string) {
  return input
    .toLowerCase()
    .replace(/(^\s*\w|[.!?]\s+\w|\n\s*\w)/g, (m) => m.toUpperCase());
}

function transformLines(input: string, fn: (line: string) => string) {
  return input.split("\n").map(fn).join("\n");
}

function toCamel(input: string) {
  return transformLines(input, (line) => {
    const words = splitWords(line);
    if (!words.length) return "";
    return words
      .map((w, i) => {
        const clean = w.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
        if (!clean) return "";
        return i === 0 ? clean : clean[0].toUpperCase() + clean.slice(1);
      })
      .join("");
  });
}

function toPascal(input: string) {
  return transformLines(input, (line) =>
    splitWords(line)
      .map((w) => {
        const clean = w.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
        return clean ? clean[0].toUpperCase() + clean.slice(1) : "";
      })
      .join(""),
  );
}

function toSnake(input: string) {
  return transformLines(input, (line) =>
    splitWords(line)
      .map((w) => w.replace(/[^a-zA-Z0-9]/g, "").toLowerCase())
      .filter(Boolean)
      .join("_"),
  );
}

function toKebab(input: string) {
  return transformLines(input, (line) =>
    splitWords(line)
      .map((w) => w.replace(/[^a-zA-Z0-9]/g, "").toLowerCase())
      .filter(Boolean)
      .join("-"),
  );
}

function toConstant(input: string) {
  return toSnake(input).toUpperCase();
}

function formatMinutes(words: number, wpm: number) {
  if (words === 0) return "0s";
  const seconds = Math.round((words / wpm) * 60);
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return rem ? `${mins}m ${rem}s` : `${mins}m`;
}

export function WordCounterTool() {
  const toast = useToast();
  const [text, setText] = useState(SAMPLE_TEXT);

  const stats = useMemo(() => {
    const trimmed = text.trim();
    const wordsList = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
    const words = wordsList.length;
    const chars = text.length;
    const charsNoSpaces = text.replace(/\s/g, "").length;
    const sentences = trimmed
      ? trimmed.split(/[.!?]+(?:\s|$)/).filter((s) => s.trim().length > 0).length
      : 0;
    const paragraphs = trimmed
      ? trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length
      : 0;
    const lines = text ? text.split("\n").length : 0;

    // Top recurring keywords
    const freq = new Map<string, number>();
    for (const raw of wordsList) {
      const clean = raw.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (clean.length < 3 || STOP_WORDS.has(clean)) continue;
      freq.set(clean, (freq.get(clean) ?? 0) + 1);
    }
    const keywords = Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([word, count]) => ({
        word,
        count,
        pct: words ? Math.round((count / words) * 1000) / 10 : 0,
      }));

    return {
      words,
      chars,
      charsNoSpaces,
      sentences,
      paragraphs,
      lines,
      readTime: formatMinutes(words, 200),
      speakTime: formatMinutes(words, 130),
      keywords,
    };
  }, [text]);

  const applyTransform = (label: string, fn: (t: string) => string) => {
    setText((prev) => fn(prev));
    toast(`Converted to ${label}`);
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Text workbench"
          meta={`${stats.words} words · ${stats.chars} characters`}
          actions={
            <>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setText(SAMPLE_TEXT)}
              >
                <Sparkles className="h-3.5 w-3.5" /> Sample
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  downloadText(text, "zestbench-text.txt", "text/plain");
                  toast("Downloaded .txt");
                }}
                disabled={!text}
              >
                <Download className="h-3.5 w-3.5" /> .txt
              </button>
              <CopyButton text={text} label="Copy text" variant="accent" />
              <button
                type="button"
                className="icon-btn h-8 w-8 hover:!border-red-400 hover:!text-red-500"
                onClick={() => setText("")}
                title="Clear text"
                aria-label="Clear text"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          }
          footer={<PreviewFooter>Instant client-side analysis · Text never leaves your tab</PreviewFooter>}
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <MiniStat label="Words" value={stats.words.toLocaleString()} />
            <MiniStat label="Characters" value={stats.chars.toLocaleString()} />
            <MiniStat label="No Spaces" value={stats.charsNoSpaces.toLocaleString()} />
            <MiniStat label="Sentences" value={stats.sentences.toLocaleString()} />
            <MiniStat label="Paragraphs" value={stats.paragraphs.toLocaleString()} />
            <MiniStat label="Lines" value={stats.lines.toLocaleString()} />
            <MiniStat label="Read Time (200 wpm)" value={stats.readTime} />
            <MiniStat label="Speak Time (130 wpm)" value={stats.speakTime} />
          </div>

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste or type your copy, blog post, or code identifiers here..."
            rows={12}
            className="input mt-4 min-h-[280px] resize-y py-3 text-[13.5px] leading-relaxed"
          />

          {stats.keywords.length > 0 ? (
            <div className="mt-4 rounded-xl border border-line bg-panel-2 p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                Top keywords
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {stats.keywords.map((kw) => (
                  <span
                    key={kw.word}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-panel px-2.5 py-1 text-[11px] font-semibold"
                  >
                    <span>{kw.word}</span>
                    <span className="font-mono text-[10px] text-brand-500">
                      {kw.count}× ({kw.pct}%)
                    </span>
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </PreviewCard>
      }
      controls={
        <ControlCard title="Case & text tools" subtitle="One-click transforms on your current text">
          <ControlSection title="Writing cases">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className="btn btn-sm justify-start"
                onClick={() => applyTransform("UPPERCASE", (t) => t.toUpperCase())}
              >
                UPPERCASE
              </button>
              <button
                type="button"
                className="btn btn-sm justify-start"
                onClick={() => applyTransform("lowercase", (t) => t.toLowerCase())}
              >
                lowercase
              </button>
              <button
                type="button"
                className="btn btn-sm justify-start"
                onClick={() => applyTransform("Title Case", toTitleCase)}
              >
                Title Case
              </button>
              <button
                type="button"
                className="btn btn-sm justify-start"
                onClick={() => applyTransform("Sentence case", toSentenceCase)}
              >
                Sentence case
              </button>
            </div>
          </ControlSection>

          <ControlSection title="Developer cases" hint="Applies per line">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className="btn btn-sm justify-start font-mono text-[11.5px]"
                onClick={() => applyTransform("camelCase", toCamel)}
              >
                camelCase
              </button>
              <button
                type="button"
                className="btn btn-sm justify-start font-mono text-[11.5px]"
                onClick={() => applyTransform("PascalCase", toPascal)}
              >
                PascalCase
              </button>
              <button
                type="button"
                className="btn btn-sm justify-start font-mono text-[11.5px]"
                onClick={() => applyTransform("snake_case", toSnake)}
              >
                snake_case
              </button>
              <button
                type="button"
                className="btn btn-sm justify-start font-mono text-[11.5px]"
                onClick={() => applyTransform("kebab-case", toKebab)}
              >
                kebab-case
              </button>
              <button
                type="button"
                className="btn btn-sm col-span-2 justify-start font-mono text-[11.5px]"
                onClick={() => applyTransform("CONSTANT_CASE", toConstant)}
              >
                CONSTANT_CASE
              </button>
            </div>
          </ControlSection>

          <ControlSection title="Cleanup utilities">
            <div className="space-y-2">
              <button
                type="button"
                className="btn btn-sm w-full justify-start"
                onClick={() =>
                  applyTransform("trimmed spaces", (t) =>
                    t
                      .split("\n")
                      .map((l) => l.replace(/[ \t]+/g, " ").trim())
                      .join("\n"),
                  )
                }
              >
                <Eraser className="h-3.5 w-3.5" /> Trim extra spaces
              </button>
              <button
                type="button"
                className="btn btn-sm w-full justify-start"
                onClick={() =>
                  applyTransform("no blank lines", (t) =>
                    t
                      .split("\n")
                      .filter((l) => l.trim().length > 0)
                      .join("\n"),
                  )
                }
              >
                Remove empty lines
              </button>
              <button
                type="button"
                className="btn btn-sm w-full justify-start"
                onClick={() =>
                  applyTransform("unique lines", (t) =>
                    Array.from(new Set(t.split("\n"))).join("\n"),
                  )
                }
              >
                Deduplicate lines
              </button>
              <button
                type="button"
                className="btn btn-sm w-full justify-start"
                onClick={() =>
                  applyTransform("sorted lines (A–Z)", (t) =>
                    t
                      .split("\n")
                      .sort((a, b) => a.localeCompare(b))
                      .join("\n"),
                  )
                }
              >
                Sort lines A → Z
              </button>
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
