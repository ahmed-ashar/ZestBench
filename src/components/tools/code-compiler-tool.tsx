"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Copy,
  Cpu,
  Download,
  Eraser,
  Eye,
  History,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Share2,
  Terminal,
  Upload,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CodeVisualizerPanel } from "@/components/tools/code-visualizer-panel";
import { CompilerSwitcherBar } from "@/components/tools/compiler-nav";
import { CopyButton, Segmented, Spinner, useToast } from "@/components/ui";
import { buildShareUrl, readShareFromHash } from "@/lib/code-share";
import { getCompilerBySlug } from "@/lib/compilers";
import { visualizeJavaScript } from "@/lib/js-visualizer";
import { cn, copyText, downloadText } from "@/lib/utils";
import { VISUALIZABLE_SLUGS, type VisualizeResponse } from "@/lib/visualizer-types";

type RunOutput = {
  stdout: string;
  stderr: string;
  compileOutput: string;
  status: string;
  exitCode: number;
  timeMs?: number;
  memoryKb?: number;
  engine: string;
};

type HistoryItem = {
  id: number;
  at: string;
  code: string;
  stdin: string;
  output: RunOutput;
};

function formatArg(arg: unknown): string {
  if (typeof arg === "string") return arg;
  if (arg instanceof Error) return arg.stack || arg.message;
  try {
    return JSON.stringify(arg, null, 2);
  } catch {
    return String(arg);
  }
}

/** Heuristic: does this snippet read from standard input when it runs? */
function readsFromStdin(source: string): boolean {
  const cleaned = source
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\/\/[^\n]*/g, " ");
  return /\b(cin|scanf|scanf_s|getline|getchar|fgets|gets|readLine|ReadLine|Scanner|readln|read_line)\b|(?:^|[^A-Za-z0-9_])(?:input|prompt)\s*\(/.test(
    cleaned,
  );
}

async function runBrowserJs(code: string): Promise<RunOutput> {
  const logs: string[] = [];
  const errs: string[] = [];
  const started = performance.now();

  const mockConsole = {
    log: (...args: unknown[]) => logs.push(args.map(formatArg).join(" ")),
    info: (...args: unknown[]) => logs.push(args.map(formatArg).join(" ")),
    warn: (...args: unknown[]) => errs.push("[warn] " + args.map(formatArg).join(" ")),
    error: (...args: unknown[]) => errs.push(args.map(formatArg).join(" ")),
    table: (data: unknown) => logs.push(formatArg(data)),
    clear: () => {
      logs.length = 0;
    },
  };

  try {
    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor as new (
      ...args: string[]
    ) => (c: typeof mockConsole) => Promise<unknown>;
    const fn = new AsyncFunction("console", code);
    const result = await fn(mockConsole);
    if (result !== undefined && logs.length === 0) {
      logs.push(formatArg(result));
    }
    return {
      stdout: logs.join("\n"),
      stderr: errs.join("\n"),
      compileOutput: "",
      status: errs.length ? "Completed with warnings" : "Accepted",
      exitCode: 0,
      timeMs: Math.max(1, Math.round(performance.now() - started)),
      engine: "Browser Sandbox",
    };
  } catch (err) {
    return {
      stdout: logs.join("\n"),
      stderr: err instanceof Error ? `${err.name}: ${err.message}` : String(err),
      compileOutput: "",
      status: "Runtime Error",
      exitCode: 1,
      timeMs: Math.max(1, Math.round(performance.now() - started)),
      engine: "Browser Sandbox",
    };
  }
}

