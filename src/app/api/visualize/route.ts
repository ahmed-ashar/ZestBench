import { NextResponse } from "next/server";
import { executeCompilerCode } from "@/lib/code-executor";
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
  const result = await executeCompilerCode(spec, code, stdin);
  return {
    stdout: result.stdout,
    stderr: result.stderr,
    compileOutput: result.compileOutput,
    engine: result.engine,
  };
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

type InstrumentedVar = { name: string; type: string; depth: number; ready?: boolean };

const CPP_TRACE_HELPER_BODY = `namespace __zb {
inline std::ostringstream& out() { static std::ostringstream s; return s; }
inline std::streambuf*& oldbuf() { static std::streambuf* b = nullptr; return b; }
inline void begin() { if (!oldbuf()) { oldbuf() = std::cout.rdbuf(out().rdbuf()); } }
inline void end() { if (oldbuf()) { std::cout.rdbuf(oldbuf()); oldbuf() = nullptr; } }
inline std::string enc(const std::string& s) {
    static const char* h = "0123456789ABCDEF";
    std::string o;
    for (unsigned char c : s) {
        if ((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') || c == ' ' || c == '.' || c == ',' || c == '!' || c == '?') {
            o += (char)c;
        } else {
            o += '%';
            o += h[c >> 4];
            o += h[c & 15];
        }
    }
    return o;
}
inline std::string snap() {
    std::string s = out().str();
    if (s.size() > 1800) { s = s.substr(0, 1800); }
    return enc(s);
}
template <typename T>
inline std::string vecstr(const std::vector<T>& v) {
    std::ostringstream o;
    o << "[";
    for (size_t i = 0; i < v.size() && i < 20; ++i) {
        if (i) o << ", ";
        o << v[i];
    }
    o << "]";
    return enc(o.str());
}
template <typename T, size_t N>
inline std::string arrstr(const T (&a)[N]) {
    std::ostringstream o;
    o << "[";
    for (size_t i = 0; i < N && i < 20; ++i) {
        if (i) o << ", ";
        o << a[i];
    }
    o << "]";
    return enc(o.str());
}
}
struct __zb_scope__ {
    __zb_scope__() { __zb::begin(); }
    ~__zb_scope__() { __zb::end(); }
};
static __zb_scope__ __zb_scope_instance__;`;

const CONTROL_START_RE = /^(if|else|for|while|switch|catch|do|try|case|default)\b/;
const SKIP_START_RE = /^(return|break|continue|goto|throw|using|typedef|case|default|public|private|protected)\b/;
const BAD_FUNC_NAME = new Set([
  "if", "else", "for", "while", "switch", "catch", "do", "try", "return", "new", "delete",
  "sizeof", "throw", "using", "typedef", "struct", "class", "enum", "namespace", "synchronized",
]);
const BAD_PREFIX_FIRST = new Set([
  "if", "else", "for", "while", "switch", "catch", "do", "try", "return", "new", "delete",
  "sizeof", "throw", "struct", "class", "enum", "namespace", "synchronized",
]);

