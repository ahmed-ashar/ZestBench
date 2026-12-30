import { NextResponse } from "next/server";
import { executeCompilerCode, type CompilerFile } from "@/lib/code-executor";
import { CODE_COMPILERS } from "@/lib/compilers";

type CompileBody = {
  slug?: string;
  code?: string;
  stdin?: string;
  files?: Array<{ name?: unknown; content?: unknown }>;
};

const MAX_CODE_LEN = 65_536;
const MAX_STDIN_LEN = 16_384;
const MAX_EXTRA_FILES = 8;
const MAX_TOTAL_FILES_LEN = 65_536;
const SAFE_FILENAME_RE = /^[A-Za-z0-9_.-]{1,48}$/;
const MAX_OUTPUT_CHARS = 20_000;
const MAX_OUTPUT_LINES = 300;
const MAX_TIMEOUT_CHARS = 2_000;
const MAX_TIMEOUT_LINES = 25;

function capOutput(text: string, maxChars: number, maxLines: number): string {
  if (!text) return "";
  let clipped = text;
  let wasTruncated = false;

  const lines = clipped.split("\n");
  if (lines.length > maxLines) {
    clipped = lines.slice(0, maxLines).join("\n");
    wasTruncated = true;
  }
  if (clipped.length > maxChars) {
    clipped = clipped.slice(0, maxChars);
    wasTruncated = true;
  }
  if (!wasTruncated) return text;

  const totalKb = (text.length / 1024).toFixed(1);
  return `${clipped.trimEnd()}\n\n… [Output truncated — ${totalKb} KB total. Possible infinite loop or missing loop-exit input.]`;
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

  const extraFiles: CompilerFile[] = [];
  if (Array.isArray(body.files)) {
    if (body.files.length > MAX_EXTRA_FILES) {
      return NextResponse.json(
        { error: `Maximum ${MAX_EXTRA_FILES} extra files are allowed.` },
        { status: 400 },
      );
    }
    const seen = new Set<string>([spec.filename.toLowerCase()]);
    let totalExtraBytes = 0;
    for (const rawFile of body.files) {
      const name = typeof rawFile?.name === "string" ? rawFile.name.trim() : "";
      const content = typeof rawFile?.content === "string" ? rawFile.content : "";
      if (!SAFE_FILENAME_RE.test(name) || name.includes("..") || name.startsWith(".")) {
        return NextResponse.json({ error: `Invalid filename: "${name}"` }, { status: 400 });
      }
      if (seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      totalExtraBytes += content.length;
      if (totalExtraBytes > MAX_TOTAL_FILES_LEN) {
        return NextResponse.json({ error: "Extra files exceed maximum allowed size." }, { status: 413 });
      }
      extraFiles.push({ name, content });
    }
  }

  try {
    const result = await executeCompilerCode(spec, code, stdin, extraFiles);
    const isTimeout =
      result.exitCode === 143 ||
      result.exitCode === 137 ||
      result.exitCode === 124 ||
      /time limit/i.test(result.status);
    const charLimit = isTimeout ? MAX_TIMEOUT_CHARS : MAX_OUTPUT_CHARS;
    const lineLimit = isTimeout ? MAX_TIMEOUT_LINES : MAX_OUTPUT_LINES;

    return NextResponse.json({
      ...result,
      stdout: capOutput(result.stdout, charLimit, lineLimit),
      stderr: capOutput(result.stderr, MAX_OUTPUT_CHARS, MAX_OUTPUT_LINES),
      compileOutput: capOutput(result.compileOutput, MAX_OUTPUT_CHARS, MAX_OUTPUT_LINES),
    });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Execution service temporarily unavailable. Please retry.";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
