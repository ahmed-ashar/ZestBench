import type { CompilerSpec } from "@/lib/compilers";

export type ExecutionEngineName =
  | "Compiler Explorer"
  | "Judge0 CE"
  | "Codapi"
  | "Wandbox";

export type CompilerFile = {
  name: string;
  content: string;
};

export type ExecutionResult = {
  stdout: string;
  stderr: string;
  compileOutput: string;
  status: string;
  exitCode: number;
  timeMs?: number;
  memoryKb?: number;
  engine: ExecutionEngineName;
  updatedFiles?: CompilerFile[];
};

const MAX_CAPTURED_FILES = 8;
const MAX_CAPTURED_FILE_BYTES = 16_384;
const SAFE_CAPTURED_NAME_RE = /^[A-Za-z0-9_.-]{1,48}$/;
const IGNORED_CAPTURED_FILES = new Set([
  "compilation-result.json",
  "output.s",
  "output.o",
  "a.out",
  "__zb_fs_sync.c",
  "__zb_fs_sync.cpp",
  "__zb_fs_sync.o",
]);

const C_CPP_FILE_IO_RE =
  /\b(?:fopen|freopen|ofstream|fstream|filesystem)\b|\b(?:open|creat)\s*\(/;
const PYTHON_FILE_IO_RE =
  /\b(?:write_text|write_bytes|shutil|os\.rename|os\.replace)\b|\b(?:open|Path)\s*\(/;

const C_FS_SYNC_SOURCE = `#include <dirent.h>
#include <stdio.h>
#include <string.h>
#include <sys/stat.h>

static int __zb_skip_name(const char *n) {
    if (!n || n[0] == '.') return 1;
    if (strcmp(n, "compilation-result.json") == 0) return 1;
    if (strcmp(n, "output.s") == 0 || strcmp(n, "output.o") == 0 || strcmp(n, "a.out") == 0) return 1;
    if (strncmp(n, "__zb_fs_sync", 12) == 0) return 1;
    if (strncmp(n, "example", 7) == 0 && (n[7] == '\\0' || n[7] == '.')) return 1;
    return 0;
}

__attribute__((destructor)) static void __zb_dump_files(void) {
    DIR *d = opendir(".");
    if (!d) return;
    static const char hex[] = "0123456789abcdef";
    unsigned char buf[16385];
    struct dirent *e;
    int opened_block = 0;
    int count = 0;
    while ((e = readdir(d)) != NULL && count < 12) {
        if (__zb_skip_name(e->d_name)) continue;
        struct stat st;
        if (stat(e->d_name, &st) != 0 || !S_ISREG(st.st_mode)) continue;
        if ((st.st_mode & 0111) != 0) continue;
        if (st.st_size < 0 || st.st_size > 16384) continue;
        FILE *f = fopen(e->d_name, "rb");
        if (!f) continue;
        size_t n = fread(buf, 1, 16385, f);
        fclose(f);
        if (n > 16384) continue;
        if (n > 0 && memchr(buf, 0, n) != NULL) continue;
        if (!opened_block) {
            fputs("\\n__ZB_FS_BEGIN__\\n", stderr);
            opened_block = 1;
        }
        fprintf(stderr, "__ZB_FILE__%s|", e->d_name);
        for (size_t i = 0; i < n; i++) {
            fputc(hex[buf[i] >> 4], stderr);
            fputc(hex[buf[i] & 0x0f], stderr);
        }
        fputc('\\n', stderr);
        count++;
    }
    if (opened_block) {
        fputs("__ZB_FS_END__\\n", stderr);
        fflush(stderr);
    }
    closedir(d);
}
`;

function shouldCaptureRuntimeFiles(
  langId: string,
  code: string,
  files: CompilerFile[],
): boolean {
  if (langId === "c" || langId === "cpp") {
    if (C_CPP_FILE_IO_RE.test(code)) return true;
    return files.some(
      (f) => /\.(?:c|cpp|cc|cxx|h|hpp)$/i.test(f.name) && C_CPP_FILE_IO_RE.test(f.content),
    );
  }
  if (langId === "python") {
    if (PYTHON_FILE_IO_RE.test(code)) return true;
    return files.some((f) => /\.py$/i.test(f.name) && PYTHON_FILE_IO_RE.test(f.content));
  }
  return false;
}

function wrapPythonWithFsSync(code: string): string {
  const b64 = Buffer.from(code, "utf8").toString("base64");
  return [
    "import base64 as _zb_b, os as _zb_o, sys as _zb_s",
    "try:",
    `    exec(compile(_zb_b.b64decode("${b64}").decode("utf-8"), "main.py", "exec"), {"__name__": "__main__"})`,
    "finally:",
    "    _zb_emitted = False",
    "    _zb_count = 0",
    '    for _zb_n in sorted(_zb_o.listdir(".")):',
    '        if _zb_count >= 12 or _zb_n.startswith(".") or _zb_n in ("compilation-result.json", "output.s", "output.o", "a.out") or _zb_n == "example" or _zb_n.startswith("example.") or not _zb_o.path.isfile(_zb_n):',
    "            continue",
    "        try:",
    '            _zb_d = open(_zb_n, "rb").read(16385)',
    '            if len(_zb_d) <= 16384 and b"\\x00" not in _zb_d:',
    "                if not _zb_emitted:",
    '                    _zb_s.stderr.write("\\n__ZB_FS_BEGIN__\\n")',
    "                    _zb_emitted = True",
    '                _zb_s.stderr.write("__ZB_FILE__" + _zb_n + "|" + _zb_d.hex() + "\\n")',
    "                _zb_count += 1",
    "        except Exception:",
    "            pass",
    "    if _zb_emitted:",
    '        _zb_s.stderr.write("__ZB_FS_END__\\n")',
    "        _zb_s.stderr.flush()",
    "",
  ].join("\n");
}

function extractSyncedFiles(
  rawStderr: string,
  originalFiles: CompilerFile[],
  mainFilename: string,
): { stderr: string; updatedFiles: CompilerFile[] } {
  if (!rawStderr.includes("__ZB_FS_BEGIN__")) {
    return { stderr: rawStderr, updatedFiles: [] };
  }

  const originalByLower = new Map<string, string>();
  for (const f of originalFiles) {
    originalByLower.set(f.name.toLowerCase(), f.content);
  }
  const mainLower = mainFilename.toLowerCase();
  const captured = new Map<string, CompilerFile>();

  const cleanedStderr = rawStderr.replace(
    /\n?__ZB_FS_BEGIN__\n([\s\S]*?)__ZB_FS_END__\n?/g,
    (_full, body: string) => {
      for (const line of body.split("\n")) {
        if (!line.startsWith("__ZB_FILE__")) continue;
        const rest = line.slice("__ZB_FILE__".length);
        const sep = rest.indexOf("|");
        if (sep <= 0) continue;
        const name = rest.slice(0, sep).trim();
        const hex = rest.slice(sep + 1).trim();
        const lower = name.toLowerCase();
        if (
          !SAFE_CAPTURED_NAME_RE.test(name) ||
          name.includes("..") ||
          name.startsWith(".") ||
          IGNORED_CAPTURED_FILES.has(lower) ||
          lower === mainLower ||
          /^example(?:\.|$)/i.test(name)
        ) {
          continue;
        }
        if (
          hex.length % 2 !== 0 ||
          hex.length > MAX_CAPTURED_FILE_BYTES * 2 ||
          (hex.length > 0 && !/^[0-9a-f]+$/i.test(hex))
        ) {
          continue;
        }
        const decoded = hex.length > 0 ? Buffer.from(hex, "hex").toString("utf8") : "";
        if (originalByLower.has(lower) && originalByLower.get(lower) === decoded) {
          continue;
        }
        if (captured.size < MAX_CAPTURED_FILES || captured.has(lower)) {
          captured.set(lower, { name, content: decoded });
        }
      }
      return "";
    },
  );

  return {
    stderr: cleanedStderr,
    updatedFiles: Array.from(captured.values()),
  };
}

type ProviderId = "godbolt" | "judge0" | "codapi" | "wandbox";

/** Short-lived cooldown per provider when it times out or returns 5xx. */
const providerCooldownUntil = new Map<ProviderId, number>();
const COOLDOWN_MS = 45_000;

function isCoolingDown(id: ProviderId): boolean {
  const until = providerCooldownUntil.get(id);
  if (!until) return false;
  if (Date.now() >= until) {
    providerCooldownUntil.delete(id);
    return false;
  }
  return true;
}

function markUnhealthy(id: ProviderId) {
  providerCooldownUntil.set(id, Date.now() + COOLDOWN_MS);
}

function markHealthy(id: ProviderId) {
  providerCooldownUntil.delete(id);
}

function stripAnsi(text: string): string {
  return text.replace(/\x1B\[[0-?]*[ -/]*[@-~]/g, "");
}

function joinGodboltLines(lines?: Array<{ text?: string }> | null): string {
  if (!Array.isArray(lines) || lines.length === 0) return "";
  return stripAnsi(lines.map((l) => l?.text ?? "").join("\n"));
}

function formatProviderError(err: unknown, providerLabel: string): string {
  if (err instanceof Error) {
    if (err.name === "AbortError" || err.name === "TimeoutError" || /aborted/i.test(err.message)) {
      return `${providerLabel} timed out`;
    }
    return err.message;
  }
  return `${providerLabel} unavailable`;
}

function getGodboltExtraSourceArgs(langId: string, files: CompilerFile[]): string {
  const extByLang: Record<string, RegExp> = {
    cpp: /\.(?:cpp|cc|cxx)$/i,
    c: /\.c$/i,
    java: /\.java$/i,
    go: /\.go$/i,
    csharp: /\.cs$/i,
    kotlin: /\.kt$/i,
    swift: /\.swift$/i,
    scala: /\.scala$/i,
  };
  const re = extByLang[langId];
  if (!re) return "";
  return files
    .filter((f) => re.test(f.name))
    .map((f) => f.name)
    .join(" ");
}

async function runGodbolt(
  spec: CompilerSpec,
  code: string,
  stdin: string,
  files: CompilerFile[] = [],
): Promise<ExecutionResult> {
  const compilerId = spec.godboltCompiler;
  if (!compilerId) throw new Error("Godbolt compiler not configured");

  const captureFs = shouldCaptureRuntimeFiles(spec.id, code, files);

  // Godbolt saves Java sources as example.java, so top-level `public class Main`
  // would fail javac's filename check unless we drop the `public` modifier.
  const preparedSource =
    spec.id === "java"
      ? code.replace(/\bpublic\s+(class|interface|enum|record)\s+([A-Za-z_]\w*)/g, "$1 $2")
      : spec.id === "python" && captureFs
        ? wrapPythonWithFsSync(code)
        : code;

  const godboltFiles = files.map((f) => ({
    filename: f.name,
    contents:
      spec.id === "java" && /\.java$/i.test(f.name)
        ? f.content.replace(/\bpublic\s+(class|interface|enum|record)\s+([A-Za-z_]\w*)/g, "$1 $2")
        : f.content,
  }));

  const userArgParts: string[] = [];
  const extraUserArgs = getGodboltExtraSourceArgs(spec.id, files);
  if (extraUserArgs) userArgParts.push(extraUserArgs);

  if (captureFs && (spec.id === "c" || spec.id === "cpp")) {
    const syncFilename = spec.id === "c" ? "__zb_fs_sync.c" : "__zb_fs_sync.cpp";
    godboltFiles.push({ filename: syncFilename, contents: C_FS_SYNC_SOURCE });
    userArgParts.push(syncFilename);
  }
  const combinedUserArgs = userArgParts.join(" ");

  const started = Date.now();
  const controller = new AbortController();
  const timeoutMs =
    spec.id === "scala" || spec.id === "kotlin" || spec.id === "csharp" || spec.id === "swift"
      ? 18_000
      : 13_000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(
      `https://godbolt.org/api/compiler/${encodeURIComponent(compilerId)}/compile`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          source: preparedSource,
          ...(godboltFiles.length > 0 ? { files: godboltFiles } : {}),
          options: {
            ...(combinedUserArgs ? { userArguments: combinedUserArgs } : {}),
            compilerOptions: { executorRequest: true },
            executeParameters: { args: [], stdin },
            filters: { execute: true },
          },
        }),
        signal: controller.signal,
        cache: "no-store",
      },
    );

    if (!res.ok) {
      throw new Error(`Compiler Explorer HTTP ${res.status}`);
    }

    const rawText = await res.text();
    let data: {
      code?: number;
      didExecute?: boolean;
      timedOut?: boolean;
      execTime?: number | string;
      stdout?: Array<{ text?: string }>;
      stderr?: Array<{ text?: string }>;
      buildResult?: {
        code?: number;
        stdout?: Array<{ text?: string }>;
        stderr?: Array<{ text?: string }>;
      };
    };
    try {
      data = JSON.parse(rawText);
    } catch {
      throw new Error("Compiler Explorer returned non-JSON response (rate limited)");
    }

    const buildStdout = joinGodboltLines(data.buildResult?.stdout);
    const buildStderr = joinGodboltLines(data.buildResult?.stderr);
    const runStdout = joinGodboltLines(data.stdout);
    const runStderrRaw = joinGodboltLines(data.stderr);

    // If the compiler itself didn't execute (compile error), Compiler Explorer puts
    // diagnostics in buildResult.stderr or top-level stderr.
    const didExecute = Boolean(data.didExecute);
    const { stderr: cleanRunStderr, updatedFiles } =
      didExecute && captureFs
        ? extractSyncedFiles(runStderrRaw, files, spec.filename)
        : { stderr: runStderrRaw, updatedFiles: [] };

    const compileOutput = didExecute
      ? [buildStderr, buildStdout].filter(Boolean).join("\n")
      : [buildStderr, buildStdout, runStderrRaw].filter(Boolean).join("\n");

    const stderr = didExecute ? cleanRunStderr : "";
    const exitCode = typeof data.code === "number" ? data.code : didExecute ? 0 : 1;
    const execTimeNum =
      typeof data.execTime === "number"
        ? data.execTime
        : typeof data.execTime === "string"
          ? Number(data.execTime)
          : NaN;

    let status = "Accepted";
    if (data.timedOut || exitCode === 143 || exitCode === 137 || exitCode === 124) {
      status = data.timedOut ? "Time Limit Exceeded" : `Time Limit Exceeded (code ${exitCode})`;
    } else if (!didExecute) {
      status = "Compilation Error";
    } else if (exitCode !== 0) {
      status = `Exited with code ${exitCode}`;
    }

    return {
      stdout: runStdout,
      stderr: data.timedOut ? [stderr, "Execution timed out."].filter(Boolean).join("\n") : stderr,
      compileOutput,
      status,
      exitCode: data.timedOut ? 1 : exitCode,
      timeMs: Number.isFinite(execTimeNum) ? Math.round(execTimeNum) : Date.now() - started,
      engine: "Compiler Explorer",
      ...(updatedFiles.length > 0 ? { updatedFiles } : {}),
    };
  } finally {
    clearTimeout(timer);
  }
}

