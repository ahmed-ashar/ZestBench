"use client";

import {
  CheckCircle2,
  Clock,
  Copy,
  Cpu,
  Download,
  Eraser,
  Play,
  RotateCcw,
  Terminal,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CompilerSwitcherBar } from "@/components/tools/compiler-nav";
import { CopyButton, Segmented, Spinner, useToast } from "@/components/ui";
import { getCompilerBySlug } from "@/lib/compilers";
import { cn, copyText, downloadText } from "@/lib/utils";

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

function formatArg(arg: unknown): string {
  if (typeof arg === "string") return arg;
  if (arg instanceof Error) return arg.stack || arg.message;
  try {
    return JSON.stringify(arg, null, 2);
  } catch {
    return String(arg);
  }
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

  const [code, setCode] = useState(spec?.examples[0]?.code ?? "");
  const [stdin, setStdin] = useState(spec?.examples[0]?.stdin ?? "");
  const [activeExample, setActiveExample] = useState(0);
  const [fontSize, setFontSize] = useState<number>(13);
  const [editorDark, setEditorDark] = useState(true);
  const [jsRuntime, setJsRuntime] = useState<"browser" | "node">("browser");
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState<RunOutput | null>(null);
  const [networkError, setNetworkError] = useState<string | null>(null);

  useEffect(() => {
    if (!spec) return;
    setCode(spec.examples[0]?.code ?? "");
    setStdin(spec.examples[0]?.stdin ?? "");
    setActiveExample(0);
    setOutput(null);
    setNetworkError(null);
  }, [spec]);

  const lineNumbers = useMemo(() => {
    const count = Math.max(1, code.split("\n").length);
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [code]);

  const handleRun = useCallback(async () => {
    if (!spec || running) return;
    setRunning(true);
    setNetworkError(null);

    try {
      if (spec.supportsBrowserSandbox && jsRuntime === "browser") {
        const res = await runBrowserJs(code);
        setOutput(res);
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
    } catch (err) {
      setNetworkError(err instanceof Error ? err.message : "Network error while executing code.");
    } finally {
      setRunning(false);
    }
  }, [spec, running, jsRuntime, code, stdin]);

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
    setNetworkError(null);
  };

  const combinedOutputText = output
    ? [output.compileOutput, output.stdout, output.stderr].filter(Boolean).join("\n")
    : "";

  return (
    <div className="space-y-4">
      <CompilerSwitcherBar activeSlug={spec.slug} />

      <section className="overflow-hidden rounded-2xl border border-line bg-panel shadow-soft">
        {/* Studio Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-panel-2/70 px-4 py-3">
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

          <div className="flex flex-wrap items-center gap-2">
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

            <div className="hidden h-5 w-px bg-line sm:block" />

            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setEditorDark((v) => !v)}
              title="Toggle editor surface"
            >
              {editorDark ? "Dark IDE" : "Light IDE"}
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

            <CopyButton text={code} label="Copy" />

            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                downloadText(code, spec.filename, "text/plain");
                toast(`Downloaded ${spec.filename}`);
              }}
            >
              <Download className="h-3.5 w-3.5" /> Save
            </button>

            <button
              type="button"
              className="icon-btn h-8 w-8"
              onClick={() => selectExample(activeExample)}
              title="Reset example"
              aria-label="Reset example"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={handleRun}
              disabled={running}
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-brand-600 px-4 font-heading text-xs font-bold text-white shadow-sm shadow-brand-600/25 transition hover:bg-brand-700 disabled:opacity-60"
            >
              {running ? <Spinner className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
              {running ? "Running…" : "Run Code"}
            </button>
          </div>
        </div>

        {/* Split IDE & Output Console */}
        <div className="grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.95fr)]">
          {/* Code Editor */}
          <div
            className={cn(
              "relative flex min-h-[430px] border-b border-line lg:border-b-0 lg:border-r",
              editorDark ? "bg-[#0f1117] text-zinc-100" : "bg-white text-zinc-900",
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
              aria-label={`${spec.name} source code editor`}
              className={cn(
                "w-full flex-1 resize-none bg-transparent p-4 font-mono leading-[1.6] outline-none",
                editorDark
                  ? "text-zinc-100 placeholder:text-zinc-600"
                  : "text-zinc-900 placeholder:text-zinc-400",
              )}
              style={{ fontSize, minHeight: 430 }}
              placeholder={`Write your ${spec.shortName} code here...`}
            />
          </div>

          {/* Right Panel: Output + Stdin */}
          <div className="flex flex-col bg-panel">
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
            <div className="flex-1 overflow-auto bg-[#111215] p-4 font-mono text-[13px] leading-relaxed text-zinc-100 min-h-[260px]">
              {running ? (
                <div className="flex items-center gap-2.5 text-zinc-400">
                  <Spinner className="h-4 w-4 text-brand-400" />
                  <span>Compiling and executing {spec.filename}…</span>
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
                      <pre className="whitespace-pre-wrap break-words">{output.compileOutput}</pre>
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
                    Click “Run Code” or press Ctrl + Enter
                  </p>
                  <p className="mt-1 text-[11px] text-zinc-400">
                    Output, diagnostics, and runtime metrics will appear here.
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
                    <Cpu className="h-3 w-3 text-brand-400" /> {(output.memoryKb / 1024).toFixed(1)} MB
                  </span>
                ) : null}
                <span className="ml-auto text-zinc-500">Engine: {output.engine}</span>
              </div>
            ) : null}

            {/* Stdin Input Box */}
            <div className="border-t border-line bg-panel-2/60 p-3.5">
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor={`stdin-${spec.slug}`}
                  className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-muted"
                >
                  Standard Input (stdin)
                </label>
                <span className="font-mono text-[10px] text-muted">
                  Passed to input() / scanf() / Scanner
                </span>
              </div>
              <textarea
                id={`stdin-${spec.slug}`}
                rows={3}
                value={stdin}
                onChange={(e) => setStdin(e.target.value)}
                placeholder="Optional input values (one per line)..."
                className="input min-h-[68px] resize-y py-2 font-mono text-[12px]"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-panel-2 px-4 py-2.5 text-[11px] text-muted">
          <span>Shortcut: Ctrl+Enter / ⌘+Enter to Run · Tab inserts 4 spaces</span>
          <span>ZestBench {spec.shortName} Studio</span>
        </div>
      </section>
    </div>
  );
}
