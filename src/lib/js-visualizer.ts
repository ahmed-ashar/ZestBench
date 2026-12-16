import type { TraceStep, TraceValue, VisualizeResponse } from "@/lib/visualizer-types";

const MAX_STEPS = 250;

function serializeVal(val: unknown, depth = 0): TraceValue {
  if (val === null) return { type: "null", val: null };
  if (val === undefined) return { type: "undefined", val: "undefined" };
  const t = typeof val;
  if (t === "number" || t === "boolean") return { type: t, val };
  if (t === "string") return { type: "string", val: (val as string).slice(0, 140) };
  if (t === "function") {
    return { type: "function", val: `fn ${(val as { name?: string }).name || "anonymous"}()` };
  }
  if (Array.isArray(val)) {
    if (depth >= 2) return { type: `Array(${val.length})`, val: `[${val.length} items]` };
    return {
      type: `Array(${val.length})`,
      val: val.slice(0, 20).map((item) => serializeVal(item, depth + 1).val),
    };
  }
  if (t === "object") {
    if (depth >= 2) return { type: "Object", val: "{…}" };
    const entries = Object.entries(val as Record<string, unknown>).slice(0, 16);
    const out: Record<string, unknown> = {};
    for (const [k, v] of entries) {
      out[k] = serializeVal(v, depth + 1).val;
    }
    return { type: "Object", val: out };
  }
  return { type: t, val: String(val).slice(0, 120) };
}

function collectDeclaredIdentifiers(code: string): string[] {
  const names = new Set<string>();
  // var/let/const declarations
  const declRe = /\b(?:let|const|var)\s+([a-zA-Z_$][\w$]*)/g;
  let m: RegExpExecArray | null;
  while ((m = declRe.exec(code))) names.add(m[1]);

  // Function params: function foo(a, b) or (a, b) =>
  const fnRe = /\bfunction\s+[a-zA-Z_$][\w$]*\s*\(([^)]*)\)/g;
  while ((m = fnRe.exec(code))) {
    m[1]
      .split(",")
      .map((p) => p.trim().split("=")[0].replace(/^\.\.\./, "").trim())
      .filter((p) => /^[a-zA-Z_$][\w$]*$/.test(p))
      .forEach((p) => names.add(p));
  }
  return Array.from(names).filter((n) => !n.startsWith("__zb"));
}

function makeSnapshotExpr(names: string[]): string {
  if (names.length === 0) return "{}";
  const parts = names.map(
    (n) => `${JSON.stringify(n)}: (typeof ${n} !== "undefined" ? ${n} : __ZB_UNDEF__)`,
  );
  return `(() => { const __o = {}; ${parts
    .map(
      (p, idx) =>
        `try { const __v = ${names[idx]}; __o[${JSON.stringify(names[idx])}] = __v; } catch {}`,
    )
    .join(" ")} return __o; })()`;
}

function instrumentJs(code: string): string {
  const names = collectDeclaredIdentifiers(code);
  const snap = makeSnapshotExpr(names);
  const lines = code.split("\n");
  const out: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    const raw = lines[i];
    const trimmed = raw.trim();

    out.push(raw);

    if (
      !trimmed ||
      trimmed.startsWith("//") ||
      trimmed.startsWith("/*") ||
      trimmed.startsWith("*") ||
      trimmed.startsWith("*/") ||
      trimmed === "{" ||
      trimmed === "}" ||
      trimmed === "});" ||
      trimmed === "]);" ||
      trimmed === ");" ||
      trimmed.startsWith("else") ||
      trimmed.startsWith("catch") ||
      trimmed.startsWith("finally") ||
      trimmed.startsWith("case ") ||
      trimmed.startsWith("default:")
    ) {
      continue;
    }

    // Instrument lines ending cleanly with ; or opening a loop/function block with {
    const endsStatement =
      trimmed.endsWith(";") &&
      !trimmed.startsWith("return ") &&
      !trimmed.startsWith("break") &&
      !trimmed.startsWith("continue") &&
      !trimmed.startsWith("throw ");

    const opensBlock =
      /^(?:for|while)\s*\(.*\)\s*\{$/.test(trimmed) ||
      /^(?:async\s+)?function\s+[a-zA-Z_$][\w$]*\s*\(.*\)\s*\{$/.test(trimmed);

    if (endsStatement || opensBlock) {
      out.push(`__zbTrace(${lineNo}, "line", ${snap});`);
    }
  }

  return out.join("\n");
}

export async function visualizeJavaScript(code: string): Promise<VisualizeResponse> {
  const steps: TraceStep[] = [];
  const logs: string[] = [];

  const mockConsole = {
    log: (...args: unknown[]) =>
      logs.push(args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" ")),
    info: (...args: unknown[]) =>
      logs.push(args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" ")),
    warn: (...args: unknown[]) =>
      logs.push("[warn] " + args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" ")),
    error: (...args: unknown[]) =>
      logs.push("[error] " + args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" ")),
    table: (data: unknown) => logs.push(JSON.stringify(data, null, 2)),
  };

  const __zbTrace = (
    line: number,
    event: TraceStep["event"],
    scopeObj: Record<string, unknown>,
  ) => {
    if (steps.length >= MAX_STEPS) return;
    const locals: Record<string, TraceValue> = {};
    for (const [k, v] of Object.entries(scopeObj)) {
      if (typeof v === "function") continue;
      locals[k] = serializeVal(v);
    }
    steps.push({
      line,
      event,
      func: "main",
      stack: [{ func: "global / active scope", line, locals }],
      stdout: logs.join("\n"),
    });
  };

  const instrumented = instrumentJs(code);

  try {
    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor as new (
      ...args: string[]
    ) => (c: typeof mockConsole, tr: typeof __zbTrace) => Promise<unknown>;
    const fn = new AsyncFunction("console", "__zbTrace", instrumented);
    await fn(mockConsole, __zbTrace);

    if (steps.length === 0) {
      steps.push({
        line: 1,
        event: "line",
        func: "main",
        stack: [{ func: "global", line: 1, locals: {} }],
        stdout: logs.join("\n"),
      });
    }

    return {
      steps,
      truncated: steps.length >= MAX_STEPS,
      engine: "Browser JS Tracer",
    };
  } catch (err) {
    // Fallback: if instrumentation broke syntax (e.g. multiline template/object), run unmodified to capture error/stdout
    const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    steps.push({
      line: steps[steps.length - 1]?.line ?? 1,
      event: "exception",
      func: "main",
      stack: steps[steps.length - 1]?.stack ?? [{ func: "global", line: 1, locals: {} }],
      stdout: logs.join("\n"),
      error: msg,
    });
    return {
      steps,
      engine: "Browser JS Tracer",
      error: msg,
    };
  }
}
