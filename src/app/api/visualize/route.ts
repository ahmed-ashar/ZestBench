import { NextResponse } from "next/server";
import { CODE_COMPILERS } from "@/lib/compilers";
import type { TraceStep, TraceValue, VisualizeResponse } from "@/lib/visualizer-types";

const MAX_CODE_LEN = 32_768;
const MAX_STDIN_LEN = 8_192;
const TRACE_PREFIX = "__ZB_TRACE__";
const STEP_MARKER = "__ZB_STEP__";

async function executeCode(
  slug: string,
  code: string,
  stdin: string,
): Promise<{ stdout: string; stderr: string; compileOutput: string; engine: string }> {
  const spec = CODE_COMPILERS[slug];
  if (!spec) throw new Error("Unsupported language");

  if (spec.judge0Id) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 16_000);
    try {
      const res = await fetch(
        "https://ce.judge0.com/submissions?base64_encoded=false&wait=true",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            language_id: spec.judge0Id,
            source_code: code,
            stdin,
          }),
          signal: controller.signal,
          cache: "no-store",
        },
      );
      if (res.ok) {
        const data = (await res.json()) as {
          stdout?: string | null;
          stderr?: string | null;
          compile_output?: string | null;
          message?: string | null;
        };
        return {
          stdout: data.stdout ?? "",
          stderr: [data.stderr, data.message].filter(Boolean).join("\n"),
          compileOutput: data.compile_output ?? "",
          engine: "Judge0 CE",
        };
      }
    } catch {
      // fall through to Wandbox
    } finally {
      clearTimeout(timer);
    }
  }

  if (spec.wandboxCompiler) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 18_000);
      try {
        const res = await fetch("https://wandbox.org/api/compile.json", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            compiler: spec.wandboxCompiler,
            code,
            stdin,
          }),
          signal: controller.signal,
          cache: "no-store",
        });
        if (res.ok) {
          const data = (await res.json()) as {
            status?: string;
            program_output?: string;
            program_error?: string;
            compiler_output?: string;
            compiler_error?: string;
          };
          const errText = `${data.program_error ?? ""} ${data.compiler_error ?? ""}`;
          if (attempt === 0 && (data.status === "126" || /crun:|catatonit:/i.test(errText))) {
            await new Promise((r) => setTimeout(r, 450));
            continue;
          }
          return {
            stdout: data.program_output ?? "",
            stderr: data.program_error ?? "",
            compileOutput: [data.compiler_error, data.compiler_output].filter(Boolean).join("\n"),
            engine: "Wandbox",
          };
        }
      } finally {
        clearTimeout(timer);
      }
    }
  }

  throw new Error("Execution service temporarily unavailable. Please retry.");
}

/* -------------------------------------------------------------------------- */
/*  Python Real sys.settrace() Harness                                        */
/* -------------------------------------------------------------------------- */

function buildPythonHarness(userCode: string): string {
  const b64 = Buffer.from(userCode, "utf8").toString("base64");
  return `import sys, json, io, base64, traceback

__user_code__ = base64.b64decode("${b64}").decode("utf-8")
__steps__ = []
__buf__ = io.StringIO()
__old_stdout__ = sys.stdout
__MAX__ = 250
__err_msg__ = None

def __ser__(v, depth=0):
    if depth > 2:
        return repr(v)[:80]
    if isinstance(v, bool) or v is None or isinstance(v, (int, float)):
        return v
    if isinstance(v, str):
        return v[:140]
    if isinstance(v, (list, tuple, set)):
        return [__ser__(x, depth + 1) for x in list(v)[:20]]
    if isinstance(v, dict):
        return {str(k): __ser__(val, depth + 1) for k, val in list(v.items())[:20]}
    return repr(v)[:140]

def __tracer__(frame, event, arg):
    if frame.f_code.co_filename != "<main.py>":
        return __tracer__
    if event in ("line", "call", "return", "exception") and len(__steps__) < __MAX__:
        if event == "call" and frame.f_code.co_name == "<module>":
            return __tracer__
        stack = []
        f = frame
        while f and f.f_code.co_filename == "<main.py>":
            locs = {}
            for k, v in list(f.f_locals.items()):
                if k.startswith("__") or callable(v) or type(v).__name__ == "module":
                    continue
                locs[k] = {"type": type(v).__name__, "val": __ser__(v)}
            stack.append({
                "func": f.f_code.co_name,
                "line": f.f_lineno,
                "locals": locs,
            })
            f = f.f_back
        stack.reverse()
        step = {
            "line": frame.f_lineno,
            "event": event,
            "func": frame.f_code.co_name,
            "stack": stack,
            "stdout": __buf__.getvalue(),
        }
        if event == "return":
            step["ret"] = __ser__(arg)
        if event == "exception" and arg:
            step["error"] = f"{arg[0].__name__}: {arg[1]}"
        __steps__.append(step)
    return __tracer__

sys.stdout = __buf__
try:
    __code_obj__ = compile(__user_code__, "<main.py>", "exec")
    __env__ = {"__name__": "__main__"}
    sys.settrace(__tracer__)
    exec(__code_obj__, __env__, __env__)
except Exception as e:
    __err_msg__ = f"{type(e).__name__}: {e}"
finally:
    sys.settrace(None)
    sys.stdout = __old_stdout__

print("${TRACE_PREFIX}" + json.dumps({
    "steps": __steps__,
    "truncated": len(__steps__) >= __MAX__,
    "error": __err_msg__,
}))
`;
}