function stripCodeLine(raw: string, state: { inBlock: boolean }): string {
  let out = "";
  let i = 0;
  while (i < raw.length) {
    if (state.inBlock) {
      const end = raw.indexOf("*/", i);
      if (end === -1) return out;
      state.inBlock = false;
      i = end + 2;
      continue;
    }
    const ch = raw[i];
    if (ch === '"' || ch === "'") {
      out += ch;
      i++;
      while (i < raw.length) {
        if (raw[i] === "\\") {
          i += 2;
          continue;
        }
        if (raw[i] === ch) {
          out += ch;
          i++;
          break;
        }
        i++;
      }
      continue;
    }
    if (ch === "/" && raw[i + 1] === "/") break;
    if (ch === "/" && raw[i + 1] === "*") {
      state.inBlock = true;
      i += 2;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

function isValidFuncPrefix(prefix: string, name: string): boolean {
  const trimmedPrefix = prefix.trim();
  if (!trimmedPrefix) return false;
  if (BAD_FUNC_NAME.has(name)) return false;
  const firstWord = trimmedPrefix.split(/\s+/)[0] ?? "";
  if (BAD_PREFIX_FIRST.has(firstWord)) return false;
  if (/[=+\-%/?\[\]!.|]|<<|>>|->|"/.test(prefix)) return false;
  return /[A-Za-z_]/.test(prefix);
}

function dedupeVars(vars: InstrumentedVar[]): InstrumentedVar[] {
  const map = new Map<string, InstrumentedVar>();
  for (const v of vars) map.set(v.name, v);
  return [...map.values()];
}

function parseDeclarations(
  stmt: string,
): Array<{ name: string; type: string; hasInit: boolean; isFixedArray?: boolean }> {
  let s = stmt.trim();
  if (s.endsWith(";")) s = s.slice(0, -1).trim();
  if (!s) return [];
  const qualRe =
    /^(?:(?:const|static|volatile|constexpr|mutable|inline|extern|register|final)\s+)+/;
  let prev = "";
  while (s !== prev) {
    prev = s;
    s = s.replace(qualRe, "");
  }
  if (SKIP_START_RE.test(s) || /^(else|if|for|while|switch)\b/.test(s)) return [];
  let baseType = "";
  let rest = "";
  const vecMatch = s.match(/^(?:std::)?vector\s*<\s*([A-Za-z_]\w*)\s*>\s+(.+)$/);
  if (vecMatch) {
    baseType = `std::vector<${vecMatch[1]}>`;
    rest = vecMatch[2];
  } else {
    const typeMatch = s.match(
      /^((?:unsigned\s+(?:long\s+long|long|short|int|char)|signed\s+(?:long\s+long|long|short|int|char)|long\s+long(?:\s+int)?|long\s+int|long|short\s+int|short|int|double|float|char|bool|size_t|string|std::string|String|boolean|byte))\s+(.+)$/,
    );
    if (!typeMatch) return [];
    baseType = typeMatch[1].replace(/\s+/g, " ");
    rest = typeMatch[2];
  }
  if (!rest) return [];

  const parts: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of rest) {
    if (ch === "(" || ch === "<" || ch === "{") depth++;
    else if (ch === ")" || ch === ">" || ch === "}") depth = Math.max(0, depth - 1);
    if (ch === "," && depth === 0) {
      parts.push(cur);
      cur = "";
      continue;
    }
    cur += ch;
  }
  parts.push(cur);

  const vars: Array<{ name: string; type: string; hasInit: boolean; isFixedArray?: boolean }> = [];
  for (const part of parts) {
    const decl = part.trim();
    const eq = decl.indexOf("=");
    const namePart = (eq === -1 ? decl : decl.slice(0, eq)).trim();
    const arrMatch = namePart.match(/^([A-Za-z_]\w*)\s*\[\s*(\d*)\s*\]$/);
    if (arrMatch) {
      vars.push({
        name: arrMatch[1],
        type: `${baseType}[${arrMatch[2]}]`,
        hasInit: eq !== -1,
        isFixedArray: true,
      });
      continue;
    }
    const m = namePart.match(/^([A-Za-z_]\w*)$/);
    if (!m) continue;
    vars.push({ name: m[1], type: baseType, hasInit: eq !== -1 });
  }
  return vars;
}

function looksAssigned(stmt: string, name: string): boolean {
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const r1 = new RegExp(`\\b${esc}\\s*(?:\\[[^\\]]*\\]\\s*)?(?:=(?!=)|\\+=|-=|\\*=|/=|%=|\\+\\+|--)`);
  const r2 = new RegExp(`(?:\\+\\+|--)\\s*${esc}\\b`);
  const r3 = new RegExp(`&\\s*${esc}\\b`);
  const r4 = new RegExp(`(?:>>|getline|gets|fgets|scanf|readLine)[^;]*\\b${esc}\\b`);
  return r1.test(stmt) || r2.test(stmt) || r3.test(stmt) || r4.test(stmt);
}

function buildProbe(lineNo: number, funcName: string, vars: InstrumentedVar[], lang: "c" | "cpp" | "java"): string {
  const active = dedupeVars(vars)
    .filter((v) => v.ready !== false)
    .slice(-8);

  if (lang === "c") {
    const fmtParts: string[] = [];
    const argParts: string[] = [];
    for (const v of active) {
      if (v.type.includes("[")) continue;
      if (v.type === "int" || v.type === "short" || v.type === "short int" || v.type === "bool") {
        fmtParts.push(`${v.name}:${v.type}=%d`);
        argParts.push(v.name);
      } else if (v.type === "long" || v.type === "long int") {
        fmtParts.push(`${v.name}:${v.type}=%ld`);
        argParts.push(v.name);
      } else if (v.type === "long long" || v.type === "long long int") {
        fmtParts.push(`${v.name}:${v.type}=%lld`);
        argParts.push(v.name);
      } else if (v.type === "size_t") {
        fmtParts.push(`${v.name}:${v.type}=%zu`);
        argParts.push(v.name);
      } else if (v.type.startsWith("unsigned")) {
        fmtParts.push(`${v.name}:${v.type}=%u`);
        argParts.push(`(unsigned)${v.name}`);
      } else if (v.type === "double" || v.type === "float") {
        fmtParts.push(`${v.name}:${v.type}=%.4g`);
        argParts.push(`(double)${v.name}`);
      } else if (v.type === "char") {
        fmtParts.push(`${v.name}:${v.type}=%c`);
        argParts.push(v.name);
      }
    }
    if (fmtParts.length === 0) {
      return `fprintf(stderr, "${STEP_MARKER}%d|%s|\\n", ${lineNo}, "${funcName}");`;
    }
    return `fprintf(stderr, "${STEP_MARKER}%d|%s|${fmtParts.join(";")}\\n", ${lineNo}, "${funcName}", ${argParts.join(", ")});`;
  }

  if (lang === "cpp") {
    const segments = active
      .map((v) => {
        if (v.type.startsWith("std::vector<")) {
          return `"${v.name}:${v.type}=" << __zb::vecstr(${v.name}) << ";"`;
        }
        if (v.type.includes("[")) {
          return `"${v.name}:${v.type}=" << __zb::arrstr(${v.name}) << ";"`;
        }
        if (v.type === "std::string" || v.type === "string") {
          return `"${v.name}:${v.type}=" << __zb::enc(${v.name}) << ";"`;
        }
        if (v.type === "char") {
          return `"${v.name}:${v.type}=" << __zb::enc(std::string(1, ${v.name})) << ";"`;
        }
        return `"${v.name}:${v.type}=" << (${v.name}) << ";"`;
      })
      .join(` << `);
    return `std::cerr << "${STEP_MARKER}" << ${lineNo} << "|${funcName}|" << __zb::snap() << "|" << ${segments || '""'} << "\\n";`;
  }

  // java
  if (active.length === 0) {
    return `System.err.println("${STEP_MARKER}" + ${lineNo} + "|${funcName}|");`;
  }
  const parts = active.map((v) => `"${v.name}:${v.type}=" + (${v.name})`).join(` + ";" + `);
  return `System.err.println("${STEP_MARKER}" + ${lineNo} + "|${funcName}|" + ${parts});`;
}

function parseFunctionParams(
  paramList: string,
  lang: "c" | "cpp" | "java",
  depth: number,
): InstrumentedVar[] {
  const trimmedList = paramList.trim();
  if (!trimmedList || trimmedList === "void") return [];

  const parts: string[] = [];
  let nest = 0;
  let cur = "";
  for (const ch of trimmedList) {
    if (ch === "<" || ch === "(" || ch === "[") nest++;
    else if (ch === ">" || ch === ")" || ch === "]") nest = Math.max(0, nest - 1);
    if (ch === "," && nest === 0) {
      parts.push(cur);
      cur = "";
      continue;
    }
    cur += ch;
  }
  parts.push(cur);

  const vars: InstrumentedVar[] = [];
  const qualRe = /^(?:(?:const|volatile|register|final)\s+)+/;
  for (const rawPart of parts) {
    let p = rawPart.split("=")[0].trim();
    if (!p || p.includes("*") || p.includes("[") || p.includes("...")) continue;
    let prev = "";
    while (p !== prev) {
      prev = p;
      p = p.replace(qualRe, "");
    }

    const vecMatch = p.match(
      /^(?:std::)?vector\s*<\s*([A-Za-z_]\w*)\s*>\s*(?:&\s*)?([A-Za-z_]\w*)$/,
    );
    if (vecMatch) {
      const elem = vecMatch[1];
      if (
        lang === "cpp" &&
        ["int", "long", "short", "double", "float", "char", "bool", "size_t"].includes(elem)
      ) {
        vars.push({ name: vecMatch[2], type: `std::vector<${elem}>`, depth, ready: true });
      }
      continue;
    }

    const scalarMatch = p.match(
      /^((?:unsigned\s+(?:long\s+long|long|short|int|char)|signed\s+(?:long\s+long|long|short|int|char)|long\s+long(?:\s+int)?|long\s+int|long|short\s+int|short|int|double|float|char|bool|size_t|string|std::string|String|boolean|byte))\s*(?:&\s*)?([A-Za-z_]\w*)$/,
    );
    if (!scalarMatch) continue;
    const baseType = scalarMatch[1].replace(/\s+/g, " ");
    const name = scalarMatch[2];
    if (lang === "java" && ["size_t", "std::string", "string", "bool"].includes(baseType)) continue;
    if (lang === "c" && ["string", "std::string", "String", "boolean", "byte"].includes(baseType)) continue;
    if (lang !== "java" && ["String", "boolean", "byte"].includes(baseType)) continue;
    vars.push({ name, type: baseType, depth, ready: true });
  }
  return vars;
}

function instrumentCStyle(
  code: string,
  lang: "c" | "cpp" | "java",
): { instrumented: string; hasSteps: boolean } {
  const lines = code.split("\n");
  const out: string[] = [];

  if (lang === "c" && !code.includes("stdio.h")) out.push("#include <stdio.h>");
  if (lang === "cpp") {
    out.push("#include <iostream>");
    out.push("#include <sstream>");
    out.push("#include <string>");
    out.push("#include <vector>");
    out.push(CPP_TRACE_HELPER_BODY);
  }

  const commentState = { inBlock: false };
  let braceDepth = 0;
  let pendingFunc: { name: string; params: string } | null = null;
  let injected = 0;
  const funcStack: Array<{ name: string; baseDepth: number; vars: InstrumentedVar[] }> = [];
  let skipNextStatement = false;

  const sameLineHeaderRe =
    /^([A-Za-z_~][\w:<>,*&\s]*?)\b([A-Za-z_~]\w*)\s*\(([^;{}]*)\)\s*(?:const\b\s*)?(?:noexcept\b\s*)?(?:override\b\s*)?\{\s*$/;
  const noBraceHeaderRe =
    /^([A-Za-z_~][\w:<>,*&\s]*?)\b([A-Za-z_~]\w*)\s*\(([^;{}]*)\)\s*(?:const\b\s*)?(?:noexcept\b\s*)?(?:override\b\s*)?$/;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const lineNo = i + 1;
    const stripped = stripCodeLine(raw, commentState);
    const trimmed = stripped.trim();

    let headerFound = false;
    if (!pendingFunc && trimmed) {
      const same = trimmed.match(sameLineHeaderRe);
      if (same && isValidFuncPrefix(same[1], same[2])) {
        pendingFunc = { name: same[2], params: same[3] ?? "" };
        headerFound = true;
      } else {
        const noBrace = trimmed.match(noBraceHeaderRe);
        if (noBrace && isValidFuncPrefix(noBrace[1], noBrace[2])) {
          let j = i + 1;
          while (j < lines.length) {
            const t = lines[j].trim();
            if (!t || t.startsWith("//") || t.startsWith("*") || t.startsWith("/*")) {
              j++;
              continue;
            }
            break;
          }
          if (j < lines.length && lines[j].trim().startsWith("{")) {
            pendingFunc = { name: noBrace[2], params: noBrace[3] ?? "" };
            headerFound = true;
          }
        }
      }
    }

    const opens = (stripped.match(/\{/g) ?? []).length;
    const closes = (stripped.match(/\}/g) ?? []).length;

    if (pendingFunc && opens > 0) {
      funcStack.push({
        name: pendingFunc.name,
        baseDepth: braceDepth,
        vars: parseFunctionParams(pendingFunc.params, lang, braceDepth + 1),
      });
      pendingFunc = null;
    }

    const newDepth = braceDepth + opens - closes;

    while (funcStack.length > 0) {
      const top = funcStack[funcStack.length - 1];
      while (top.vars.length > 0 && top.vars[top.vars.length - 1].depth > newDepth) {
        top.vars.pop();
      }
      if (newDepth <= top.baseDepth) funcStack.pop();
      else break;
    }

    out.push(raw);
    braceDepth = newDepth;

    if (pendingFunc && !headerFound && trimmed && !trimmed.startsWith("{")) {
      pendingFunc = null;
    }

    const active = funcStack.length > 0 ? funcStack[funcStack.length - 1] : null;
    const insideFunc = !!active && newDepth > active.baseDepth;
    if (!insideFunc || !active || !trimmed) continue;

    // Track for-loop index declarations: for (int i = 0; ...)
    if (/^for\s*\(/.test(trimmed)) {
      const forDecl = trimmed.match(
        /^for\s*\(\s*(?:(?:const|unsigned|signed)\s+)*(long\s+long|long|int|short|double|float|char|bool|size_t|String|boolean|byte)\s+([A-Za-z_]\w*)\b/,
      );
      if (forDecl) {
        active.vars.push({
          name: forDecl[2],
          type: forDecl[1],
          depth: newDepth + (opens === 0 ? 1 : 0),
        });
      }
    }

    const isControlHeader = CONTROL_START_RE.test(trimmed);
    const endsWithSemicolon = trimmed.endsWith(";");

    // Handle single-statement control bodies without braces so we never break if/else pairing
    let skipThisLine = false;
    if (skipNextStatement && !trimmed.startsWith("{")) {
      skipThisLine = true;
      if (endsWithSemicolon) skipNextStatement = false;
      if (isControlHeader && /\)$/.test(trimmed)) skipNextStatement = true;
    }
    if (skipNextStatement && trimmed.startsWith("{")) skipNextStatement = false;
    if (/^(if|for|while)\b/.test(trimmed) && trimmed.endsWith(")") && !endsWithSemicolon) {
      skipNextStatement = true;
    }
    if (/^else\b/.test(trimmed) && trimmed.endsWith(")") && !endsWithSemicolon) {
      skipNextStatement = true;
    }
    if (/^(else|do)\s*$/.test(trimmed)) {
      skipNextStatement = true;
    }

    // Track scalar & fixed-array variable declarations so probes can display them
    if (endsWithSemicolon && !isControlHeader && !trimmed.startsWith("}") && !SKIP_START_RE.test(trimmed)) {
      const decls = parseDeclarations(trimmed);
      let hasUninitCppFixedArray = false;
      for (const decl of decls) {
        if (decl.isFixedArray) {
          const elem = decl.type.slice(0, decl.type.indexOf("["));
          if (
            lang !== "cpp" ||
            !["int", "long", "long int", "long long", "long long int", "short", "short int", "double", "float", "char", "bool", "size_t", "unsigned int", "unsigned long", "string", "std::string"].includes(elem)
          ) {
            continue;
          }
          if (!decl.hasInit && /\[\s*\d+\s*\]/.test(decl.type)) {
            hasUninitCppFixedArray = true;
          }
        }
        if (decl.type.startsWith("std::vector<")) {
          const elem = decl.type.slice("std::vector<".length, -1);
          if (lang !== "cpp" || !["int", "long", "short", "double", "float", "char", "bool", "size_t"].includes(elem)) continue;
        }
        if (decl.type === "String" || decl.type === "boolean" || decl.type === "byte") {
          if (lang !== "java") continue;
        }
        if (decl.type === "std::string" || decl.type === "string") {
          if (lang !== "cpp") continue;
        }
        if (lang === "java" && ["size_t", "std::string", "bool"].includes(decl.type)) continue;
        if (lang === "c" && ["string", "std::string", "String", "boolean", "byte"].includes(decl.type)) continue;
        const safeByDefault =
          decl.type === "std::string" ||
          decl.type === "string" ||
          decl.type === "String" ||
          decl.type.startsWith("std::vector<") ||
          Boolean(decl.isFixedArray);
        active.vars.push({
          name: decl.name,
          type: decl.type,
          depth: newDepth,
          ready: decl.hasInit || safeByDefault,
        });
      }
      // Value-initialize uninitialized C++ fixed stack arrays in trace copy so visualizer shows clean 0s instead of stack garbage
      if (hasUninitCppFixedArray && !trimmed.includes("=") && !trimmed.includes("{")) {
        out[out.length - 1] = raw.replace(
          /(\b[A-Za-z_]\w*\s*\[\s*\d+\s*\])(\s*[;,])/g,
          "$1{}$2",
        );
      }
    }

    // Check if this is a single-line `if (...) stmt;` not followed by `else` (safe to instrument right after)
    let isInstrumentableSingleLineIf = false;
    if (/^if\s*\(/.test(trimmed) && endsWithSemicolon && opens === 0 && closes === 0) {
      let nextNonEmpty = "";
      for (let k = i + 1; k < lines.length; k++) {
        const t = lines[k].trim();
        if (!t || t.startsWith("//") || t.startsWith("/*") || t.startsWith("*")) continue;
        nextNonEmpty = t;
        break;
      }
      if (!/^else\b/.test(nextNonEmpty)) {
        isInstrumentableSingleLineIf = true;
      }
    }

    // Mark previously-uninitialized variables as readable once they get assigned
    if (endsWithSemicolon && (!isControlHeader || isInstrumentableSingleLineIf)) {
      for (const v of active.vars) {
        if (v.ready === false && looksAssigned(trimmed, v.name)) v.ready = true;
      }
    }

    if (
      skipThisLine ||
      !endsWithSemicolon ||
      (isControlHeader && !isInstrumentableSingleLineIf) ||
      trimmed.startsWith("}") ||
      SKIP_START_RE.test(trimmed) ||
      trimmed.startsWith("#")
    ) {
      continue;
    }

    // Do not instrument lines that are not on this function's own header line
    out.push(buildProbe(lineNo, active.name, active.vars, lang));
    injected++;
  }

  return { instrumented: out.join("\n"), hasSteps: injected > 0 };
}

function percentDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s.replace(/%([0-9A-Fa-f]{2})/g, (_, h: string) =>
      String.fromCharCode(parseInt(h, 16)),
    );
  }
}

const NUMERIC_TRACE_TYPES = new Set([
  "int", "long", "long int", "long long", "long long int", "short", "short int",
  "double", "float", "size_t", "unsigned", "unsigned int", "unsigned long",
  "unsigned long long", "unsigned short", "signed", "signed int", "bool", "boolean", "byte",
]);

function parseCStyleTrace(
  stderr: string,
  finalStdout: string,
  lang: "c" | "cpp" | "java",
): { steps: TraceStep[]; cleanStderr: string } {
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
    const parts = payload.split("|");
    if (parts.length < 3) continue;

    const line = Number(parts[0]) || 1;
    const func = parts[1] || "main";

    let capturedOut: string | null = null;
    let varsStr = "";
    if (lang === "cpp" && parts.length >= 4) {
      capturedOut = percentDecode(parts[2]);
      varsStr = parts.slice(3).join("|").trim();
    } else {
      varsStr = parts.slice(2).join("|").trim();
    }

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
        if (!name) continue;

        let val: unknown = valRaw;
        if (lang === "cpp" && (type.startsWith("std::vector<") || type.includes("["))) {
          const decoded = percentDecode(valRaw).trim();
          if (decoded.startsWith("[") && decoded.endsWith("]")) {
            const inner = decoded.slice(1, -1).trim();
            if (!inner) {
              val = [];
            } else {
              const elemType = type.startsWith("std::vector<")
                ? type.slice("std::vector<".length, -1)
                : type.slice(0, type.indexOf("["));
              const isNumElem = NUMERIC_TRACE_TYPES.has(elemType);
              val = inner.split(", ").map((item) => {
                if (isNumElem) {
                  const n = Number(item);
                  return Number.isFinite(n) ? n : item;
                }
                return item;
              });
            }
          } else {
            val = decoded;
          }
        } else if (
          lang === "cpp" &&
          (type === "std::string" || type === "string" || type === "char")
        ) {
          val = percentDecode(valRaw);
        } else if (NUMERIC_TRACE_TYPES.has(type)) {
          const num = Number(valRaw);
          val = Number.isFinite(num) ? num : valRaw;
        }
        locals[name] = { type, val };
      }
    }

    steps.push({
      line,
      event: "line",
      func,
      stack: [{ func, line, locals }],
      stdout: capturedOut !== null ? capturedOut : finalStdout,
    });
  }

  if (lang === "cpp" && steps.length > 0 && finalStdout) {
    // Programs that print through C stdio (printf/puts) aren't captured by the cout buffer.
    if (steps.every((s) => !s.stdout)) {
      steps[steps.length - 1].stdout = finalStdout;
    }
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

      const { steps, cleanStderr } = parseCStyleTrace(exec.stderr, exec.stdout, lang);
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
    const rawMsg = err instanceof Error ? err.message : "Visualizer execution failed.";
    const friendly =
      err instanceof Error &&
      (err.name === "AbortError" || err.name === "TimeoutError" || /aborted/i.test(rawMsg))
        ? "Execution timed out while contacting the compiler service. Please retry."
        : rawMsg;
    return NextResponse.json({ error: friendly }, { status: 502 });
  }
}
