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
  PanelBottom,
  Play,
  RotateCcw,
  Share2,
  Terminal,
  Upload,
  Wand2,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CodeVisualizerPanel } from "@/components/tools/code-visualizer-panel";
import { CompilerSwitcherBar } from "@/components/tools/compiler-nav";
import {
  CompilerTerminal,
  type TerminalEntry,
  type TerminalEntryInput,
  type TerminalInputSession,
} from "@/components/tools/compiler-terminal";
import { CopyButton, Segmented, Spinner, useToast } from "@/components/ui";
import { formatCompilerCode } from "@/lib/code-formatter";
import { buildShareUrl, readShareFromHash } from "@/lib/code-share";
import { getCompilerBySlug } from "@/lib/compilers";
import { visualizeJavaScript } from "@/lib/js-visualizer";
import {
  analyzeStdinNeeds,
  getShellCommand,
  interleaveStdoutWithStdin,
  stripShownPromptsFromStdout,
} from "@/lib/terminal-stdin";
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

async function runBrowserJs(code: string): Promise<RunOutput> {
  const logs: string[] = [];
  const errs: string[] = [];
  const started = performance.now();

  const MAX_BROWSER_LOGS = 400;
  let logsTruncated = false;
  const pushLog = (line: string) => {
    if (logs.length >= MAX_BROWSER_LOGS) {
      if (!logsTruncated) {
        logsTruncated = true;
        logs.push("… [Console output truncated at 400 lines]");
      }
      return;
    }
    logs.push(line);
  };

  const mockConsole = {
    log: (...args: unknown[]) => pushLog(args.map(formatArg).join(" ")),
    info: (...args: unknown[]) => pushLog(args.map(formatArg).join(" ")),
    warn: (...args: unknown[]) => errs.push("[warn] " + args.map(formatArg).join(" ")),
    error: (...args: unknown[]) => errs.push(args.map(formatArg).join(" ")),
    table: (data: unknown) => pushLog(formatArg(data)),
    clear: () => {
      logs.length = 0;
      logsTruncated = false;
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
  const nextEntryIdRef = useRef(1);

  const [code, setCode] = useState(spec?.examples[0]?.code ?? "");
  // presetStdin is populated from examples / shared links / classic stdin box; cleared when user chooses interactive prompting
  const [presetStdin, setPresetStdin] = useState(spec?.examples[0]?.stdin ?? "");
  // lastStdin remembers the most recent stdin used (for Share links and Visualize)
  const [lastStdin, setLastStdin] = useState(spec?.examples[0]?.stdin ?? "");
  const [consoleMode, setConsoleMode] = useState<"terminal" | "classic">("terminal");
  const [activeExample, setActiveExample] = useState(0);
  const [fontSize, setFontSize] = useState<number>(13);
  const [editorDark, setEditorDark] = useState(true);
  const [jsRuntime, setJsRuntime] = useState<"browser" | "node">("browser");
  const [running, setRunning] = useState(false);
  const [visualizing, setVisualizing] = useState(false);
  const [output, setOutput] = useState<RunOutput | null>(null);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [trace, setTrace] = useState<VisualizeResponse | null>(null);
  const [entries, setEntries] = useState<TerminalEntry[]>([]);
  const [inputSession, setInputSession] = useState<TerminalInputSession | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const canVisualize = spec ? VISUALIZABLE_SLUGS.has(spec.slug) : false;
  const stdinAnalysis = useMemo(() => analyzeStdinNeeds(code), [code]);

  // Restore saved panel preference (Terminal vs Classic Output + Stdin) after mount
  useEffect(() => {
    try {
      const savedMode = window.localStorage.getItem("zb:compiler:consoleMode");
      if (savedMode === "classic" || savedMode === "terminal") {
        setConsoleMode(savedMode);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleChangeConsoleMode = useCallback((mode: "terminal" | "classic") => {
    setConsoleMode(mode);
    setInputSession(null);
    try {
      window.localStorage.setItem("zb:compiler:consoleMode", mode);
    } catch {
      // ignore storage errors
    }
  }, []);

  const appendEntries = useCallback((items: TerminalEntryInput[]) => {
    setEntries((prev) => {
      const stamped: TerminalEntry[] = items.map((item) => ({
        ...item,
        id: nextEntryIdRef.current++,
      }));
      const combined = [...prev, ...stamped];
      return combined.length > 160 ? combined.slice(-160) : combined;
    });
  }, []);

  // Load shared link OR localStorage draft on mount / slug change
  useEffect(() => {
    if (!spec) return;
    setOutput(null);
    setTrace(null);
    setEntries([]);
    setInputSession(null);
    setHistory([]);
    setShowHistory(false);

    const shared = readShareFromHash();
    if (shared && typeof shared.code === "string") {
      setCode(shared.code);
      setPresetStdin(shared.stdin ?? "");
      setLastStdin(shared.stdin ?? "");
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
          setPresetStdin(parsed.stdin ?? "");
          setLastStdin(parsed.stdin ?? "");
          setActiveExample(-1);
          setHydrated(true);
          return;
        }
      }
    } catch {
      // ignore storage failures
    }

    const starterStdin = spec.examples[0]?.stdin ?? "";
    setCode(spec.examples[0]?.code ?? "");
    setPresetStdin(starterStdin);
    setLastStdin(starterStdin);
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
          JSON.stringify({ code, stdin: presetStdin }),
        );
      } catch {
        // ignore quota errors
      }
    }, 350);
    return () => clearTimeout(t);
  }, [spec, hydrated, code, presetStdin]);

  // Escape exits fullscreen (unless an inline terminal input session is handling Esc)
  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !inputSession) setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen, inputSession]);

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

  const executeRun = useCallback(
    async (
      effectiveStdin: string,
      opts?: {
        skipCommandHeader?: boolean;
        echoStdin?: boolean;
        commandLabel?: string;
        shownPrompts?: string[];
      },
    ) => {
      if (!spec || running || visualizing) return;
      setRunning(true);
      setNetworkError(null);
      setTrace(null);
      setInputSession(null);
      setLastStdin(effectiveStdin);

      const promptTag = `zestbench@${spec.id}`;
      const cmdText = opts?.commandLabel || getShellCommand(spec, jsRuntime);

      const preItems: TerminalEntryInput[] = [];
      if (!opts?.skipCommandHeader) {
        preItems.push({ kind: "command", promptTag, text: cmdText });
      }
      // Only echo raw stdin lines upfront if stdout won't interleave with named prompts
      const hasNamedPrompts = stdinAnalysis.prompts.some(
        (p) => p.replace(/:\s*$/, "").trim().length >= 2,
      );
      if (opts?.echoStdin && effectiveStdin.trim() && !hasNamedPrompts) {
        for (const ln of effectiveStdin.replace(/\r\n/g, "\n").replace(/\n$/, "").split("\n")) {
          preItems.push({ kind: "stdin", label: "stdin › ", text: ln });
        }
      }
      if (preItems.length > 0) appendEntries(preItems);

      try {
        let result: RunOutput;
        if (spec.supportsBrowserSandbox && jsRuntime === "browser") {
          result = await runBrowserJs(code);
        } else {
          const res = await fetch("/api/compile", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ slug: spec.slug, code, stdin: effectiveStdin }),
          });
          const data = (await res.json()) as RunOutput & { error?: string };
          if (!res.ok) {
            const errMsg = data.error || `Execution error (HTTP ${res.status})`;
            setNetworkError(errMsg);
            appendEntries([
              {
                kind: "error",
                title: "Execution Error",
                text: errMsg,
              },
            ]);
            return;
          }
          result = data;
        }

        setOutput(result);
        pushHistory(code, effectiveStdin, result);

        const postItems: TerminalEntryInput[] = [];
        if (result.compileOutput) {
          postItems.push({ kind: "compile", text: result.compileOutput });
        }

        if (result.stdout) {
          if (opts?.shownPrompts && opts.shownPrompts.length > 0) {
            const remaining = stripShownPromptsFromStdout(result.stdout, opts.shownPrompts);
            if (remaining.trim()) {
              postItems.push({ kind: "stdout", text: remaining });
            }
          } else {
            const interleaved = effectiveStdin.trim()
              ? interleaveStdoutWithStdin(
                  result.stdout,
                  effectiveStdin,
                  stdinAnalysis.prompts,
                  stdinAnalysis.tokenReads,
                )
              : null;
            if (interleaved) {
              postItems.push({ kind: "stdout", text: result.stdout, interleaved });
            } else {
              if (opts?.echoStdin && effectiveStdin.trim() && hasNamedPrompts) {
                for (const ln of effectiveStdin.replace(/\r\n/g, "\n").replace(/\n$/, "").split("\n")) {
                  postItems.push({ kind: "stdin", label: "stdin › ", text: ln });
                }
              }
              postItems.push({ kind: "stdout", text: result.stdout });
            }
          }
        }
        if (result.stderr) {
          postItems.push({ kind: "stderr", text: result.stderr });
        }
        if (!result.stdout && !result.stderr && !result.compileOutput) {
          postItems.push({
            kind: "system",
            text: "(program exited cleanly with no stdout output)",
          });
        }
        const isTimeout =
          result.exitCode === 143 ||
          result.exitCode === 137 ||
          result.exitCode === 124 ||
          /time limit/i.test(result.status);
        if (isTimeout && stdinAnalysis.readsStdin && stdinAnalysis.insideLoop) {
          const stopTip =
            stdinAnalysis.loopStopValue !== undefined
              ? `End your input with ${stdinAnalysis.loopStopValue} so the loop terminates (e.g. type values one per line, ending with ${stdinAnalysis.loopStopValue}).`
              : "Include the value that ends your loop as the final input line, or check for EOF in your loop condition (e.g. while (cin >> a && a != 0)).";
          postItems.push({
            kind: "hint",
            title: "Loop timed out after input ended (EOF)",
            text: `Your program reads input inside a loop, so once stdin ran out, the loop kept repeating until it timed out. ${stopTip}`,
            actionLabel: "Enter loop inputs interactively",
          });
        }
        const timePart = typeof result.timeMs === "number" ? ` · ${result.timeMs} ms` : "";
        postItems.push({
          kind: "meta",
          ok: result.exitCode === 0,
          text: `[${result.status}${timePart} · ${result.engine}]`,
        });
        appendEntries(postItems);
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : "Network error while executing code.";
        setNetworkError(errMsg);
        appendEntries([
          {
            kind: "error",
            title: "Execution Error",
            text: errMsg,
          },
        ]);
      } finally {
        setRunning(false);
      }
    },
    [spec, running, visualizing, jsRuntime, code, stdinAnalysis, pushHistory, appendEntries],
  );

  const startInteractiveInput = useCallback(
    (forceMultiLine = false) => {
      if (!spec || running || visualizing) return;
      const cmdText = getShellCommand(spec, jsRuntime);
      setTrace(null);
      const headerPrompt = forceMultiLine ? undefined : stdinAnalysis.headerPrompt;
      const initialEntries: TerminalEntryInput[] = [
        { kind: "command", promptTag: `zestbench@${spec.id}`, text: cmdText },
      ];
      if (headerPrompt) {
        initialEntries.push({ kind: "stdout", text: headerPrompt });
      }
      appendEntries(initialEntries);
      setInputSession({
        command: cmdText,
        collectedLines: [],
        shownPrompts: headerPrompt ? [headerPrompt] : [],
        expectedLines: forceMultiLine ? 1 : Math.max(1, stdinAnalysis.expectedLines),
        insideLoop: forceMultiLine ? true : stdinAnalysis.insideLoop,
        prompts: forceMultiLine ? [] : stdinAnalysis.prompts,
        headerPrompt,
        tokenReads: forceMultiLine ? false : stdinAnalysis.tokenReads,
        loopStopValue: forceMultiLine ? undefined : stdinAnalysis.loopStopValue,
        dynamicLoop: forceMultiLine ? undefined : stdinAnalysis.dynamicLoop,
      });
    },
    [spec, running, visualizing, jsRuntime, stdinAnalysis, appendEntries],
  );

  const handleRun = useCallback(async () => {
    if (!spec || running || visualizing) return;
    if (consoleMode === "terminal" && stdinAnalysis.readsStdin && !presetStdin.trim()) {
      startInteractiveInput(false);
      return;
    }
    await executeRun(presetStdin, { echoStdin: Boolean(presetStdin.trim()) });
  }, [
    spec,
    running,
    visualizing,
    consoleMode,
    stdinAnalysis.readsStdin,
    presetStdin,
    startInteractiveInput,
    executeRun,
  ]);

  const handleSubmitInputLine = useCallback(
    (line: string) => {
      if (!inputSession) return;
      const tokenIdx = inputSession.tokenReads
        ? inputSession.collectedLines.reduce(
            (acc, ln) => acc + Math.max(1, ln.trim().split(/\s+/).filter(Boolean).length),
            0,
          )
        : inputSession.collectedLines.length;
      const idx = tokenIdx;
      const detected =
        inputSession.insideLoop && inputSession.prompts.length > 0
          ? inputSession.prompts[idx % inputSession.prompts.length]
          : inputSession.prompts[idx];
      const clean = detected ? detected.replace(/:\s*$/, "") : "";
      const isRepeatedPrompt =
        Boolean(clean) &&
        !inputSession.insideLoop &&
        inputSession.expectedLines > 1 &&
        inputSession.prompts.filter((p) => p.replace(/:\s*$/, "") === clean).length > 1;
      const label = clean
        ? isRepeatedPrompt
          ? `${clean} (${idx + 1}/${inputSession.expectedLines}): `
          : `${clean}: `
        : inputSession.headerPrompt
          ? !inputSession.insideLoop && inputSession.expectedLines > 1
            ? `[${idx + 1}/${inputSession.expectedLines}] › `
            : "› "
          : !inputSession.insideLoop && inputSession.expectedLines > 1
            ? `input (${idx + 1}/${inputSession.expectedLines}) › `
            : `stdin[${idx + 1}] › `;
      appendEntries([{ kind: "stdin", label, text: line }]);

      const nextLines = [...inputSession.collectedLines, line];
      const nextShownPrompts = detected
        ? [...inputSession.shownPrompts, detected]
        : inputSession.shownPrompts;

      // If this line supplies the count variable for a dynamic loop (e.g. `cin >> n; for (i=0; i<n; i++)`), lock in exact expectedLines
      if (inputSession.dynamicLoop && inputSession.collectedLines.length === inputSession.dynamicLoop.countLineIndex) {
        const parsedCount = Number(line.trim());
        if (Number.isInteger(parsedCount) && parsedCount >= 0 && parsedCount <= 30) {
          const totalExpected =
            inputSession.dynamicLoop.baseLinesBefore +
            parsedCount * inputSession.dynamicLoop.readsPerIteration +
            inputSession.dynamicLoop.baseLinesAfter;

          if (totalExpected <= nextLines.length) {
            setInputSession(null);
            void executeRun(nextLines.join("\n") + "\n", {
              skipCommandHeader: true,
              shownPrompts: nextShownPrompts,
            });
            return;
          }

          if (totalExpected <= 30) {
            const expandedPrompts: string[] = inputSession.prompts.slice(
              0,
              inputSession.dynamicLoop.baseLinesBefore,
            );
            for (let r = 0; r < parsedCount; r++) {
              expandedPrompts.push(...inputSession.dynamicLoop.loopPrompts);
            }
            setInputSession({
              ...inputSession,
              collectedLines: nextLines,
              shownPrompts: nextShownPrompts,
              expectedLines: totalExpected,
              insideLoop: false,
              prompts: expandedPrompts,
              dynamicLoop: undefined,
            });
            return;
          }
        }
      }

      setInputSession({
        ...inputSession,
        collectedLines: nextLines,
        shownPrompts: nextShownPrompts,
      });
    },
    [inputSession, appendEntries, executeRun],
  );

  const handleFinishInputSession = useCallback(
    (currentDraft: string) => {
      if (!inputSession) return;
      const includeDraft = currentDraft.length > 0 || inputSession.collectedLines.length === 0;
      const allLines = includeDraft
        ? [...inputSession.collectedLines, currentDraft]
        : [...inputSession.collectedLines];

      let finalShownPrompts = [...inputSession.shownPrompts];

      if (includeDraft) {
        const idx = inputSession.tokenReads
          ? inputSession.collectedLines.reduce(
              (acc, ln) => acc + Math.max(1, ln.trim().split(/\s+/).filter(Boolean).length),
              0,
            )
          : inputSession.collectedLines.length;
        const detected =
          inputSession.insideLoop && inputSession.prompts.length > 0
            ? inputSession.prompts[idx % inputSession.prompts.length]
            : inputSession.prompts[idx];
        const clean = detected ? detected.replace(/:\s*$/, "") : "";
        const isRepeatedPrompt =
          Boolean(clean) &&
          !inputSession.insideLoop &&
          inputSession.expectedLines > 1 &&
          inputSession.prompts.filter((p) => p.replace(/:\s*$/, "") === clean).length > 1;
        const label = clean
          ? isRepeatedPrompt
            ? `${clean} (${idx + 1}/${inputSession.expectedLines}): `
            : `${clean}: `
          : inputSession.headerPrompt
            ? !inputSession.insideLoop && inputSession.expectedLines > 1
              ? `[${idx + 1}/${inputSession.expectedLines}] › `
              : "› "
            : !inputSession.insideLoop && inputSession.expectedLines > 1
              ? `input (${idx + 1}/${inputSession.expectedLines}) › `
              : "stdin › ";
        appendEntries([{ kind: "stdin", label, text: currentDraft || "(empty)" }]);
        if (detected) {
          finalShownPrompts = [...finalShownPrompts, detected];
        }
      }

      const finalStdin = allLines.join("\n") + (allLines.length > 0 ? "\n" : "");
      setInputSession(null);
      void executeRun(finalStdin, { skipCommandHeader: true, shownPrompts: finalShownPrompts });
    },
    [inputSession, appendEntries, executeRun],
  );

  const handleCancelInputSession = useCallback(() => {
    setInputSession(null);
    appendEntries([{ kind: "meta", ok: false, text: "^C (input cancelled)" }]);
  }, [appendEntries]);

  const handleVisualize = useCallback(
    async (overrideStdin?: string) => {
      if (!spec || !canVisualize || visualizing || running) return;
      setVisualizing(true);
      setInputSession(null);
      const effectiveStdin = overrideStdin ?? (presetStdin || lastStdin);

      try {
        if (spec.slug === "javascript-online-compiler") {
          const jsTrace = await visualizeJavaScript(code);
          setTrace(jsTrace);
          return;
        }

        const res = await fetch("/api/visualize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug: spec.slug, code, stdin: effectiveStdin }),
        });

        const data = (await res.json()) as VisualizeResponse;
        if (!res.ok) {
          appendEntries([
            {
              kind: "error",
              title: "Visualizer Error",
              text: data.error || `Visualizer error (HTTP ${res.status})`,
            },
          ]);
          return;
        }
        setTrace(data);
      } catch (err) {
        appendEntries([
          {
            kind: "error",
            title: "Visualizer Error",
            text:
              err instanceof Error ? err.message : "Network error while building execution trace.",
          },
        ]);
      } finally {
        setVisualizing(false);
      }
    },
    [spec, canVisualize, visualizing, running, code, presetStdin, lastStdin, appendEntries],
  );

  const selectExample = useCallback(
    (index: number) => {
      if (!spec) return;
      const ex = spec.examples[index];
      if (!ex) return;
      setActiveExample(index);
      setCode(ex.code);
      setPresetStdin(ex.stdin ?? "");
      setLastStdin(ex.stdin ?? "");
      setOutput(null);
      setTrace(null);
      setInputSession(null);
      try {
        window.localStorage.removeItem(`zb:compiler:${spec.slug}`);
      } catch {
        // ignore
      }
    },
    [spec],
  );

  const handleShellCommand = useCallback(
    (rawCmd: string) => {
      if (!spec) return;
      const cmd = rawCmd.trim();
      if (!cmd) return;
      const promptTag = `zestbench@${spec.id}`;
      const lower = cmd.toLowerCase();

      if (lower === "clear" || lower === "cls") {
        setEntries([]);
        setOutput(null);
        return;
      }

      // Support piped echo input: echo "Ayesha\n2026" | ./main  OR  echo 12 30 | run
      const pipeMatch = cmd.match(/^echo\s+(.+?)\s*\|\s*(.+)$/);
      if (pipeMatch) {
        let piped = pipeMatch[1].trim();
        if (
          (piped.startsWith('"') && piped.endsWith('"')) ||
          (piped.startsWith("'") && piped.endsWith("'"))
        ) {
          piped = piped.slice(1, -1);
        }
        piped = piped.replace(/\\n/g, "\n").replace(/\\t/g, "\t");
        void executeRun(`${piped}\n`, { commandLabel: cmd, echoStdin: true });
        return;
      }

      // `run <inline input>` runs immediately with that input
      const runWithArg = cmd.match(/^run\s+(.+)$/i);
      if (runWithArg) {
        const inlineIn = runWithArg[1].replace(/\\n/g, "\n") + "\n";
        void executeRun(inlineIn, { commandLabel: cmd, echoStdin: true });
        return;
      }

      if (
        lower === "run" ||
        lower === "./main" ||
        lower === "./a.out" ||
        /^(g\+\+|gcc|python3?|node|tsx|javac|java|go\s+run|rustc|php|ruby|swift|kotlinc|scala|dart|dotnet|rscript)\b/i.test(
          cmd,
        )
      ) {
        if (lower.includes("--version") || lower === "version") {
          appendEntries([
            { kind: "command", promptTag, text: cmd },
            { kind: "system", text: `${spec.name} · ${spec.version} (${spec.filename})` },
          ]);
          return;
        }
        void handleRun();
        return;
      }

      if (lower === "input" || lower === "stdin") {
        startInteractiveInput(true);
        return;
      }

      if (lower === "visualize" || lower === "trace" || lower === "debug") {
        appendEntries([{ kind: "command", promptTag, text: cmd }]);
        if (!canVisualize) {
          appendEntries([
            {
              kind: "system",
              text: "Step-by-step visualizer is available for Python, JavaScript, C, C++, Java, and Ruby.",
            },
          ]);
          return;
        }
        void handleVisualize();
        return;
      }

      if (lower === "help" || lower === "?") {
        appendEntries([
          { kind: "command", promptTag, text: cmd },
          {
            kind: "system",
            text: [
              "Available terminal commands:",
              `  run                      Compile & run ${spec.filename}`,
              '  run <values>             Run with inline stdin (e.g. run 12 30)',
              '  echo "a\\nb" | ./main     Pipe multi-line stdin directly into program',
              "  input                    Type multi-line stdin interactively, then run",
              ...(canVisualize ? ["  visualize                Launch step-by-step execution tracer"] : []),
              `  cat                      Print ${spec.filename} with line numbers`,
              "  ls / wc / version        Inspect workspace file & runtime info",
              "  reset                    Restore starter code",
              "  clear                    Clear terminal screen (or Ctrl+L)",
            ].join("\n"),
          },
        ]);
        return;
      }

      if (lower === "ls" || lower === "dir") {
        const bytes = new Blob([code]).size;
        const lineCount = code.split("\n").length;
        appendEntries([
          { kind: "command", promptTag, text: cmd },
          {
            kind: "system",
            text: `${spec.filename}    (${lineCount} lines, ${bytes} bytes)`,
          },
        ]);
        return;
      }

      if (lower === "cat" || lower.startsWith("cat ")) {
        const numbered = code
          .split("\n")
          .map((l, idx) => `${String(idx + 1).padStart(3, " ")} | ${l}`)
          .join("\n");
        appendEntries([
          { kind: "command", promptTag, text: cmd },
          { kind: "system", text: numbered },
        ]);
        return;
      }

      if (lower === "wc" || lower.startsWith("wc ")) {
        const lineCount = code.split("\n").length;
        const wordCount = code.trim() ? code.trim().split(/\s+/).length : 0;
        const byteCount = new Blob([code]).size;
        appendEntries([
          { kind: "command", promptTag, text: cmd },
          {
            kind: "system",
            text: `  ${lineCount} lines   ${wordCount} words   ${byteCount} bytes   ${spec.filename}`,
          },
        ]);
        return;
      }

      if (lower === "version") {
        appendEntries([
          { kind: "command", promptTag, text: cmd },
          { kind: "system", text: `${spec.name} · ${spec.version}` },
        ]);
        return;
      }

      if (lower === "reset") {
        selectExample(0);
        appendEntries([
          { kind: "command", promptTag, text: cmd },
          { kind: "system", text: `Restored starter template for ${spec.filename}.` },
        ]);
        return;
      }

      appendEntries([
        { kind: "command", promptTag, text: cmd },
        {
          kind: "system",
          text: `zestbench: command not found: ${cmd.split(/\s+/)[0]} — type "help" to see commands.`,
        },
      ]);
    },
    [
      spec,
      code,
      canVisualize,
      appendEntries,
      executeRun,
      handleRun,
      startInteractiveInput,
      handleVisualize,
      selectExample,
    ],
  );

  const handleShare = async () => {
    const shareUrl = buildShareUrl({ code, stdin: presetStdin || lastStdin });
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
        setPresetStdin("");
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

  const handleFormat = () => {
    const formatted = formatCompilerCode(code, spec.id);
    if (formatted === code) {
      toast("Code is already cleanly formatted");
      return;
    }
    setCode(formatted);
    toast(`Formatted ${spec.filename}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      void handleRun();
      return;
    }
    if (e.shiftKey && e.altKey && e.key.toLowerCase() === "f") {
      e.preventDefault();
      handleFormat();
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

  const combinedOutputText = output
    ? [output.compileOutput, output.stdout, output.stderr].filter(Boolean).join("\n")
    : "";

  const consoleModeSwitch = (
    <div
      role="tablist"
      aria-label="Output panel mode"
      className="inline-flex items-center rounded-lg border border-line bg-panel p-0.5"
    >
      <button
        type="button"
        role="tab"
        aria-selected={consoleMode === "terminal"}
        onClick={() => handleChangeConsoleMode("terminal")}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-bold transition",
          consoleMode === "terminal"
            ? "bg-brand-500/15 text-brand-700 dark:text-brand-300"
            : "text-muted hover:text-ink",
        )}
        title="Interactive Terminal with inline input prompts & shell commands"
      >
        <Terminal className="h-3.5 w-3.5" />
        Terminal
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={consoleMode === "classic"}
        onClick={() => handleChangeConsoleMode("classic")}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-bold transition",
          consoleMode === "classic"
            ? "bg-brand-500/15 text-brand-700 dark:text-brand-300"
            : "text-muted hover:text-ink",
        )}
        title="Classic Output Console with Standard Input (stdin) box"
      >
        <PanelBottom className="h-3.5 w-3.5" />
        Output + Stdin
      </button>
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

            <button
              type="button"
              className="btn btn-sm"
              onClick={handleFormat}
              title="Format & auto-indent code (Shift+Alt+F)"
            >
              <Wand2 className="h-3.5 w-3.5 text-brand-500" /> Format
            </button>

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
                onClick={() => void handleVisualize()}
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
              onClick={() => void handleRun()}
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
                    setPresetStdin(item.stdin);
                    setLastStdin(item.stdin);
                    setOutput(item.output);
                    setTrace(null);
                    setShowHistory(false);
                    const restored: TerminalEntryInput[] = [
                      {
                        kind: "system",
                        text: `— Restored run from ${item.at} (${item.output.engine}) —`,
                      },
                    ];
                    if (item.output.stdout) restored.push({ kind: "stdout", text: item.output.stdout });
                    if (item.output.stderr) restored.push({ kind: "stderr", text: item.output.stderr });
                    appendEntries(restored);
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

        {/* Either Interactive Step-by-Step Visualizer OR Split IDE & Interactive Terminal */}
        {trace ? (
          <div className={cn(fullscreen && "min-h-0 flex-1 overflow-auto")}>
            <CodeVisualizerPanel
              code={code}
              filename={spec.filename}
              trace={trace}
              onClose={() => setTrace(null)}
            />
            {stdinAnalysis.readsStdin || presetStdin.trim() || lastStdin.trim() ? (
              <div className="flex flex-wrap items-center gap-2 border-t border-line bg-panel-2/70 px-4 py-2.5">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted">
                  Trace stdin:
                </span>
                <input
                  type="text"
                  value={(presetStdin || lastStdin).replace(/\n/g, "\\n")}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\\n/g, "\n");
                    setPresetStdin(val);
                    setLastStdin(val);
                  }}
                  placeholder="Optional stdin (use \\n for new lines)…"
                  className="input h-8 min-w-[200px] flex-1 py-1 font-mono text-[12px]"
                />
                <button
                  type="button"
                  disabled={visualizing}
                  onClick={() => void handleVisualize(presetStdin || lastStdin)}
                  className="btn btn-sm"
                >
                  Re-trace
                </button>
              </div>
            ) : null}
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
                onChange={(e) => {
                  const next = e.target.value;
                  setCode(next);
                  if (activeExample >= 0 && presetStdin) {
                    const ex = spec.examples[activeExample];
                    if (ex?.stdin && presetStdin === ex.stdin && analyzeStdinNeeds(next).insideLoop) {
                      setPresetStdin("");
                    }
                  }
                }}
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

            {/* Right Panel: Interactive Terminal OR Classic Output + Stdin */}
            {consoleMode === "terminal" ? (
              <CompilerTerminal
                spec={spec}
                entries={entries}
                running={running}
                visualizing={visualizing}
                canVisualize={canVisualize}
                lastMetrics={
                  output
                    ? {
                        status: output.status,
                        exitCode: output.exitCode,
                        timeMs: output.timeMs,
                        memoryKb: output.memoryKb,
                        engine: output.engine,
                      }
                    : null
                }
                queuedStdin={presetStdin}
                stdinAnalysis={stdinAnalysis}
                inputSession={inputSession}
                onClearQueuedStdin={() => {
                  setPresetStdin("");
                  toast("Cleared preset input — Run will prompt you interactively");
                }}
                onRetryInteractiveInput={() => {
                  setPresetStdin("");
                  startInteractiveInput(false);
                }}
                onSubmitInputLine={handleSubmitInputLine}
                onFinishInputSession={handleFinishInputSession}
                onCancelInputSession={handleCancelInputSession}
                onShellCommand={handleShellCommand}
                onClearTerminal={() => {
                  setEntries([]);
                  setOutput(null);
                  setNetworkError(null);
                  setInputSession(null);
                }}
                onCopyOutput={async () => {
                  if (!combinedOutputText) return;
                  await copyText(combinedOutputText);
                  toast("Copied output");
                }}
                hasCopyableOutput={Boolean(combinedOutputText)}
                fullscreen={fullscreen}
                modeSwitch={consoleModeSwitch}
              />
            ) : (
              <div className={cn("flex min-w-0 flex-col bg-panel", fullscreen && "min-h-0")}>
                {/* Classic Console Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel-2/60 px-4 py-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {consoleModeSwitch}
                    {running || visualizing ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-brand-700 dark:text-brand-300">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-500" />
                        {visualizing ? "Tracing" : "Running"}
                      </span>
                    ) : output ? (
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

                {/* Classic Output Body */}
                <div
                  className={cn(
                    "min-h-[260px] flex-1 overflow-auto bg-[#111215] p-4 font-mono text-[13px] leading-relaxed text-zinc-100",
                    !fullscreen && "max-h-[360px] lg:max-h-[420px]",
                  )}
                >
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

                      {output.stdout ? (() => {
                        const interleaved = lastStdin.trim()
                          ? interleaveStdoutWithStdin(
                              output.stdout,
                              lastStdin,
                              stdinAnalysis.prompts,
                              stdinAnalysis.tokenReads,
                            )
                          : null;
                        if (interleaved) {
                          return (
                            <pre className="whitespace-pre-wrap break-words text-emerald-300">
                              {interleaved.map((chunk, cIdx) => (
                                <span
                                  key={cIdx}
                                  className={
                                    chunk.kind === "in" ? "font-semibold text-sky-300" : undefined
                                  }
                                >
                                  {chunk.text}
                                </span>
                              ))}
                            </pre>
                          );
                        }
                        return (
                          <pre className="whitespace-pre-wrap break-words text-emerald-300">
                            {output.stdout}
                          </pre>
                        );
                      })() : null}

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
                          ? "Enter any program inputs in the Standard Input box below, then click Run Code or Visualize."
                          : "Output, diagnostics, and runtime metrics will appear here."}
                      </p>
                    </div>
                  )}
                </div>

                {/* Classic Metrics Bar */}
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

                {/* Classic Standard Input (stdin) Box */}
                <div
                  className={cn(
                    "border-t border-line bg-panel-2/60 p-3.5 transition-colors",
                    stdinAnalysis.readsStdin &&
                      !presetStdin.trim() &&
                      "bg-amber-500/[0.06] dark:bg-amber-500/[0.08]",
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
                  {stdinAnalysis.readsStdin && !presetStdin.trim() ? (
                    <p className="mb-2 flex items-start gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium leading-relaxed text-amber-700 dark:text-amber-300">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      This code reads standard input. Type your values here (one per line), then
                      press Run Code or Ctrl+Enter.
                    </p>
                  ) : null}
                  <textarea
                    ref={stdinRef}
                    id={`stdin-${spec.slug}`}
                    rows={3}
                    value={presetStdin}
                    onChange={(e) => {
                      setPresetStdin(e.target.value);
                      setLastStdin(e.target.value);
                    }}
                    onKeyDown={(e) => {
                      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                        e.preventDefault();
                        void handleRun();
                      }
                    }}
                    aria-label={`${spec.name} standard input`}
                    placeholder="Optional input values (one per line)..."
                    className={cn(
                      "input min-h-[68px] resize-y py-2 font-mono text-[12px]",
                      stdinAnalysis.readsStdin && !presetStdin.trim() && "!border-amber-500/60",
                    )}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-panel-2 px-4 py-2.5 text-[11px] text-muted">
          <span>
            Shortcut: Ctrl+Enter to Run ·{" "}
            {consoleMode === "terminal" ? (
              <>
                Interactive Terminal (type <code className="font-mono">help</code>)
              </>
            ) : (
              "Classic Output + Stdin mode"
            )}
            {canVisualize ? " · Step-by-step Visualizer ready" : ""}
          </span>
          <span>ZestBench {spec.shortName} Studio</span>
        </div>
      </section>
    </div>
  );
}
