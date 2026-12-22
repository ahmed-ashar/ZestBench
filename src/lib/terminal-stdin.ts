import type { CompilerSpec } from "@/lib/compilers";

export type StdinAnalysis = {
  readsStdin: boolean;
  insideLoop: boolean;
  expectedLines: number;
  prompts: string[];
  loopStopValue?: string;
};

const STDIN_LINE_RE =
  /\bcin\s*>>|\b(scanf|scanf_s|getline|getchar|fgets|gets|readLine|ReadLine|readln|readlnOrNull|read_line|Scan|Scanln|Scanf)\b|\bScanner\s*\(\s*System\.in\s*\)|\.\s*next(?:Line|Int|Double|Float|Long|Boolean)?\s*\(|(?:^|[^A-Za-z0-9_.])(?:input|prompt)\s*\(/;

function stripCommentsPreserveLines(source: string): string {
  // Replace block comments with equivalent newlines so line indices stay intact
  const withoutBlocks = source.replace(/\/\*[\s\S]*?\*\//g, (m) =>
    m.replace(/[^\n]/g, " "),
  );
  // Strip single-line // comments (ignore :// URLs) and Python/Ruby # comments
  return withoutBlocks
    .split("\n")
    .map((line) => {
      const trimmed = line.trimStart();
      if (trimmed.startsWith("#include") || trimmed.startsWith("#define") || trimmed.startsWith("#pragma")) {
        return line;
      }
      if (trimmed.startsWith("#") || trimmed.startsWith("//")) return "";
      return line.replace(/(^|[^:])\/\/[^\n]*/g, "$1");
    })
    .join("\n");
}

function extractPromptFromLine(line: string): string | null {
  // Python input("Enter name: ") or JS prompt("...")
  const direct = line.match(/(?:input|prompt)\s*\(\s*(["'`])((?:\\.|(?!\1).){1,80})\1/);
  if (direct?.[2]) return direct[2].replace(/\\n/g, "").trim();

  // C++ cout << "Enter ..."; / C printf("Enter ..."); / Java System.out.print("...") / C# Console.Write("...") / Go fmt.Print("...") / Rust print!("...") / Ruby print "..." / PHP echo "..."
  const printLike = line.match(
    /(?:cout\s*<<|printf\s*\(|puts\s*\(|System\.out\.print(?:ln)?\s*\(|Console\.Write(?:Line)?\s*\(|fmt\.Print(?:ln|f)?\s*\(|print(?:ln)?!?\s*\(|echo\s+|puts\s+)[^;\n]*?(["'])((?:\\.|(?!\1).){1,80})\1/,
  );
  if (printLike?.[2]) {
    const clean = printLike[2].replace(/\\n|\\r|\\t/g, " ").replace(/%[sdifluc]/g, "").trim();
    if (clean.length >= 2) return clean;
  }
  return null;
}

function extractSingleInputVar(line: string): string | null {
  // C++: cin >> a; (ensure single extraction, not cin >> a >> b)
  const cppMatches = [...line.matchAll(/>>\s*([A-Za-z_]\w*)/g)];
  if (/\bcin\s*>>/.test(line) && cppMatches.length === 1) {
    return cppMatches[0][1];
  }
  // C: scanf("%d", &a)
  const cMatches = [...line.matchAll(/&\s*([A-Za-z_]\w*)/g)];
  if (/\bscanf(?:_s)?\s*\(/.test(line) && cMatches.length === 1) {
    return cMatches[0][1];
  }
  // Python / Java / C# / JS assignment: a = int(input(...)) or a = sc.nextInt()
  const assignMatch = line.match(/^\s*(?:(?:int|long|double|float|string|String|var|let|const|auto)\s+)?([A-Za-z_]\w*)\s*=/);
  if (assignMatch?.[1]) {
    return assignMatch[1];
  }
  return null;
}

function detectLoopStopValue(cleanedSource: string, inputVar: string | null): string | undefined {
  if (!inputVar) return undefined;
  const escapedVar = inputVar.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  // Match `while (a != 0)` / `while (0 != a)` / `while a != 0:` / `if (a == 0) break` / `if a == "quit": break`
  const patterns = [
    new RegExp(
      `\\bwhile\\s*\\(?\\s*${escapedVar}\\s*(?:!=|!==)\\s*(-?\\d+(?:\\.\\d+)?|'(?:[^'\\\\]|\\\\.)'|"(?:[^"\\\\]|\\\\.)")\\s*\\)?`,
    ),
    new RegExp(
      `\\bwhile\\s*\\(?\\s*(-?\\d+(?:\\.\\d+)?|'(?:[^'\\\\]|\\\\.)'|"(?:[^"\\\\]|\\\\.)")\\s*(?:!=|!==)\\s*${escapedVar}\\s*\\)?`,
    ),
    new RegExp(
      `\\bif\\s*\\(?\\s*${escapedVar}\\s*(?:==|===)\\s*(-?\\d+(?:\\.\\d+)?|'(?:[^'\\\\]|\\\\.)'|"(?:[^"\\\\]|\\\\.)")\\s*\\)?\\s*(?:\\{\\s*)?:?\\s*\\bbreak\\b`,
    ),
  ];

  for (const re of patterns) {
    const match = cleanedSource.match(re);
    if (match?.[1]) {
      const raw = match[1].trim();
      if (
        (raw.startsWith("'") && raw.endsWith("'")) ||
        (raw.startsWith('"') && raw.endsWith('"'))
      ) {
        return raw.slice(1, -1);
      }
      return raw;
    }
  }
  return undefined;
}

/**
 * Inspect source code to see whether it reads from stdin, estimate how many
 * interactive input lines it expects, and extract nearby prompt strings.
 */
export function analyzeStdinNeeds(source: string): StdinAnalysis {
  const cleaned = stripCommentsPreserveLines(source);
  const lines = cleaned.split("\n");

  let readCount = 0;
  let insideLoop = false;
  let loopDepth = 0;
  let braceDepth = 0;
  const loopBraceThresholds: number[] = [];
  let pendingIndentLoop: number | null = null;
  let pendingBraceLoop = false;
  let singleLineLoopNext = false;
  const prompts: string[] = [];
  const loopInputVars: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trim();
    if (!trimmed) continue;

    const indent = raw.length - raw.trimStart().length;
    if (pendingIndentLoop !== null && indent <= pendingIndentLoop) {
      pendingIndentLoop = null;
    }

    // Handle Allman-style `{` on the line after `do`, `while (...)`, or `for (...)`
    if (pendingBraceLoop) {
      if (trimmed.startsWith("{")) {
        loopBraceThresholds.push(braceDepth);
        pendingBraceLoop = false;
      } else {
        // Single-statement loop body without braces
        singleLineLoopNext = true;
        pendingBraceLoop = false;
      }
    }

    // Match for/while/do/loop/until/repeat headers (but NOT `} while (...);` closing a do-while)
    const isDoWhileCloser = /^\}\s*while\b/.test(trimmed);
    const isLoopHeader =
      !isDoWhileCloser && /^(?:for|while|do|loop|until|repeat)\b/.test(trimmed);
    const opens = (trimmed.match(/\{/g) ?? []).length;
    const closes = (trimmed.match(/\}/g) ?? []).length;

    if (isLoopHeader) {
      if (opens > 0) {
        loopBraceThresholds.push(braceDepth);
      } else if (trimmed.endsWith(":") || /\bdo\s*$/.test(trimmed)) {
        // `do` alone on a line in C/C++/Java vs Ruby/Bash `... do`
        if (/^do\s*$/.test(trimmed)) {
          pendingBraceLoop = true;
        } else {
          pendingIndentLoop = indent;
        }
      } else if (!trimmed.endsWith(";")) {
        // Brace on next line (Allman style) or single-statement loop body
        pendingBraceLoop = true;
      }
    }

    braceDepth += opens - closes;
    while (
      loopBraceThresholds.length > 0 &&
      braceDepth <= loopBraceThresholds[loopBraceThresholds.length - 1]
    ) {
      loopBraceThresholds.pop();
    }
    loopDepth =
      loopBraceThresholds.length +
      (pendingIndentLoop !== null ? 1 : 0) +
      (singleLineLoopNext ? 1 : 0);

    // Avoid false positive on Scanner declaration itself if `.next*()` also exists later
    const isScannerInitOnly =
      /\bScanner\s*\(\s*System\.in\s*\)/.test(trimmed) &&
      !/\.\s*next(?:Line|Int|Double|Float|Long|Boolean)?\s*\(/.test(trimmed);

    if (STDIN_LINE_RE.test(trimmed) && !isScannerInitOnly) {
      readCount++;
      if (loopDepth > 0 || isLoopHeader) {
        insideLoop = true;
        const v = extractSingleInputVar(trimmed);
        if (v) loopInputVars.push(v);
      }

      const inlinePrompt =
        extractPromptFromLine(trimmed) ||
        (i > 0 ? extractPromptFromLine(lines[i - 1].trim()) : null) ||
        (i > 1 && !lines[i - 1].trim() ? extractPromptFromLine(lines[i - 2].trim()) : null);

      prompts.push(inlinePrompt || "");
    }

    if (singleLineLoopNext) {
      singleLineLoopNext = false;
    }
  }

  // Fallback if Java uses Scanner(System.in) without matched `.next` call
  const hasScannerOnly = readCount === 0 && /\bScanner\s*\(\s*System\.in\s*\)/.test(cleaned);
  const readsStdin = readCount > 0 || hasScannerOnly;

  const loopStopValue =
    insideLoop && readCount === 1 && loopInputVars.length === 1
      ? detectLoopStopValue(cleaned, loopInputVars[0])
      : undefined;

  return {
    readsStdin,
    insideLoop,
    expectedLines: readsStdin ? Math.max(1, Math.min(readCount || 1, 8)) : 0,
    prompts,
    loopStopValue,
  };
}

export function getShellCommand(spec: CompilerSpec, jsRuntime: "browser" | "node" = "browser"): string {
  switch (spec.id) {
    case "python":
      return `python3 ${spec.filename}`;
    case "javascript":
      return jsRuntime === "browser" ? `sandbox ${spec.filename}` : `node ${spec.filename}`;
    case "typescript":
      return `tsx ${spec.filename}`;
    case "c":
      return `gcc ${spec.filename} -o main && ./main`;
    case "cpp":
      return `g++ -std=c++20 ${spec.filename} -o main && ./main`;
    case "java":
      return `javac ${spec.filename} && java Main`;
    case "csharp":
      return `dotnet run ${spec.filename}`;
    case "php":
      return `php ${spec.filename}`;
    case "go":
      return `go run ${spec.filename}`;
    case "rust":
      return `rustc ${spec.filename} -o main && ./main`;
    case "swift":
      return `swift ${spec.filename}`;
    case "kotlin":
      return `kotlinc ${spec.filename} -include-runtime -d main.jar && java -jar main.jar`;
    case "ruby":
      return `ruby ${spec.filename}`;
    case "r":
      return `Rscript ${spec.filename}`;
    case "scala":
      return `scala ${spec.filename}`;
    case "dart":
      return `dart run ${spec.filename}`;
    default:
      return `./run ${spec.filename}`;
  }
}