/* -------------------------------------------------------------------------- */
/*  Ruby Real TracePoint Harness                                              */
/* -------------------------------------------------------------------------- */

function buildRubyHarness(userCode: string): string {
  const b64 = Buffer.from(userCode, "utf8").toString("base64");
  return `require 'json'
require 'base64'
require 'stringio'

user_code = Base64.decode64("${b64}")
steps = []
buf = StringIO.new
old_stdout = $stdout
err_msg = nil
max_steps = 220

ser = lambda do |v, d = 0|
  return v.inspect[0, 80] if d > 2
  case v
  when Numeric, TrueClass, FalseClass, NilClass then v
  when String then v[0, 140]
  when Array then v.first(20).map { |x| ser.call(x, d + 1) }
  when Hash then v.first(20).to_h { |k, val| [k.to_s, ser.call(val, d + 1)] }
  else v.inspect[0, 140]
  end
end

trace = TracePoint.new(:line, :call, :return) do |tp|
  next unless tp.path == '<main.rb>'
  next if steps.length >= max_steps
  b = tp.binding
  locs = {}
  b.local_variables.each do |name|
    next if name.to_s.start_with?('_')
    val = b.local_variable_get(name)
    locs[name.to_s] = { type: val.class.name, val: ser.call(val) }
  end
  ev = tp.event.to_s
  step = {
    line: tp.lineno,
    event: ev,
    func: (tp.method_id || '<main>').to_s,
    stack: [{ func: (tp.method_id || '<main>').to_s, line: tp.lineno, locals: locs }],
    stdout: buf.string.dup
  }
  step[:ret] = ser.call(tp.return_value) if ev == 'return'
  steps << step
end

$stdout = buf
begin
  trace.enable { eval(user_code, TOPLEVEL_BINDING, '<main.rb>', 1) }
rescue Exception => e
  err_msg = "#{e.class}: #{e.message}"
ensure
  $stdout = old_stdout
end

puts "${TRACE_PREFIX}" + JSON.generate({ steps: steps, truncated: steps.length >= max_steps, error: err_msg })
`;
}

/* -------------------------------------------------------------------------- */
/*  C / C++ / Java Source-Instrumented Execution Tracer                       */
/* -------------------------------------------------------------------------- */

