"use client";

import {
  CheckCircle2,
  Clock,
  Copy,
  CornerDownLeft,
  Cpu,
  Eraser,
  Play,
  Terminal,
  X,
  XCircle,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Spinner } from "@/components/ui";
import type { CompilerSpec } from "@/lib/compilers";
import type { DynamicLoopSpec, InterleavedChunk, StdinAnalysis } from "@/lib/terminal-stdin";
import { cn } from "@/lib/utils";

export type TerminalRunMetrics = {
  status: string;
  exitCode: number;
  timeMs?: number;
  memoryKb?: number;
  engine: string;
};

export type TerminalEntryInput =
  | { kind: "command"; text: string; promptTag: string }
  | { kind: "stdin"; label?: string; text: string }
  | { kind: "stdout"; text: string; interleaved?: InterleavedChunk[] }
  | { kind: "compile"; text: string }
  | { kind: "stderr"; text: string }
  | { kind: "error"; title: string; text: string }
  | { kind: "hint"; title: string; text: string; actionLabel?: string }
  | { kind: "meta"; text: string; ok: boolean }
  | { kind: "system"; text: string };

export type TerminalEntry = TerminalEntryInput & { id: number };

export type TerminalInputSession = {
  command: string;
  collectedLines: string[];
  shownPrompts: string[];
  expectedLines: number;
  insideLoop: boolean;
  prompts: string[];
  headerPrompt?: string;
  tokenReads?: boolean;
  loopStopValue?: string;
  dynamicLoop?: DynamicLoopSpec;
};

type CompilerTerminalProps = {
  spec: CompilerSpec;
  entries: TerminalEntry[];
  running: boolean;
  visualizing: boolean;
  canVisualize: boolean;
  lastMetrics: TerminalRunMetrics | null;
  queuedStdin: string;
  stdinAnalysis: StdinAnalysis;
  inputSession: TerminalInputSession | null;
  onClearQueuedStdin: () => void;
  onRetryInteractiveInput: () => void;
  onSubmitInputLine: (line: string) => void;
  onFinishInputSession: (currentDraft: string) => void;
  onCancelInputSession: () => void;
  onShellCommand: (cmd: string) => void;
  onClearTerminal: () => void;
  onCopyOutput: () => void;
  hasCopyableOutput: boolean;
  fullscreen?: boolean;
  modeSwitch?: React.ReactNode;
};