export function CodeCompilerTool({ slug }: { slug: string }) {
  const spec = getCompilerBySlug(slug);
  const toast = useToast();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const stdinRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [code, setCode] = useState(spec?.examples[0]?.code ?? "");
  const [stdin, setStdin] = useState(spec?.examples[0]?.stdin ?? "");
  const [activeExample, setActiveExample] = useState(0);
  const [fontSize, setFontSize] = useState<number>(13);
  const [editorDark, setEditorDark] = useState(true);
  const [jsRuntime, setJsRuntime] = useState<"browser" | "node">("browser");
  const [running, setRunning] = useState(false);
  const [visualizing, setVisualizing] = useState(false);
  const [output, setOutput] = useState<RunOutput | null>(null);
  const [trace, setTrace] = useState<VisualizeResponse | null>(null);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const canVisualize = spec ? VISUALIZABLE_SLUGS.has(spec.slug) : false;
  const needsStdin = useMemo(() => readsFromStdin(code), [code]);

  // Load shared link OR localStorage draft on mount / slug change
  useEffect(() => {
    if (!spec) return;
    setOutput(null);
    setTrace(null);
    setNetworkError(null);
    setHistory([]);
    setShowHistory(false);

    const shared = readShareFromHash();
    if (shared && typeof shared.code === "string") {
      setCode(shared.code);
      setStdin(shared.stdin ?? "");
      setActiveExample(-1);
      setHydrated(true);
      return;
    }

    try {
      const saved = window.localStorage.getItem(`zb:compiler:${spec.slug}`);
      if (saved) {
        const parsed = JSON.parse(saved) as { code?: string; stdin?: string };
        if (typeof parsed.code === "string" && parsed.code.trim()) {
          setCode(parsed.code);
          setStdin(parsed.stdin ?? "");
          setActiveExample(-1);
          setHydrated(true);
          return;
        }
      }
    } catch {
      // ignore storage failures
    }

    setCode(spec.examples[0]?.code ?? "");
    setStdin(spec.examples[0]?.stdin ?? "");
    setActiveExample(0);
    setHydrated(true);
  }, [spec]);

  // Auto-save draft to localStorage
  useEffect(() => {
    if (!spec || !hydrated) return;
    const t = setTimeout(() => {
      try {
        window.localStorage.setItem(
          `zb:compiler:${spec.slug}`,
          JSON.stringify({ code, stdin }),
        );
      } catch {
        // ignore quota errors
      }
    }, 350);
    return () => clearTimeout(t);
  }, [spec, hydrated, code, stdin]);

  // Escape exits fullscreen
  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen]);

  const lineNumbers = useMemo(() => {
    const count = Math.max(1, code.split("\n").length);
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [code]);

  const pushHistory = useCallback((runCode: string, runStdin: string, runOut: RunOutput) => {
    const now = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    setHistory((prev) => [
      { id: Date.now(), at: now, code: runCode, stdin: runStdin, output: runOut },
      ...prev.slice(0, 7),
    ]);
  }, []);

  const handleRun = useCallback(async () => {
    if (!spec || running || visualizing) return;
    setRunning(true);
    setNetworkError(null);
    setTrace(null);

    if (needsStdin && !stdin.trim()) {
      stdinRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      stdinRef.current?.focus();
      toast("This program reads input — type your values in the STDIN box");
    }

    try {
      if (spec.supportsBrowserSandbox && jsRuntime === "browser") {
        const res = await runBrowserJs(code);
        setOutput(res);
        pushHistory(code, stdin, res);
        return;
      }

      const res = await fetch("/api/compile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: spec.slug, code, stdin }),
      });

      const data = (await res.json()) as RunOutput & { error?: string };
      if (!res.ok) {
        setNetworkError(data.error || `Execution error (HTTP ${res.status})`);
        return;
      }
      setOutput(data);
      pushHistory(code, stdin, data);
    } catch (err) {
      setNetworkError(err instanceof Error ? err.message : "Network error while executing code.");
    } finally {
      setRunning(false);
    }
  }, [spec, running, visualizing, jsRuntime, code, stdin, pushHistory, needsStdin, toast]);

  const handleVisualize = useCallback(async () => {
    if (!spec || !canVisualize || visualizing || running) return;
    setVisualizing(true);
    setNetworkError(null);

    try {
      if (spec.slug === "javascript-online-compiler") {
        const jsTrace = await visualizeJavaScript(code);
        setTrace(jsTrace);
        return;
      }

      const res = await fetch("/api/visualize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: spec.slug, code, stdin }),
      });

      const data = (await res.json()) as VisualizeResponse;
      if (!res.ok) {
        setNetworkError(data.error || `Visualizer error (HTTP ${res.status})`);
        return;
      }
      setTrace(data);
    } catch (err) {
      setNetworkError(
        err instanceof Error ? err.message : "Network error while building execution trace.",
      );
    } finally {
      setVisualizing(false);
    }
  }, [spec, canVisualize, visualizing, running, code, stdin]);

  const handleShare = async () => {
    const shareUrl = buildShareUrl({ code, stdin });
    if (!shareUrl) return;
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", shareUrl);
    }
    const ok = await copyText(shareUrl);
    toast(ok ? "Shareable code link copied!" : "Updated URL hash — copy from address bar");
  };

  const handleFileUpload = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 200_000) {
      toast("File is larger than 200 KB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCode(reader.result);
        setTrace(null);
        setActiveExample(-1);
        toast(`Loaded ${file.name}`);
      }
    };
    reader.readAsText(file);
  };

  if (!spec) {
    return (
      <div className="mt-6 rounded-2xl border border-line bg-panel p-6 text-sm text-muted">
        Compiler configuration not found for this route.
      </div>
    );
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      handleRun();
      return;
    }
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const indent = "    ";
      const next = code.slice(0, start) + indent + code.slice(end);
      setCode(next);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + indent.length;
      });
    }
  };

  const selectExample = (index: number) => {
    const ex = spec.examples[index];
    if (!ex) return;
    setActiveExample(index);
    setCode(ex.code);
    setStdin(ex.stdin ?? "");
    setOutput(null);
    setTrace(null);
    setNetworkError(null);
    try {
      window.localStorage.removeItem(`zb:compiler:${spec.slug}`);
    } catch {
      // ignore
    }
  };

  const combinedOutputText = output
    ? [output.compileOutput, output.stdout, output.stderr].filter(Boolean).join("\n")
    : "";

  const stdinPanel = (
    <div
      className={cn(
        "border-t border-line bg-panel-2/60 p-3.5 transition-colors",
        needsStdin && !stdin.trim() && "bg-amber-500/[0.06] dark:bg-amber-500/[0.08]",
      )}
    >
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={`stdin-${spec.slug}`}
          className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-muted"
        >
          Standard Input (stdin)
          <span className="rounded-full bg-panel px-1.5 py-0.5 font-mono text-[9.5px] font-semibold normal-case tracking-normal text-muted">
            type then run
          </span>
        </label>
        <span className="font-mono text-[10px] text-muted">
          Passed to cin / scanf / input() / Scanner
        </span>
      </div>
      {needsStdin && !stdin.trim() ? (
        <p className="mb-2 flex items-start gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium leading-relaxed text-amber-700 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          This code reads standard input. Type your values here (one per line), then press Run
          Code or Ctrl+Enter.
        </p>
      ) : null}
      <textarea
        ref={stdinRef}
        id={`stdin-${spec.slug}`}
        rows={3}
        value={stdin}
        onChange={(e) => setStdin(e.target.value)}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
            e.preventDefault();
            handleRun();
          }
        }}
        aria-label={`${spec.name} standard input`}
        placeholder="Optional input values (one per line)..."
        className={cn(
          "input min-h-[68px] resize-y py-2 font-mono text-[12px]",
          needsStdin && !stdin.trim() && "!border-amber-500/60",
        )}
      />
    </div>
  );

  return (
    <div className={cn("space-y-4", fullscreen && "fixed inset-0 z-50 flex flex-col bg-bg p-3 sm:p-4")}>
      {!fullscreen ? <CompilerSwitcherBar activeSlug={spec.slug} /> : null}

      <section
        className={cn(
          "overflow-hidden rounded-2xl border border-line bg-panel shadow-soft",
          fullscreen && "flex min-h-0 flex-1 flex-col",
        )}
      >
        {/* Studio Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-line bg-panel-2/70 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-lg border border-line bg-panel px-2.5 py-1 font-mono text-[12px] font-bold text-ink">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: spec.accent[0] }}
              />
              {spec.filename}
            </span>
            <span className="rounded-full border border-brand-500/30 bg-brand-500/10 px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-brand-700 dark:text-brand-300">
              {spec.version}
            </span>

            {spec.supportsBrowserSandbox ? (
              <Segmented
                value={jsRuntime}
                onChange={setJsRuntime}
                options={[
                  { value: "browser", label: "Browser (Instant)" },
                  { value: "node", label: "Node.js 22" },
                ]}
              />
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Example selector */}
            <div className="flex flex-wrap items-center gap-1">
              {spec.examples.map((ex, idx) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => selectExample(idx)}
                  className={cn(
                    "rounded-lg border px-2 py-1 text-[11px] font-semibold transition",
                    activeExample === idx
                      ? "border-brand-500 bg-brand-500/15 text-brand-700 dark:text-brand-200"
                      : "border-line bg-panel text-muted hover:text-ink",
                  )}
                >
                  {ex.label}
                </button>
              ))}
            </div>

            <div className="hidden h-5 w-px bg-line xl:block" />

            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setEditorDark((v) => !v)}
              title="Toggle editor surface"
            >
              {editorDark ? "Dark" : "Light"}
            </button>

            <select
              aria-label="Editor font size"
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              className="h-8 rounded-lg border border-line bg-panel px-2 font-mono text-[11px] font-semibold text-ink outline-none"
            >
              <option value={12}>12px</option>
              <option value={13}>13px</option>
              <option value={14}>14px</option>
              <option value={16}>16px</option>
            </select>

            <button
              type="button"
              className="icon-btn h-8 w-8"
              onClick={() => fileInputRef.current?.click()}
              title="Open local source file"
              aria-label="Open local source file"
            >
              <Upload className="h-3.5 w-3.5" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".py,.js,.ts,.c,.cpp,.h,.java,.cs,.php,.go,.rs,.swift,.kt,.rb,.r,.R,.scala,.dart,.txt"
              className="hidden"
              onChange={(e) => {
                handleFileUpload(e.target.files?.[0]);
                e.target.value = "";
              }}
            />

            <CopyButton text={code} label="Copy" />

            <button
              type="button"
              className="icon-btn h-8 w-8"
              onClick={() => {
                downloadText(code, spec.filename, "text/plain");
                toast(`Downloaded ${spec.filename}`);
              }}
              title={`Download ${spec.filename}`}
              aria-label={`Download ${spec.filename}`}
            >
              <Download className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              className="btn btn-sm"
              onClick={handleShare}
              title="Copy shareable link with code"
            >
              <Share2 className="h-3.5 w-3.5" /> Share
            </button>

            {history.length > 0 ? (
              <button
                type="button"
                className={cn(
                  "btn btn-sm",
                  showHistory && "!border-brand-500 !text-brand-600 dark:!text-brand-300",
                )}
                onClick={() => setShowHistory((v) => !v)}
                title="Recent runs"
              >
                <History className="h-3.5 w-3.5" /> {history.length}
              </button>
            ) : null}

            <button
              type="button"
              className="icon-btn h-8 w-8"
              onClick={() => selectExample(0)}
              title="Reset to starter code"
              aria-label="Reset to starter code"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              className="icon-btn h-8 w-8"
              onClick={() => setFullscreen((v) => !v)}
              title={fullscreen ? "Exit fullscreen (Esc)" : "Fullscreen IDE"}
              aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen IDE"}
            >
              {fullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>

            {canVisualize ? (
              <button
                type="button"
                onClick={handleVisualize}
                disabled={visualizing || running}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-xl border px-3.5 font-heading text-xs font-bold transition disabled:opacity-60",
                  trace
                    ? "border-brand-500 bg-brand-500/15 text-brand-700 dark:text-brand-200"
                    : "border-brand-500/50 bg-panel text-brand-700 hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-brand-500/15",
                )}
                title="Step through code line-by-line and inspect variables"
              >
                {visualizing ? (
                  <Spinner className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
                {visualizing ? "Tracing…" : "Visualize"}
              </button>
            ) : null}

            <button
              type="button"
              onClick={handleRun}
              disabled={running || visualizing}
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-brand-600 px-4 font-heading text-xs font-bold text-white shadow-sm shadow-brand-600/25 transition hover:bg-brand-700 disabled:opacity-60"
            >
              {running ? (
                <Spinner className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current" />
              )}
              {running ? "Running…" : "Run Code"}
            </button>
          </div>
        </div>

        {/* Collapsible Run History Bar */}
        {showHistory && history.length > 0 ? (
          <div className="border-b border-line bg-panel-2/60 px-4 py-2.5">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-muted">
                Recent runs (click to restore)
              </span>
              <button
                type="button"
                className="text-[11px] font-semibold text-muted hover:text-ink"
                onClick={() => setShowHistory(false)}
              >
                Close
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {history.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setCode(item.code);
                    setStdin(item.stdin);
                    setOutput(item.output);
                    setTrace(null);
                    setShowHistory(false);
                    toast(`Restored run from ${item.at}`);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg border border-line bg-panel px-2.5 py-1.5 text-left text-[11px] transition hover:border-brand-500/50"
                >
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      item.output.exitCode === 0 ? "bg-emerald-500" : "bg-red-500",
                    )}
                  />
                  <span className="font-mono font-bold text-ink">{item.at}</span>
                  <span className="text-muted">
                    {item.output.timeMs ? `${item.output.timeMs}ms` : item.output.status}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {/* Either Interactive Step-by-Step Visualizer OR Split IDE & Output Console */}
        {trace ? (
          <div className={cn(fullscreen && "min-h-0 flex-1 overflow-auto")}>
            <CodeVisualizerPanel
              code={code}
              filename={spec.filename}
              trace={trace}
              onClose={() => setTrace(null)}
            />
            {stdinPanel}
          </div>
        ) : (
          <div
            className={cn(
              "grid grid-cols-1 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.95fr)]",
              fullscreen && "min-h-0 flex-1",
            )}
          >
            {/* Code Editor */}
            <div
              className={cn(
                "relative flex min-h-[430px] min-w-0 border-b border-line lg:border-b-0 lg:border-r",
                editorDark ? "bg-[#0f1117] text-zinc-100" : "bg-white text-zinc-900",
                fullscreen && "min-h-0 overflow-auto",
              )}
            >
              {/* Line gutter */}
              <div
                aria-hidden="true"
                className={cn(
                  "select-none border-r px-3 py-4 text-right font-mono leading-[1.6]",
                  editorDark
                    ? "border-zinc-800 bg-[#0b0d12] text-zinc-500"
                    : "border-zinc-200 bg-zinc-50 text-zinc-400",
                )}
                style={{ fontSize }}
              >
                {lineNumbers.map((num) => (
                  <div key={num}>{num}</div>
                ))}
              </div>

              <textarea
                ref={textareaRef}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={handleKeyDown}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                rows={lineNumbers.length}
                wrap="off"
                aria-label={`${spec.name} source code editor`}
                className={cn(
                  "w-full flex-1 resize-none overflow-x-auto overflow-y-hidden border-0 bg-transparent p-4 font-mono leading-[1.6] !outline-none focus:!outline-none focus-visible:!outline-none focus:ring-0",
                  editorDark
                    ? "text-zinc-100 placeholder:text-zinc-600"
                    : "text-zinc-900 placeholder:text-zinc-400",
                )}
                style={{ fontSize, minHeight: fullscreen ? "100%" : 430 }}
                placeholder={`Write your ${spec.shortName} code here...`}
              />
            </div>

            {/* Right Panel: Output + Stdin */}
            <div className={cn("flex min-w-0 flex-col bg-panel", fullscreen && "min-h-0")}>
              {/* Console Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel-2/60 px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <Terminal className="h-4 w-4 text-brand-500" />
                  <span className="text-[12px] font-extrabold text-ink">Output Console</span>
                  {output ? (
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold",
                        output.exitCode === 0
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "bg-red-500/15 text-red-600 dark:text-red-300",
                      )}
                    >
                      {output.exitCode === 0 ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <XCircle className="h-3 w-3" />
                      )}
                      {output.status}
                    </span>
                  ) : null}
                </div>

                <div className="flex items-center gap-1.5">
                  {combinedOutputText ? (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={async () => {
                        await copyText(combinedOutputText);
                        toast("Copied output");
                      }}
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      setOutput(null);
                      setNetworkError(null);
                    }}
                  >
                    <Eraser className="h-3 w-3" /> Clear
                  </button>
                </div>
              </div>

              {/* Output Body */}
              <div className="min-h-[260px] flex-1 overflow-auto bg-[#111215] p-4 font-mono text-[13px] leading-relaxed text-zinc-100">
                {running || visualizing ? (
                  <div className="flex items-center gap-2.5 text-zinc-400">
                    <Spinner className="h-4 w-4 text-brand-400" />
                    <span>
                      {visualizing
                        ? `Building step-by-step trace for ${spec.filename}…`
                        : `Compiling and executing ${spec.filename}…`}
                    </span>
                  </div>
                ) : networkError ? (
                  <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
                    <p className="font-bold">Execution Error</p>
                    <p className="mt-1 whitespace-pre-wrap">{networkError}</p>
                  </div>
                ) : output ? (
                  <div className="space-y-3">
                    {output.compileOutput ? (
                      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                        <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-amber-400">
                          Compiler Output
                        </p>
                        <pre className="whitespace-pre-wrap break-words">
                          {output.compileOutput}
                        </pre>
                      </div>
                    ) : null}

                    {output.stdout ? (
                      <pre className="whitespace-pre-wrap break-words text-emerald-300">
                        {output.stdout}
                      </pre>
                    ) : null}

                    {output.stderr ? (
                      <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
                        <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-red-400">
                          Standard Error
                        </p>
                        <pre className="whitespace-pre-wrap break-words">{output.stderr}</pre>
                      </div>
                    ) : null}

                    {!output.stdout && !output.stderr && !output.compileOutput ? (
                      <p className="text-xs italic text-zinc-400">
                        Program exited cleanly with no stdout output.
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center py-10 text-center text-zinc-400">
                    <Play className="h-6 w-6 text-brand-400 opacity-80" />
                    <p className="mt-2 text-xs font-semibold text-zinc-200">
                      Click “Run Code”{canVisualize ? " or “Visualize”" : ""} (Ctrl + Enter)
                    </p>
                    <p className="mt-1 max-w-[36ch] text-[11px] text-zinc-400">
                      {canVisualize
                        ? "Run for instant console output, or click Visualize to step through execution line-by-line and watch variables update."
                        : "Output, diagnostics, and runtime metrics will appear here."}
                    </p>
                  </div>
                )}
              </div>

              {/* Metrics Bar */}
              {output ? (
                <div className="flex flex-wrap items-center gap-4 border-t border-zinc-800 bg-[#0c0d10] px-4 py-2 font-mono text-[10.5px] text-zinc-400">
                  {typeof output.timeMs === "number" ? (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3 text-brand-400" /> {output.timeMs} ms
                    </span>
                  ) : null}
                  {typeof output.memoryKb === "number" ? (
                    <span className="inline-flex items-center gap-1">
                      <Cpu className="h-3 w-3 text-brand-400" />{" "}
                      {(output.memoryKb / 1024).toFixed(1)} MB
                    </span>
                  ) : null}
                  <span className="ml-auto text-zinc-500">Engine: {output.engine}</span>
                </div>
              ) : null}

              {/* Stdin Input Box */}
              {stdinPanel}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-panel-2 px-4 py-2.5 text-[11px] text-muted">
          <span>
            Shortcut: Ctrl+Enter to Run · Auto-saved locally
            {canVisualize ? " · Step-by-step Visualizer ready" : ""}
          </span>
          <span>ZestBench {spec.shortName} Studio</span>
        </div>
      </section>
    </div>
  );
}