async function runJudge0(
  spec: CompilerSpec,
  code: string,
  stdin: string,
): Promise<ExecutionResult> {
  if (!spec.judge0Id) throw new Error("Judge0 language not configured");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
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

    if (!res.ok) {
      throw new Error(`Judge0 HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      stdout?: string | null;
      stderr?: string | null;
      compile_output?: string | null;
      message?: string | null;
      time?: string | null;
      memory?: number | null;
      status?: { id?: number; description?: string };
    };

    const statusId = data.status?.id ?? 0;
    const statusDesc = data.status?.description ?? "Completed";
    const timeSec = data.time ? Number(data.time) : NaN;

    return {
      stdout: data.stdout ?? "",
      stderr: [data.stderr, data.message].filter(Boolean).join("\n"),
      compileOutput: data.compile_output ?? "",
      status: statusDesc,
      exitCode: statusId === 3 ? 0 : 1,
      timeMs: Number.isFinite(timeSec) ? Math.round(timeSec * 1000) : undefined,
      memoryKb: typeof data.memory === "number" ? data.memory : undefined,
      engine: "Judge0 CE",
    };
  } finally {
    clearTimeout(timer);
  }
}

async function runCodapi(
  spec: CompilerSpec,
  code: string,
  files: CompilerFile[] = [],
): Promise<ExecutionResult> {
  if (!spec.codapiSandbox) throw new Error("Codapi sandbox not configured");
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  const fileMap: Record<string, string> = { "": code };
  for (const f of files) {
    fileMap[f.name] = f.content;
  }
  try {
    const res = await fetch("https://api.codapi.org/v1/exec", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sandbox: spec.codapiSandbox,
        command: "run",
        files: fileMap,
      }),
      signal: controller.signal,
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error(`Codapi HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      ok?: boolean;
      duration?: number;
      stdout?: string;
      stderr?: string;
    };

    const ok = Boolean(data.ok);
    const stderr = data.stderr ?? "";
    const isCompileLike =
      !ok &&
      (spec.id === "c" ||
        spec.id === "cpp" ||
        spec.id === "java" ||
        spec.id === "rust" ||
        spec.id === "go" ||
        spec.id === "typescript");

    return {
      stdout: data.stdout ?? "",
      stderr: isCompileLike ? "" : stderr,
      compileOutput: isCompileLike ? stderr : "",
      status: ok ? "Accepted" : isCompileLike ? "Compilation / Runtime Error" : "Runtime Error",
      exitCode: ok ? 0 : 1,
      timeMs: typeof data.duration === "number" ? data.duration : Date.now() - started,
      engine: "Codapi",
    };
  } finally {
    clearTimeout(timer);
  }
}