function instrumentCStyle(
  code: string,
  lang: "c" | "cpp" | "java",
): { instrumented: string; hasSteps: boolean } {
  const lines = code.split("\n");
  const out: string[] = [];
  let inMainOrFunc = false;
  let braceDepth = 0;
  let injected = 0;
  const scopedVars: Array<{ name: string; type: string; depth: number }> = [];
  let currentFunc = "main";

  const emitPrint = (lineNo: number, vars: Array<{ name: string; type: string }>) => {
    const active = vars.slice(-8);
    if (lang === "c") {
      if (active.length === 0) {
        return `fprintf(stderr, "${STEP_MARKER}%d|%s|\\n", ${lineNo}, "${currentFunc}");`;
      }
      const fmtParts: string[] = [];
      const argParts: string[] = [];
      for (const v of active) {
        if (v.type === "int" || v.type === "short") {
          fmtParts.push(`${v.name}:int=%d`);
          argParts.push(v.name);
        } else if (v.type === "long") {
          fmtParts.push(`${v.name}:long=%ld`);
          argParts.push(v.name);
        } else if (v.type === "double" || v.type === "float") {
          fmtParts.push(`${v.name}:${v.type}=%.4g`);
          argParts.push(`(double)${v.name}`);
        } else if (v.type === "char") {
          fmtParts.push(`${v.name}:char=%c`);
          argParts.push(v.name);
        }
      }
      if (fmtParts.length === 0) {
        return `fprintf(stderr, "${STEP_MARKER}%d|%s|\\n", ${lineNo}, "${currentFunc}");`;
      }
      return `fprintf(stderr, "${STEP_MARKER}%d|%s|${fmtParts.join(";")}\\n", ${lineNo}, "${currentFunc}", ${argParts.join(", ")});`;
    }

    if (lang === "cpp") {
      if (active.length === 0) {
        return `std::cerr << "${STEP_MARKER}" << ${lineNo} << "|${currentFunc}|\\n";`;
      }
      const parts = active
        .map((v) => `"${v.name}:${v.type}=" << (${v.name})`)
        .join(` << ";" << `);
      return `std::cerr << "${STEP_MARKER}" << ${lineNo} << "|${currentFunc}|" << ${parts} << "\\n";`;
    }

    // java
    if (active.length === 0) {
      return `System.err.println("${STEP_MARKER}" + ${lineNo} + "|${currentFunc}|");`;
    }
    const parts = active
      .map((v) => `"${v.name}:${v.type}=" + (${v.name})`)
      .join(` + ";" + `);
    return `System.err.println("${STEP_MARKER}" + ${lineNo} + "|${currentFunc}|" + ${parts});`;
  };

  if (lang === "c" && !code.includes("<stdio.h>")) {
    out.push("#include <stdio.h>");
  }
  if (lang === "cpp" && !code.includes("<iostream>")) {
    out.push("#include <iostream>");
  }

  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    const raw = lines[i];
    const trimmed = raw.trim();

    // Detect function header
    const fnMatch = trimmed.match(
      /(?:int|void|double|float|long|char|bool|boolean|String|std::string)\s+([a-zA-Z_]\w*)\s*\([^;]*\)\s*\{/,
    );
    if (fnMatch && !["if", "for", "while", "switch", "catch"].includes(fnMatch[1])) {
      currentFunc = fnMatch[1];
      inMainOrFunc = true;
    }

    const opens = (trimmed.match(/\{/g) ?? []).length;
    const closes = (trimmed.match(/\}/g) ?? []).length;
    braceDepth += opens - closes;

    // Pop variables leaving scope
    while (scopedVars.length > 0 && scopedVars[scopedVars.length - 1].depth > braceDepth) {
      scopedVars.pop();
    }
    if (braceDepth <= (lang === "java" ? 1 : 0)) {
      inMainOrFunc = false;
      scopedVars.length = 0;
    }

    out.push(raw);

    if (!inMainOrFunc || braceDepth < (lang === "java" ? 2 : 1)) continue;
    if (
      !trimmed ||
      trimmed.startsWith("//") ||
      trimmed.startsWith("/*") ||
      trimmed.startsWith("#") ||
      trimmed.startsWith("return") ||
      trimmed.startsWith("break") ||
      trimmed.startsWith("continue") ||
      trimmed.startsWith("else") ||
      trimmed === "{" ||
      trimmed === "}"
    ) {
      continue;
    }

    // Track scalar variable declarations on this line
    const declRe =
      /^(?:(?:const|final|static|unsigned)\s+)*(int|long|double|float|char|bool|boolean|String|std::string)\s+([a-zA-Z_]\w*)\s*=/;
    const declMatch = trimmed.match(declRe);
    if (declMatch && !trimmed.includes("[") && !trimmed.includes("*")) {
      const varType = declMatch[1];
      const varName = declMatch[2];
      if (!scopedVars.some((v) => v.name === varName)) {
        scopedVars.push({ name: varName, type: varType, depth: braceDepth });
      }
    }

    // Track simple for-loop index variable: for (int i = 0; ... ) {
    const forMatch = trimmed.match(/^for\s*\(\s*(int|long)\s+([a-zA-Z_]\w*)\s*=.*\{\s*$/);
    if (forMatch) {
      const vName = forMatch[2];
      if (!scopedVars.some((v) => v.name === vName)) {
        scopedVars.push({ name: vName, type: forMatch[1], depth: braceDepth });
      }
      out.push(emitPrint(lineNo, scopedVars));
      injected++;
      continue;
    }

    if (trimmed.endsWith(";") && !trimmed.startsWith("for") && !trimmed.startsWith("while")) {
      out.push(emitPrint(lineNo, scopedVars));
      injected++;
    }
  }

  return { instrumented: out.join("\n"), hasSteps: injected > 0 };
}

function parseCStyleTrace(stderr: string, stdout: string): { steps: TraceStep[]; cleanStderr: string } {
  const steps: TraceStep[] = [];
  const otherErr: string[] = [];
  const lines = stderr.split("\n");

  for (const l of lines) {
    if (!l.startsWith(STEP_MARKER)) {
      if (l.trim()) otherErr.push(l);
      continue;
    }
    if (steps.length >= 220) continue;
    const payload = l.slice(STEP_MARKER.length);
    const firstSep = payload.indexOf("|");
    const secondSep = payload.indexOf("|", firstSep + 1);
    if (firstSep === -1 || secondSep === -1) continue;

    const line = Number(payload.slice(0, firstSep)) || 1;
    const func = payload.slice(firstSep + 1, secondSep) || "main";
    const varsStr = payload.slice(secondSep + 1).trim();

    const locals: Record<string, TraceValue> = {};
    if (varsStr) {
      for (const pair of varsStr.split(";")) {
        const eq = pair.indexOf("=");
        if (eq === -1) continue;
        const left = pair.slice(0, eq);
        const valRaw = pair.slice(eq + 1);
        const colon = left.indexOf(":");
        const name = colon === -1 ? left : left.slice(0, colon);
        const type = colon === -1 ? "val" : left.slice(colon + 1);
        const num = Number(valRaw);
        locals[name] = {
          type,
          val: (type === "int" || type === "long" || type === "double" || type === "float") && Number.isFinite(num)
            ? num
            : valRaw,
        };
      }
    }

    steps.push({
      line,
      event: "line",
      func,
      stack: [{ func, line, locals }],
      stdout,
    });
  }

  return { steps, cleanStderr: otherErr.join("\n") };
}

export async function POST(req: Request) {
  let body: { slug?: string; code?: string; stdin?: string };
  try {
    body = (await req.json()) as { slug?: string; code?: string; stdin?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const slug = typeof body.slug === "string" ? body.slug : "";
  const code = typeof body.code === "string" ? body.code : "";
  const stdin = typeof body.stdin === "string" ? body.stdin : "";

  if (!code.trim()) {
    return NextResponse.json({ error: "Code cannot be empty." }, { status: 400 });
  }
  if (code.length > MAX_CODE_LEN || stdin.length > MAX_STDIN_LEN) {
    return NextResponse.json({ error: "Code exceeds maximum size for visualization." }, { status: 413 });
  }

  try {
    if (slug === "python-online-compiler" || slug === "ruby-online-compiler") {
      const harness =
        slug === "python-online-compiler" ? buildPythonHarness(code) : buildRubyHarness(code);
      const exec = await executeCode(slug, harness, stdin);
      const idx = exec.stdout.indexOf(TRACE_PREFIX);
      if (idx === -1) {
        return NextResponse.json(
          {
            steps: [],
            engine: exec.engine,
            error: exec.stderr || exec.compileOutput || "Could not collect execution trace.",
          } satisfies VisualizeResponse,
          { status: 200 },
        );
      }
      const parsed = JSON.parse(exec.stdout.slice(idx + TRACE_PREFIX.length).trim()) as {
        steps: TraceStep[];
        truncated?: boolean;
        error?: string | null;
      };
      return NextResponse.json({
        steps: parsed.steps ?? [],
        truncated: Boolean(parsed.truncated),
        engine: `${exec.engine} (${slug === "python-online-compiler" ? "sys.settrace" : "TracePoint"})`,
        error: parsed.error || undefined,
      } satisfies VisualizeResponse);
    }

    if (
      slug === "c-online-compiler" ||
      slug === "cpp-online-compiler" ||
      slug === "java-online-compiler"
    ) {
      const lang = slug === "c-online-compiler" ? "c" : slug === "cpp-online-compiler" ? "cpp" : "java";
      const { instrumented } = instrumentCStyle(code, lang);
      const exec = await executeCode(slug, instrumented, stdin);

      if (exec.compileOutput && !exec.stderr.includes(STEP_MARKER)) {
        // Fallback: run unmodified code so user gets genuine compiler diagnostics / output
        const plain = await executeCode(slug, code, stdin);
        if (plain.compileOutput || plain.stderr) {
          return NextResponse.json({
            steps: [],
            engine: plain.engine,
            error: plain.compileOutput || plain.stderr,
          } satisfies VisualizeResponse);
        }
        return NextResponse.json({
          steps: [
            {
              line: 1,
              event: "line",
              func: "main",
              stack: [{ func: "main", line: 1, locals: {} }],
              stdout: plain.stdout,
            },
          ],
          engine: `${plain.engine} (Summary Trace)`,
        } satisfies VisualizeResponse);
      }

      const { steps, cleanStderr } = parseCStyleTrace(exec.stderr, exec.stdout);
      return NextResponse.json({
        steps:
          steps.length > 0
            ? steps
            : [
                {
                  line: 1,
                  event: "line",
                  func: "main",
                  stack: [{ func: "main", line: 1, locals: {} }],
                  stdout: exec.stdout,
                },
              ],
        truncated: steps.length >= 220,
        engine: `${exec.engine} (Instrumented Trace)`,
        error: cleanStderr || undefined,
      } satisfies VisualizeResponse);
    }

    return NextResponse.json(
      { error: "Step-by-step visualizer is currently available for Python, JavaScript, C, C++, Java, and Ruby." },
      { status: 400 },
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Visualizer execution failed." },
      { status: 502 },
    );
  }
}