export function CompilerTerminal({
  spec,
  entries,
  running,
  visualizing,
  canVisualize,
  lastMetrics,
  queuedStdin,
  stdinAnalysis,
  inputSession,
  onClearQueuedStdin,
  onRetryInteractiveInput,
  onSubmitInputLine,
  onFinishInputSession,
  onCancelInputSession,
  onShellCommand,
  onClearTerminal,
  onCopyOutput,
  hasCopyableOutput,
  fullscreen,
  modeSwitch,
}: CompilerTerminalProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [draft, setDraft] = useState("");
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);

  const promptHost = `zestbench@${spec.id}`;

  // Auto-scroll terminal to bottom whenever entries, running state, or input session updates
  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [entries, running, visualizing, inputSession]);

  // Focus inline input immediately when entering interactive stdin mode
  useEffect(() => {
    if (inputSession) {
      setDraft("");
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [inputSession]);

  // Reset local draft when switching language
  useEffect(() => {
    setDraft("");
    setHistoryIdx(-1);
  }, [spec.slug]);

  const handleTerminalClick = () => {
    const sel = typeof window !== "undefined" ? window.getSelection()?.toString() : "";
    if (!sel) {
      inputRef.current?.focus();
    }
  };

  const collectedTokenCount = (() => {
    if (!inputSession) return 0;
    if (!inputSession.tokenReads) return inputSession.collectedLines.length;
    return inputSession.collectedLines.reduce((acc, ln) => {
      const toks = ln.trim().split(/\s+/).filter(Boolean).length;
      return acc + Math.max(1, toks);
    }, 0);
  })();

  const currentPromptLabel = (() => {
    if (!inputSession) return "";
    const idx = inputSession.tokenReads ? collectedTokenCount : inputSession.collectedLines.length;
    const detected =
      inputSession.insideLoop && inputSession.prompts.length > 0
        ? inputSession.prompts[idx % inputSession.prompts.length]
        : inputSession.prompts[idx];
    if (detected) {
      const clean = detected.replace(/:\s*$/, "");
      const isRepeatedPrompt =
        !inputSession.insideLoop &&
        inputSession.expectedLines > 1 &&
        inputSession.prompts.filter((p) => p.replace(/:\s*$/, "") === clean).length > 1;
      if (isRepeatedPrompt) {
        return `${clean} (${idx + 1}/${inputSession.expectedLines}): `;
      }
      return `${clean}: `;
    }
    if (inputSession.headerPrompt) {
      if (!inputSession.insideLoop && inputSession.expectedLines > 1) {
        return `[${idx + 1}/${inputSession.expectedLines}] › `;
      }
      return "› ";
    }
    if (inputSession.insideLoop) return `stdin[${idx + 1}] › `;
    if (inputSession.expectedLines > 1) {
      return `input (${idx + 1}/${inputSession.expectedLines}) › `;
    }
    return "stdin › ";
  })();

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Ctrl+L clears terminal (only in shell mode)
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "l") {
      e.preventDefault();
      if (!inputSession) onClearTerminal();
      return;
    }

    if (inputSession) {
      if (e.key === "Escape") {
        e.preventDefault();
        setDraft("");
        onCancelInputSession();
        return;
      }
      // Ctrl+D or Ctrl+Enter submits collected stdin immediately and runs
      if (
        (e.ctrlKey || e.metaKey) &&
        (e.key.toLowerCase() === "d" || e.key === "Enter")
      ) {
        e.preventDefault();
        const val = draft;
        setDraft("");
        onFinishInputSession(val);
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        const val = draft;
        setDraft("");
        // Shift+Enter always queues another line without auto-running
        if (e.shiftKey) {
          onSubmitInputLine(val);
          return;
        }
        // In loop mode, empty Enter after at least 1 line finishes and runs
        if (inputSession.insideLoop && val === "" && inputSession.collectedLines.length > 0) {
          onFinishInputSession("");
          return;
        }
        // In loop mode with a detected stop sentinel (e.g. `while (a != 0)`), entering that stop value finishes and runs immediately
        if (inputSession.insideLoop && inputSession.loopStopValue !== undefined && val.trim() !== "") {
          const tokens = val.trim().split(/\s+/);
          if (
            val.trim() === inputSession.loopStopValue ||
            tokens[tokens.length - 1] === inputSession.loopStopValue
          ) {
            onFinishInputSession(val);
            return;
          }
        }
        const addedTokens = inputSession.tokenReads
          ? Math.max(1, val.trim().split(/\s+/).filter(Boolean).length)
          : 1;
        const nextCount = collectedTokenCount + addedTokens;
        if (!inputSession.insideLoop && nextCount >= inputSession.expectedLines) {
          onFinishInputSession(val);
        } else {
          onSubmitInputLine(val);
        }
      }
      return;
    }

    // Idle Shell Mode
    if (e.key === "Enter") {
      e.preventDefault();
      const cmd = draft.trim();
      setDraft("");
      setHistoryIdx(-1);
      if (!cmd) return;
      setCmdHistory((prev) => [cmd, ...prev.filter((c) => c !== cmd)].slice(0, 30));
      onShellCommand(cmd);
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (cmdHistory.length === 0) return;
      const next = Math.min(cmdHistory.length - 1, historyIdx + 1);
      setHistoryIdx(next);
      setDraft(cmdHistory[next] ?? "");
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setDraft("");
      } else {
        const next = historyIdx - 1;
        setHistoryIdx(next);
        setDraft(cmdHistory[next] ?? "");
      }
    }
  };

  const compactQueuedPreview = queuedStdin.trim().replace(/\s+/g, " ");

  return (
    <div className={cn("flex min-w-0 flex-col bg-panel", fullscreen && "min-h-0")}>
      {/* Terminal Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel-2/60 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {modeSwitch ? (
            modeSwitch
          ) : (
            <>
              <Terminal className="h-4 w-4 text-brand-500" />
              <span className="text-[12px] font-extrabold text-ink">Interactive Terminal</span>
            </>
          )}
          {inputSession ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-600 dark:text-amber-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
              Waiting for input
            </span>
          ) : running || visualizing ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-brand-700 dark:text-brand-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-500" />
              {visualizing ? "Tracing" : "Running"}
            </span>
          ) : lastMetrics ? (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold",
                lastMetrics.exitCode === 0
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "bg-red-500/15 text-red-600 dark:text-red-300",
              )}
            >
              {lastMetrics.exitCode === 0 ? (
                <CheckCircle2 className="h-3 w-3" />
              ) : (
                <XCircle className="h-3 w-3" />
              )}
              {lastMetrics.status}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          {hasCopyableOutput ? (
            <button type="button" className="btn btn-sm" onClick={onCopyOutput}>
              <Copy className="h-3 w-3" /> Copy
            </button>
          ) : null}
          <button type="button" className="btn btn-sm" onClick={onClearTerminal}>
            <Eraser className="h-3 w-3" /> Clear
          </button>
        </div>
      </div>

      {/* Queued Preset Input Pill (shown when example/share pre-populated stdin) */}
      {compactQueuedPreview && !inputSession ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/90 bg-[#12141a] px-4 py-1.5 font-mono text-[11px] text-zinc-300">
          <div className="flex min-w-0 items-center gap-2">
            <span className="rounded bg-brand-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-brand-300">
              Preset stdin
            </span>
            <span className="truncate text-zinc-300" title={queuedStdin}>
              {compactQueuedPreview}
            </span>
          </div>
          <button
            type="button"
            onClick={onClearQueuedStdin}
            className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
            title="Clear preset input so terminal prompts you interactively"
          >
            <X className="h-3 w-3" /> Prompt me instead
          </button>
        </div>
      ) : null}

      {/* Scrollable Terminal Body */}
      <div
        ref={scrollRef}
        onClick={handleTerminalClick}
        className={cn(
          "flex min-h-[340px] flex-1 cursor-text flex-col overflow-auto bg-[#0c0e13] p-4 font-mono text-[13px] leading-relaxed text-zinc-100",
          !fullscreen && "max-h-[460px] lg:max-h-[560px]",
        )}
      >
        {/* Welcome Banner when terminal is empty */}
        {entries.length === 0 && !running && !visualizing && !inputSession ? (
          <div className="mb-3 space-y-1.5 text-[12px] text-zinc-400">
            <p className="text-zinc-200">
              <span className="font-bold text-brand-400">ZestBench Terminal</span>{" "}
              <span className="text-zinc-500">· {spec.version}</span>
            </p>
            <p className="text-[11.5px] text-zinc-400">
              Click <span className="font-semibold text-zinc-200">Run Code</span> (Ctrl+Enter) or
              type a command below (<code className="text-brand-300">run</code>,{" "}
              <code className="text-brand-300">input</code>
              {canVisualize ? (
                <>
                  , <code className="text-brand-300">visualize</code>
                </>
              ) : null}
              , <code className="text-brand-300">help</code>).
            </p>
            {stdinAnalysis.readsStdin && !compactQueuedPreview ? (
              <p className="text-[11.5px] text-amber-300/90">
                ↳ Input detected in {spec.filename} — pressing Run will prompt you right here in the
                terminal.
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Transcript */}
        <div className="space-y-2">
          {entries.map((entry) => {
            if (entry.kind === "command") {
              return (
                <div key={entry.id} className="flex flex-wrap items-baseline gap-1.5 text-[12.5px]">
                  <span className="select-none font-bold text-brand-400">{entry.promptTag}</span>
                  <span className="select-none text-zinc-500">$</span>
                  <span className="break-all text-zinc-100">{entry.text}</span>
                </div>
              );
            }
            if (entry.kind === "stdin") {
              return (
                <div key={entry.id} className="flex items-baseline gap-1.5 pl-1 text-[12.5px]">
                  <span className="select-none text-amber-400/90">{entry.label || "stdin › "}</span>
                  <span className="whitespace-pre-wrap break-words text-sky-300">{entry.text}</span>
                </div>
              );
            }
            if (entry.kind === "compile") {
              return (
                <div
                  key={entry.id}
                  className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-200"
                >
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-amber-400">
                    Compiler Output
                  </p>
                  <pre className="whitespace-pre-wrap break-words">{entry.text}</pre>
                </div>
              );
            }
            if (entry.kind === "stdout") {
              if (entry.interleaved && entry.interleaved.length > 0) {
                return (
                  <pre
                    key={entry.id}
                    className="whitespace-pre-wrap break-words text-[13px] text-emerald-300"
                  >
                    {entry.interleaved.map((chunk, cIdx) => (
                      <span
                        key={cIdx}
                        className={chunk.kind === "in" ? "font-semibold text-sky-300" : undefined}
                      >
                        {chunk.text}
                      </span>
                    ))}
                  </pre>
                );
              }
              return (
                <pre
                  key={entry.id}
                  className="whitespace-pre-wrap break-words text-[13px] text-emerald-300"
                >
                  {entry.text}
                </pre>
              );
            }
            if (entry.kind === "stderr") {
              return (
                <div
                  key={entry.id}
                  className="rounded-lg border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-300"
                >
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-red-400">
                    Standard Error
                  </p>
                  <pre className="whitespace-pre-wrap break-words">{entry.text}</pre>
                </div>
              );
            }
            if (entry.kind === "error") {
              return (
                <div
                  key={entry.id}
                  className="rounded-lg border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-300"
                >
                  <p className="font-bold">{entry.title}</p>
                  <p className="mt-0.5 whitespace-pre-wrap break-words">{entry.text}</p>
                </div>
              );
            }
            if (entry.kind === "hint") {
              return (
                <div
                  key={entry.id}
                  className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-2.5 font-sans text-xs text-amber-200"
                >
                  <p className="font-bold text-amber-300">{entry.title}</p>
                  <p className="mt-0.5 whitespace-pre-wrap break-words leading-relaxed text-amber-100/90">
                    {entry.text}
                  </p>
                  {entry.actionLabel ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRetryInteractiveInput();
                      }}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-brand-600 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-brand-700"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      {entry.actionLabel}
                    </button>
                  ) : null}
                </div>
              );
            }
            if (entry.kind === "meta") {
              return (
                <p
                  key={entry.id}
                  className={cn(
                    "border-b border-zinc-800/70 pb-2 text-[11px]",
                    entry.ok ? "text-zinc-500" : "text-red-400/80",
                  )}
                >
                  {entry.text}
                </p>
              );
            }
            return (
              <pre
                key={entry.id}
                className="whitespace-pre-wrap break-words text-[12px] text-zinc-300"
              >
                {entry.text}
              </pre>
            );
          })}
        </div>

        {/* Active Spinner Row */}
        {running || visualizing ? (
          <div className="mt-2.5 flex items-center gap-2 text-xs text-zinc-400">
            <Spinner className="h-3.5 w-3.5 text-brand-400" />
            <span>
              {visualizing
                ? `Building step-by-step trace for ${spec.filename}…`
                : `Compiling and executing ${spec.filename}…`}
            </span>
          </div>
        ) : null}

        {/* Live Inline Prompt (either Interactive STDIN mode OR Shell Prompt mode) */}
        {!running && !visualizing ? (
          inputSession ? (
            <div className="mt-1.5 flex items-center gap-1.5 pl-1">
              <span className="shrink-0 select-none font-bold text-amber-300">
                {currentPromptLabel}
              </span>
              <input
                ref={inputRef}
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                aria-label="Terminal standard input"
                placeholder={
                  inputSession.insideLoop
                    ? inputSession.loopStopValue !== undefined
                      ? `Type value & Enter (${inputSession.loopStopValue} to stop)`
                      : "Type value & Enter (empty Enter to run)"
                    : inputSession.tokenReads && inputSession.expectedLines > 1
                      ? "Type value (or space-separated values) & press Enter…"
                      : "Type input & press Enter…"
                }
                className="min-w-0 flex-1 border-0 bg-transparent font-mono text-[13px] text-sky-200 caret-brand-400 placeholder:text-zinc-600 !outline-none focus:ring-0"
              />
            </div>
          ) : (
            <div className="mt-2.5 flex items-center gap-1.5 pt-1">
              <span className="shrink-0 select-none font-bold text-brand-400">{promptHost}</span>
              <span className="shrink-0 select-none text-zinc-500">:~$</span>
              <input
                ref={inputRef}
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                aria-label="Interactive terminal command prompt"
                placeholder="Type run, input, clear, help…"
                className="min-w-0 flex-1 border-0 bg-transparent font-mono text-[13px] text-zinc-100 caret-brand-400 placeholder:text-zinc-600 !outline-none focus:ring-0"
              />
              {draft.trim() ? (
                <button
                  type="button"
                  onClick={() => {
                    const cmd = draft.trim();
                    setDraft("");
                    setHistoryIdx(-1);
                    setCmdHistory((prev) => [cmd, ...prev.filter((c) => c !== cmd)].slice(0, 30));
                    onShellCommand(cmd);
                  }}
                  className="inline-flex h-6 items-center gap-1 rounded bg-zinc-800 px-2 text-[10px] font-bold text-zinc-200 transition hover:bg-brand-600 hover:text-white"
                  title="Execute terminal command"
                >
                  <CornerDownLeft className="h-3 w-3" />
                </button>
              ) : null}
            </div>
          )
        ) : null}
      </div>

      {/* Bottom Metrics / Active Input Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 bg-[#0a0b0f] px-4 py-2 font-mono text-[10.5px] text-zinc-400">
        {inputSession && !running && !visualizing ? (
          <>
            <span className="text-zinc-400">
              {inputSession.insideLoop
                ? inputSession.loopStopValue !== undefined
                  ? `Loop · Enter adds value · ${inputSession.loopStopValue} runs`
                  : "Loop · Enter = add line · Empty Enter = run"
                : inputSession.tokenReads && inputSession.expectedLines > 1
                  ? `${Math.min(collectedTokenCount, inputSession.expectedLines)}/${inputSession.expectedLines} values · Enter per line or space-separated`
                  : inputSession.expectedLines > 1
                    ? `${inputSession.collectedLines.length}/${inputSession.expectedLines} inputs · Enter = next`
                    : "Enter = send & run · Esc = cancel"}
            </span>
            <div className="flex items-center gap-1.5">
              {inputSession.insideLoop ? (
                <button
                  type="button"
                  onClick={() => {
                    const val = draft;
                    setDraft("");
                    if (val.trim() !== "") {
                      onSubmitInputLine(val);
                    }
                    requestAnimationFrame(() => inputRef.current?.focus());
                  }}
                  className="rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 font-sans text-[10.5px] font-bold text-amber-200 transition hover:bg-amber-500/25"
                >
                  + Add line
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  const val = draft;
                  setDraft("");
                  onFinishInputSession(val);
                }}
                className="inline-flex items-center gap-1 rounded-md bg-brand-600 px-2 py-0.5 font-sans text-[10.5px] font-bold text-white transition hover:bg-brand-700"
              >
                <Play className="h-2.5 w-2.5 fill-current" /> Run
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraft("");
                  onCancelInputSession();
                }}
                className="rounded-md border border-zinc-700 bg-zinc-900 px-2 py-0.5 font-sans text-[10.5px] font-semibold text-zinc-300 transition hover:text-white"
              >
                Cancel
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3">
              {lastMetrics && typeof lastMetrics.timeMs === "number" ? (
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3 text-brand-400" /> {lastMetrics.timeMs} ms
                </span>
              ) : null}
              {lastMetrics && typeof lastMetrics.memoryKb === "number" ? (
                <span className="inline-flex items-center gap-1">
                  <Cpu className="h-3 w-3 text-brand-400" /> {(lastMetrics.memoryKb / 1024).toFixed(1)} MB
                </span>
              ) : null}
              {!lastMetrics ? (
                <span className="text-zinc-500">
                  Try: <button type="button" onClick={() => onShellCommand("run")} className="text-zinc-300 underline decoration-zinc-700 underline-offset-2 hover:text-brand-300">run</button> ·{" "}
                  <button type="button" onClick={() => onShellCommand("input")} className="text-zinc-300 underline decoration-zinc-700 underline-offset-2 hover:text-brand-300">input</button> ·{" "}
                  <button type="button" onClick={() => onShellCommand("help")} className="text-zinc-300 underline decoration-zinc-700 underline-offset-2 hover:text-brand-300">help</button>
                </span>
              ) : null}
            </div>
            <span className="text-zinc-500">
              {lastMetrics ? `Engine: ${lastMetrics.engine}` : `${spec.filename} · Interactive`}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
