"use client";

import {
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CornerDownRight,
  Layers,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { TraceStep, TraceValue, VisualizeResponse } from "@/lib/visualizer-types";
import { cn } from "@/lib/utils";

type StepDiff = {
  label: string;
  tone: "created" | "updated" | "stdout";
};

function formatCompactVal(val: unknown): string {
  if (val === null) return "null";
  if (val === undefined) return "undefined";
  if (typeof val === "string") {
    const clean = val.length > 26 ? `${val.slice(0, 26)}…` : val;
    return `"${clean}"`;
  }
  if (Array.isArray(val)) {
    const preview = val
      .slice(0, 5)
      .map((x) => (typeof x === "object" ? JSON.stringify(x) : String(x)))
      .join(", ");
    return `[${preview}${val.length > 5 ? ", …" : ""}]`;
  }
  if (typeof val === "object") {
    const str = JSON.stringify(val);
    return str.length > 34 ? `${str.slice(0, 34)}…` : str;
  }
  return String(val);
}

function explainStep(
  current: TraceStep,
  previous: TraceStep | null,
  next: TraceStep | null,
  lines: string[],
): { headline: string; detail: string; diffs: StepDiff[] } {
  const rawLine = (lines[current.line - 1] ?? "").trim();
  const topFrame = current.stack[current.stack.length - 1];
  const prevTopFrame = previous?.stack[previous.stack.length - 1];

  // Collect real variable diffs on top frame (or across frames)
  const diffs: StepDiff[] = [];
  if (topFrame) {
    const prevSameFunc =
      previous?.stack.find((f) => f.func === topFrame.func) ??
      (previous && previous.stack.length === current.stack.length ? prevTopFrame : undefined);

    for (const [k, info] of Object.entries(topFrame.locals)) {
      const prevInfo = prevSameFunc?.locals[k];
      const curStr = JSON.stringify(info.val);
      const prevStr = prevInfo ? JSON.stringify(prevInfo.val) : undefined;
      if (!prevInfo && previous) {
        diffs.push({ label: `${k} = ${formatCompactVal(info.val)}`, tone: "created" });
      } else if (prevInfo && prevStr !== curStr) {
        diffs.push({
          label: `${k}: ${formatCompactVal(prevInfo.val)} → ${formatCompactVal(info.val)}`,
          tone: "updated",
        });
      }
    }
  }

  // Newly printed stdout on this step
  const prevOut = previous?.stdout ?? "";
  const addedOut =
    current.stdout.length > prevOut.length && current.stdout.startsWith(prevOut)
      ? current.stdout.slice(prevOut.length).trim()
      : !previous && current.stdout.trim()
        ? current.stdout.trim()
        : "";
  if (addedOut) {
    const shortOut = addedOut.length > 48 ? `${addedOut.slice(0, 48)}…` : addedOut;
    diffs.push({ label: `printed "${shortOut}"`, tone: "stdout" });
  }

  // 1. Exception event
  if (current.event === "exception" || current.error) {
    return {
      headline: `Runtime error occurred on line ${current.line}`,
      detail: current.error || "An exception interrupted normal execution here.",
      diffs,
    };
  }

  // 2. Function call event
  if (current.event === "call") {
    const argList = topFrame
      ? Object.entries(topFrame.locals)
          .map(([k, v]) => `${k} = ${formatCompactVal(v.val)}`)
          .join(", ")
      : "";
    return {
      headline: `Entered function ${current.func}()`,
      detail: argList
        ? `A new stack frame for ${current.func}() was created with ${argList}.`
        : `A new stack frame for ${current.func}() was pushed onto the call stack.`,
      diffs,
    };
  }

  // 3. Return event
  if (current.event === "return") {
    const caller =
      current.stack.length > 1 ? current.stack[current.stack.length - 2].func : null;
    const retText =
      current.ret !== undefined && current.ret !== null
        ? formatCompactVal(current.ret)
        : "None / void";
    return {
      headline:
        current.func === "<module>" || current.func === "<main>"
          ? "Finished running the program"
          : `Returning ${retText} from ${current.func}()`,
      detail: caller
        ? `Exiting ${current.func}() and handing control back to ${caller}().`
        : "Top-level execution completed cleanly.",
      diffs,
    };
  }

  // 4. Line execution — explain based on real code statement + state change
  if (/^(?:def|async\s+def|function|async\s+function)\s+([a-zA-Z_$][\w$]*)/.test(rawLine)) {
    const fnName = rawLine.match(/(?:def|function)\s+([a-zA-Z_$][\w$]*)/)?.[1] ?? "function";
    return {
      headline: `Defined function ${fnName}()`,
      detail: `Registers ${fnName}() in memory so it can be invoked later (the body isn't executed yet).`,
      diffs,
    };
  }

  if (/^(?:import|from|#include|using|require)\b/.test(rawLine)) {
    return {
      headline: `Loading module / header`,
      detail: `Makes external library features from "${rawLine}" available to your program.`,
      diffs,
    };
  }

  if (/^(?:for|while)\b/.test(rawLine)) {
    const loopKind = rawLine.startsWith("for") ? "for-loop" : "while-loop";
    const condMatch = rawLine.match(/^(?:for|while)\s*\(?([^:{]+?)\)?\s*[:{]?$/);
    const expr = condMatch?.[1]?.trim() ?? rawLine;
    const enteringNext =
      next && next.line > current.line && next.line <= current.line + 2
        ? "Condition is true — entering the next loop iteration."
        : next && next.line > current.line + 2
          ? "Loop condition finished — jumping past the loop body."
          : "Evaluating the loop condition to decide whether to continue iterating.";
    return {
      headline: `Checking ${loopKind}: ${expr}`,
      detail: enteringNext,
      diffs,
    };
  }

  if (/^(?:if|elif|else\s+if)\b/.test(rawLine)) {
    const cond = rawLine.replace(/^(?:if|elif|else\s+if)\s*\(?/, "").replace(/\)?\s*[:{]?\s*$/, "");
    return {
      headline: `Evaluating condition: ${cond}`,
      detail:
        next && next.line === current.line + 1
          ? "Condition evaluated to true — executing the matching branch."
          : "Checking whether this branch should execute.",
      diffs,
    };
  }

  if (/^return\b/.test(rawLine)) {
    const expr = rawLine.replace(/^return\s*/, "").replace(/;$/, "").trim();
    return {
      headline: expr ? `Preparing to return ${expr}` : `Returning from ${current.func}()`,
      detail: `Evaluates the return expression and exits ${current.func}().`,
      diffs,
    };
  }

  if (/\b(?:print|console\.log|printf|puts|System\.out\.print|std::cout|cout)\b/.test(rawLine)) {
    return {
      headline: addedOut ? `Printed output to console` : `Executing output statement`,
      detail: addedOut
        ? `Wrote "${addedOut.slice(0, 80)}" to standard output.`
        : `Evaluating "${rawLine}" and sending the result to the output console.`,
      diffs,
    };
  }

  if (/\b(?:input|scanf|fgets|readLine|Scanner|std::cin|gets)\b/.test(rawLine)) {
    return {
      headline: `Reading from Standard Input (stdin)`,
      detail:
        diffs.length > 0
          ? `Read input value and stored it in memory.`
          : `Consumes the next line/token from the stdin box.`,
      diffs,
    };
  }

  if (/\.(?:append|push|add|insert|extend|pop|remove|sort)\s*\(/.test(rawLine)) {
    return {
      headline: `Updating collection in place`,
      detail:
        diffs.length > 0
          ? `Modified the list/array on line ${current.line} (${diffs[0].label}).`
          : `Executing "${rawLine}" to mutate the data structure.`,
      diffs,
    };
  }

  if (/[\+\-\*\/]=|\+\+|--/.test(rawLine)) {
    return {
      headline:
        diffs.length > 0 ? `Updated variable (${diffs[0].label})` : `Updating variable value`,
      detail: `Computes the right-hand side of "${rawLine}" and updates the stored value.`,
      diffs,
    };
  }

  if (/=/.test(rawLine) && !/==|!=|<=|>=/.test(rawLine)) {
    const target = rawLine.split("=")[0].trim();
    const callsNext = next?.event === "call";
    return {
      headline: callsNext
        ? `Calling ${next.func}() to compute ${target}`
        : diffs.length > 0
          ? `Assigned ${diffs[0].label}`
          : `Evaluating assignment for ${target}`,
      detail: callsNext
        ? `Pausing line ${current.line} while ${next.func}() runs to produce the value for ${target}.`
        : `Evaluates "${rawLine}" and stores the result in memory.`,
      diffs,
    };
  }

  if (next?.event === "call") {
    return {
      headline: `Calling function ${next.func}()`,
      detail: `Jumping from line ${current.line} into ${next.func}() with a new stack frame.`,
      diffs,
    };
  }

  return {
    headline: rawLine ? `Executing line ${current.line}` : `Stepping through ${current.func}()`,
    detail:
      diffs.length > 0
        ? `State updated: ${diffs.map((d) => d.label).join(" · ")}.`
        : rawLine
          ? `Running: ${rawLine}`
          : "Advancing to the next instruction.",
    diffs,
  };
}

function ValueRenderer({ info }: { info: TraceValue }) {
  const { val, type } = info;

  if (Array.isArray(val)) {
    if (val.length === 0) {
      return <span className="font-mono text-xs text-muted">[] (empty)</span>;
    }
    return (
      <div className="mt-1.5 flex flex-wrap gap-1">
        {val.map((item, idx) => (
          <div
            key={idx}
            className="flex flex-col items-center rounded-lg border border-line bg-panel px-2 py-1 font-mono"
          >
            <span className="text-[9px] text-muted">[{idx}]</span>
            <span className="text-[11.5px] font-bold text-ink">
              {typeof item === "object" && item !== null ? JSON.stringify(item) : String(item)}
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (val !== null && typeof val === "object") {
    const entries = Object.entries(val as Record<string, unknown>);
    if (entries.length === 0) {
      return <span className="font-mono text-xs text-muted">{"{}"}</span>;
    }
    return (
      <div className="mt-1.5 grid gap-1 sm:grid-cols-2">
        {entries.map(([k, v]) => (
          <div
            key={k}
            className="flex items-center justify-between gap-2 rounded-lg border border-line bg-panel px-2 py-1 font-mono text-[11px]"
          >
            <span className="truncate font-semibold text-brand-600 dark:text-brand-300">{k}</span>
            <span className="truncate text-ink">
              {typeof v === "object" && v !== null ? JSON.stringify(v) : String(v)}
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (type === "str" || type === "string") {
    return (
      <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
        &quot;{String(val)}&quot;
      </span>
    );
  }

  if (val === null) {
    return <span className="font-mono text-xs italic text-muted">None / null</span>;
  }

  return <span className="font-mono text-xs font-bold text-ink">{String(val)}</span>;
}

export function CodeVisualizerPanel({
  code,
  filename,
  trace,
  onClose,
}: {
  code: string;
  filename: string;
  trace: VisualizeResponse;
  onClose: () => void;
}) {
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(750);
  const activeLineRef = useRef<HTMLDivElement>(null);

  const steps = trace.steps;
  const total = steps.length;
  const current = steps[Math.min(stepIdx, Math.max(0, total - 1))];
  const previous = stepIdx > 0 ? steps[stepIdx - 1] : null;
  const nextStep = stepIdx < total - 1 ? steps[stepIdx + 1] : null;
  const lines = useMemo(() => code.split("\n"), [code]);

  const explanation = useMemo(() => {
    if (!current) return null;
    return explainStep(current, previous, nextStep, lines);
  }, [current, previous, nextStep, lines]);

  useEffect(() => {
    setStepIdx(0);
    setPlaying(false);
  }, [trace]);

  useEffect(() => {
    if (!playing || total <= 1) return;
    const timer = setInterval(() => {
      setStepIdx((cur) => {
        if (cur >= total - 1) {
          setPlaying(false);
          return cur;
        }
        return cur + 1;
      });
    }, speedMs);
    return () => clearInterval(timer);
  }, [playing, speedMs, total]);

  useEffect(() => {
    activeLineRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [stepIdx]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
      if (e.key === "ArrowRight") {
        setPlaying(false);
        setStepIdx((c) => Math.min(total - 1, c + 1));
      } else if (e.key === "ArrowLeft") {
        setPlaying(false);
        setStepIdx((c) => Math.max(0, c - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [total]);

  // Compute changed variable keys per frame compared to previous step
  const prevLocalsMap = useMemo(() => {
    const map = new Map<string, string>();
    if (!previous) return map;
    for (const frame of previous.stack) {
      for (const [k, v] of Object.entries(frame.locals)) {
        map.set(`${frame.func}:${k}`, JSON.stringify(v.val));
      }
    }
    return map;
  }, [previous]);

  if (total === 0) {
    return (
      <div className="border-t border-line bg-panel p-6">
        <div className="flex items-center justify-between">
          <p className="font-heading text-sm font-bold text-ink">Execution Visualizer</p>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            <X className="h-3.5 w-3.5" /> Back to Editor
          </button>
        </div>
        <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-4 font-mono text-xs text-red-600 dark:text-red-300">
          {trace.error || "No execution steps could be captured for this program."}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 bg-bg lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      {/* LEFT SIDE: Pure Code Execution View */}
      <div className="flex min-h-[500px] min-w-0 flex-col border-b border-line bg-[#0f1117] font-mono text-[13px] lg:max-h-[620px] lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-2 border-b border-zinc-800 bg-[#0b0d12] px-4 py-2.5 text-[11px] text-zinc-400">
          <div className="flex min-w-0 items-center gap-2">
            <span className="h-2 w-2 shrink-0 rounded-full bg-brand-500" />
            <span className="truncate font-bold text-zinc-200">{filename}</span>
            <span className="hidden text-zinc-500 sm:inline">· {trace.engine}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 font-sans text-[11px] font-bold text-zinc-200 transition hover:border-brand-500 hover:text-white"
          >
            <X className="h-3.5 w-3.5" /> Edit Code
          </button>
        </div>

        <div className="flex-1 overflow-auto py-3">
          {lines.map((lineText, idx) => {
            const lineNum = idx + 1;
            const isActive = current.line === lineNum;
            const isPrev = previous?.line === lineNum && !isActive;
            return (
              <div
                key={lineNum}
                ref={isActive ? activeLineRef : undefined}
                className={cn(
                  "flex items-start gap-3 px-4 py-0.5 transition-colors",
                  isActive && "border-l-[3px] border-brand-500 bg-brand-500/20 text-white",
                  isPrev && "bg-zinc-800/45 text-zinc-300",
                  !isActive && !isPrev && "text-zinc-300",
                )}
              >
                <span className="flex w-10 shrink-0 select-none items-center justify-end gap-1 text-right text-[11px] text-zinc-500">
                  {isActive ? <ArrowRight className="h-3.5 w-3.5 text-brand-400" /> : null}
                  {lineNum}
                </span>
                <pre className="whitespace-pre-wrap break-all leading-[1.65]">
                  {lineText || " "}
                </pre>
              </div>
            );
          })}
        </div>
      </div>

      {/* RIGHT SIDE: Step Controls, Live Explanation, Variables & Output */}
      <div className="flex min-h-[500px] min-w-0 flex-col bg-panel lg:max-h-[620px]">
        {/* Step Playback & Scrubber */}
        <div className="space-y-2.5 border-b border-line bg-panel-2/80 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                className="icon-btn h-8 w-8"
                disabled={stepIdx === 0}
                onClick={() => {
                  setPlaying(false);
                  setStepIdx(0);
                }}
                title="First step"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                className="btn btn-sm"
                disabled={stepIdx === 0}
                onClick={() => {
                  setPlaying(false);
                  setStepIdx((c) => Math.max(0, c - 1));
                }}
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </button>
              <button
                type="button"
                className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-brand-600 px-3 font-heading text-xs font-bold text-white shadow-xs transition hover:bg-brand-700"
                onClick={() => {
                  if (stepIdx >= total - 1) setStepIdx(0);
                  setPlaying((p) => !p);
                }}
              >
                {playing ? (
                  <Pause className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5 fill-current" />
                )}
                {playing ? "Pause" : "Auto-Step"}
              </button>
              <button
                type="button"
                className="btn btn-sm"
                disabled={stepIdx >= total - 1}
                onClick={() => {
                  setPlaying(false);
                  setStepIdx((c) => Math.min(total - 1, c + 1));
                }}
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                className="icon-btn h-8 w-8"
                disabled={stepIdx >= total - 1}
                onClick={() => {
                  setPlaying(false);
                  setStepIdx(total - 1);
                }}
                title="Last step"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <select
                aria-label="Playback speed"
                value={speedMs}
                onChange={(e) => setSpeedMs(Number(e.target.value))}
                className="h-8 rounded-lg border border-line bg-panel px-2 font-mono text-[11px] font-semibold text-ink outline-none"
              >
                <option value={1300}>0.5×</option>
                <option value={750}>1×</option>
                <option value={350}>2×</option>
              </select>

              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase",
                  current.event === "exception"
                    ? "bg-red-500/15 text-red-600 dark:text-red-300"
                    : current.event === "return"
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : current.event === "call"
                        ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                        : "bg-brand-500/15 text-brand-700 dark:text-brand-300",
                )}
              >
                {current.event} · L{current.line}
              </span>
            </div>
          </div>

          {/* Step Scrubber Row */}
          <div className="flex items-center gap-3">
            <span className="shrink-0 font-mono text-[11px] font-bold text-ink">
              Step {stepIdx + 1} / {total}
            </span>
            <input
              type="range"
              min={0}
              max={Math.max(0, total - 1)}
              value={stepIdx}
              onChange={(e) => {
                setPlaying(false);
                setStepIdx(Number(e.target.value));
              }}
              aria-label="Execution step scrubber"
              className="range flex-1"
            />
            <span className="hidden shrink-0 font-mono text-[10px] text-muted sm:inline">
              ← / → keys
            </span>
          </div>
        </div>

        {/* Live Step Explanation Card (inside Inspector side) */}
        {explanation ? (
          <div
            className={cn(
              "border-b border-line px-4 py-3",
              current.event === "exception"
                ? "bg-red-500/10"
                : "bg-brand-50/70 dark:bg-brand-500/10",
            )}
          >
            <div className="flex items-start gap-2.5">
              <span
                className={cn(
                  "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border",
                  current.event === "exception"
                    ? "border-red-500/30 bg-red-500/15 text-red-600 dark:text-red-300"
                    : "border-brand-500/30 bg-brand-500/15 text-brand-700 dark:text-brand-300",
                )}
              >
                {current.event === "exception" ? (
                  <AlertTriangle className="h-3.5 w-3.5" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-brand-700 dark:text-brand-300">
                  What&apos;s happening · Line {current.line}
                </span>
                <p className="mt-0.5 font-heading text-[13.5px] font-bold leading-snug text-ink">
                  {explanation.headline}
                </p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
                  {explanation.detail}
                </p>
                {explanation.diffs.length > 0 ? (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {explanation.diffs.slice(0, 4).map((diff, i) => (
                      <span
                        key={i}
                        className={cn(
                          "inline-flex items-center rounded-lg border px-2 py-0.5 font-mono text-[11px] font-bold",
                          diff.tone === "stdout"
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            : diff.tone === "created"
                              ? "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300"
                              : "border-brand-500/35 bg-panel text-brand-700 dark:text-brand-200",
                        )}
                      >
                        {diff.label}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        {/* Frames & Variables */}
        <div className="flex-1 space-y-4 overflow-auto p-4">
            {/* Call Stack & Memory Frames */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h4 className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-muted">
                  <Layers className="h-3.5 w-3.5 text-brand-500" />
                  Frames &amp; Variables ({current.stack.length})
                </h4>
                {trace.truncated ? (
                  <span className="font-mono text-[10px] text-amber-600 dark:text-amber-400">
                    Capped at {total} steps
                  </span>
                ) : null}
              </div>

              <div className="space-y-2.5">
                {current.stack.map((frame, fIdx) => {
                  const isTop = fIdx === current.stack.length - 1;
                  const entries = Object.entries(frame.locals);
                  return (
                    <div
                      key={`${frame.func}-${fIdx}`}
                      className={cn(
                        "rounded-xl border p-3 transition",
                        isTop
                          ? "border-brand-500/50 bg-brand-50/40 dark:bg-brand-500/10"
                          : "border-line bg-panel-2/60",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-extrabold text-ink">
                          {frame.func}()
                        </span>
                        <span className="rounded bg-panel px-1.5 py-0.5 font-mono text-[10px] text-muted">
                          line {frame.line}
                        </span>
                      </div>

                      {entries.length === 0 ? (
                        <p className="mt-2 font-mono text-[11px] italic text-muted">
                          No local variables yet
                        </p>
                      ) : (
                        <div className="mt-2.5 space-y-2">
                          {entries.map(([varName, info]) => {
                            const prevSerialized = prevLocalsMap.get(`${frame.func}:${varName}`);
                            const curSerialized = JSON.stringify(info.val);
                            const changed =
                              stepIdx > 0 && prevSerialized !== curSerialized;
                            return (
                              <div
                                key={varName}
                                className={cn(
                                  "rounded-lg border px-2.5 py-2 transition",
                                  changed
                                    ? "border-brand-500/60 bg-panel shadow-xs"
                                    : "border-line bg-panel-2/60",
                                )}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-mono text-xs font-bold text-ink">
                                      {varName}
                                    </span>
                                    <span className="rounded bg-panel-2 px-1.5 py-0.5 font-mono text-[9.5px] text-muted">
                                      {info.type}
                                    </span>
                                    {changed ? (
                                      <span className="rounded-full bg-brand-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-brand-700 dark:text-brand-300">
                                        updated
                                      </span>
                                    ) : null}
                                  </div>
                                  {!Array.isArray(info.val) &&
                                  (info.val === null || typeof info.val !== "object") ? (
                                    <ValueRenderer info={info} />
                                  ) : null}
                                </div>
                                {Array.isArray(info.val) ||
                                (info.val !== null && typeof info.val === "object") ? (
                                  <ValueRenderer info={info} />
                                ) : null}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Return value banner */}
            {current.event === "return" && current.ret !== undefined ? (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 font-mono text-xs text-emerald-700 dark:text-emerald-300">
                <CornerDownRight className="h-4 w-4 shrink-0" />
                <span>
                  <strong>Return value:</strong>{" "}
                  {typeof current.ret === "object"
                    ? JSON.stringify(current.ret)
                    : String(current.ret)}
                </span>
              </div>
            ) : null}

            {/* Exception / Error banner */}
            {current.error || trace.error ? (
              <div className="flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2.5 font-mono text-xs text-red-600 dark:text-red-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span className="whitespace-pre-wrap">{current.error || trace.error}</span>
              </div>
            ) : null}
          </div>

          {/* Step-by-step Stdout Console */}
          <div className="border-t border-line bg-[#111215] p-3.5 text-zinc-100">
            <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-zinc-400">
              <Terminal className="h-3.5 w-3.5 text-brand-400" /> Output at Step {stepIdx + 1}
            </div>
            <pre className="max-h-[120px] overflow-auto whitespace-pre-wrap font-mono text-xs text-emerald-300">
              {current.stdout || "(no output printed yet)"}
            </pre>
          </div>
      </div>
    </div>
  );
}