async function runWandbox(
  spec: CompilerSpec,
  code: string,
  stdin: string,
  files: CompilerFile[] = [],
): Promise<ExecutionResult> {
  if (!spec.wandboxCompiler) throw new Error("Wandbox compiler not configured");
  const started = Date.now();
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12_000);
    try {
      const res = await fetch("https://wandbox.org/api/compile.json", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          compiler: spec.wandboxCompiler,
          code,
          ...(files.length > 0
            ? { codes: files.map((f) => ({ file: f.name, code: f.content })) }
            : {}),
          stdin,
        }),
        signal: controller.signal,
        cache: "no-store",
      });

      if (!res.ok) {
        throw new Error(`Wandbox HTTP ${res.status}`);
      }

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

      const exitCode = Number(data.status ?? "0");
      const isTimeoutCode = exitCode === 143 || exitCode === 137 || exitCode === 124;
      return {
        stdout: data.program_output ?? "",
        stderr: data.program_error ?? "",
        compileOutput: [data.compiler_error, data.compiler_output].filter(Boolean).join("\n"),
        status:
          exitCode === 0
            ? "Accepted"
            : isTimeoutCode
              ? `Time Limit Exceeded (code ${exitCode})`
              : `Exited with code ${exitCode}`,
        exitCode: Number.isFinite(exitCode) ? exitCode : 1,
        timeMs: Date.now() - started,
        engine: "Wandbox",
      };
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error("Wandbox execution retry failed");
}

