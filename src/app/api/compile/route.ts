import { NextResponse } from "next/server";
import { CODE_COMPILERS } from "@/lib/compilers";

type CompileBody = {
  slug?: string;
  code?: string;
  stdin?: string;
};

type CompileResult = {
  stdout: string;
  stderr: string;
  compileOutput: string;
  status: string;
  exitCode: number;
  timeMs?: number;
  memoryKb?: number;
  engine: "Judge0 CE" | "Wandbox";
};

const MAX_CODE_LEN = 65_536;
const MAX_STDIN_LEN = 16_384;

async function runJudge0(languageId: number, code: string, stdin: string): Promise<CompileResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 16_000);
  try {
    const res = await fetch(
      "https://ce.judge0.com/submissions?base64_encoded=false&wait=true",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language_id: languageId,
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

async function runWandbox(compiler: string, code: string, stdin: string): Promise<CompileResult> {
  const started = Date.now();
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18_000);
    try {
      const res = await fetch("https://wandbox.org/api/compile.json", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          compiler,
          code,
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
      return {
        stdout: data.program_output ?? "",
        stderr: data.program_error ?? "",
        compileOutput: [data.compiler_error, data.compiler_output].filter(Boolean).join("\n"),
        status: exitCode === 0 ? "Accepted" : `Exited with code ${exitCode}`,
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

export async function POST(req: Request) {
  let body: CompileBody;
  try {
    body = (await req.json()) as CompileBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const slug = typeof body.slug === "string" ? body.slug : "";
  const code = typeof body.code === "string" ? body.code : "";
  const stdin = typeof body.stdin === "string" ? body.stdin : "";

  const spec = CODE_COMPILERS[slug];
  if (!spec) {
    return NextResponse.json({ error: "Unsupported compiler language." }, { status: 400 });
  }
  if (!code.trim()) {
    return NextResponse.json({ error: "Code cannot be empty." }, { status: 400 });
  }
  if (code.length > MAX_CODE_LEN || stdin.length > MAX_STDIN_LEN) {
    return NextResponse.json({ error: "Payload exceeds maximum allowed size." }, { status: 413 });
  }

  let primaryError = "";
  if (spec.judge0Id) {
    try {
      const result = await runJudge0(spec.judge0Id, code, stdin);
      return NextResponse.json(result);
    } catch (err) {
      primaryError = err instanceof Error ? err.message : "Primary compiler unavailable";
    }
  }

  if (spec.wandboxCompiler) {
    try {
      const fallback = await runWandbox(spec.wandboxCompiler, code, stdin);
      return NextResponse.json(fallback);
    } catch (err) {
      const fbErr = err instanceof Error ? err.message : "Fallback compiler unavailable";
      return NextResponse.json(
        { error: `Execution failed (${primaryError || fbErr}). Please retry in a moment.` },
        { status: 502 },
      );
    }
  }

  return NextResponse.json(
    { error: primaryError || "Execution service temporarily unavailable. Please retry." },
    { status: 502 },
  );
}
