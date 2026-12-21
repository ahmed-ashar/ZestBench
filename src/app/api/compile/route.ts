import { NextResponse } from "next/server";
import { executeCompilerCode } from "@/lib/code-executor";
import { CODE_COMPILERS } from "@/lib/compilers";

type CompileBody = {
  slug?: string;
  code?: string;
  stdin?: string;
};

const MAX_CODE_LEN = 65_536;
const MAX_STDIN_LEN = 16_384;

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

  try {
    const result = await executeCompilerCode(spec, code, stdin);
    return NextResponse.json(result);
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Execution service temporarily unavailable. Please retry.";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