/**
 * Execute code across multiple free, zero-cost sandbox providers with automatic
 * fail-over and short-lived cooldowns so an upstream outage never stalls the IDE.
 */
export async function executeCompilerCode(
  spec: CompilerSpec,
  code: string,
  stdin: string,
  files: CompilerFile[] = [],
): Promise<ExecutionResult> {
  const hasStdin = stdin.trim().length > 0;
  const hasExtraFiles = files.length > 0;
  const candidates: ProviderId[] = [];

  // Prefer Compiler Explorer first (fast, reliable, full stdin + multi-file + diagnostics).
  // For Go without stdin/extra files, Codapi is faster than Godbolt's gc sandbox.
  if (spec.id === "go" && !hasStdin && !hasExtraFiles && spec.codapiSandbox) {
    candidates.push("codapi");
  }
  if (spec.godboltCompiler) {
    candidates.push("godbolt");
  }
  if (!hasStdin && spec.codapiSandbox && !candidates.includes("codapi")) {
    candidates.push("codapi");
  }
  if (hasExtraFiles && spec.wandboxCompiler) {
    candidates.push("wandbox");
  }
  if (spec.judge0Id) {
    candidates.push("judge0");
  }
  if (spec.wandboxCompiler && !candidates.includes("wandbox")) {
    candidates.push("wandbox");
  }
  // If user provided stdin, still keep Codapi as absolute last resort if all stdin-capable engines are down.
  if (hasStdin && spec.codapiSandbox && !candidates.includes("codapi")) {
    candidates.push("codapi");
  }

  // Try healthy providers first, then any cooling-down ones as last resort.
  const ordered = [
    ...candidates.filter((id) => !isCoolingDown(id)),
    ...candidates.filter((id) => isCoolingDown(id)),
  ];

  const errors: string[] = [];

  for (const id of ordered) {
    try {
      let result: ExecutionResult;
      if (id === "godbolt") {
        result = await runGodbolt(spec, code, stdin, files);
      } else if (id === "judge0") {
        result = await runJudge0(spec, code, stdin);
      } else if (id === "codapi") {
        result = await runCodapi(spec, code, files);
      } else {
        result = await runWandbox(spec, code, stdin, files);
      }
      markHealthy(id);
      return result;
    } catch (err) {
      markUnhealthy(id);
      const label =
        id === "godbolt"
          ? "Compiler Explorer"
          : id === "judge0"
            ? "Judge0 CE"
            : id === "codapi"
              ? "Codapi"
              : "Wandbox";
      errors.push(formatProviderError(err, label));
    }
  }

  const summary = errors.length > 0 ? errors.join(" · ") : "No compiler backend responded";
  throw new Error(
    `All execution backends are temporarily busy or unreachable (${summary}). Please try again in a few seconds.`,
  );
}
