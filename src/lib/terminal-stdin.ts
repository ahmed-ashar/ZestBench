import type { CompilerSpec } from "@/lib/compilers";

export type DynamicLoopSpec = {
  countLineIndex: number;
  readsPerIteration: number;
  loopPrompts: string[];
  baseLinesBefore: number;
  baseLinesAfter: number;
};

export type StdinAnalysis = {
  readsStdin: boolean;
  insideLoop: boolean;
  expectedLines: number;
  prompts: string[];
  headerPrompt?: string;
  tokenReads: boolean;
  loopStopValue?: string;
  dynamicLoop?: DynamicLoopSpec;
};

const MAX_FIXED_INTERACTIVE_LINES = 30;

const STDIN_LINE_RE =
  /\bcin\s*>>|\b(scanf|scanf_s|getline|getchar|fgets|gets|readLine|ReadLine|readln|readlnOrNull|read_line|Scan|Scanln|Scanf)\b|\bScanner\s*\(\s*System\.in\s*\)|\.\s*next(?:Line|Int|Double|Float|Long|Boolean)?\s*\(|(?:^|[^A-Za-z0-9_.])(?:input|prompt)\s*\(/;

const LINE_ORIENTED_STDIN_RE =
  /\b(getline|fgets|gets|readLine|ReadLine|readln|readlnOrNull|read_line)\b|\.\s*nextLine\s*\(|(?:^|[^A-Za-z0-9_.])(?:input|prompt)\s*\(/;
const TOKEN_ORIENTED_STDIN_RE =
  /\bcin\s*>>|\b(?:scanf|scanf_s|Scan|Scanf)\b|\.\s*next(?:Int|Double|Float|Long|Boolean)\s*\(/;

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

type LoopBoundInfo = {
  fixedCount: number | null;
  dynamicVar?: string;
};

function resolveNumericToken(token: string, constInts: Map<string, number>): number | null {
  const t = token.trim();
  if (/^-?\d+$/.test(t)) return Number(t);
  if (constInts.has(t)) return constInts.get(t)!;
  return null;
}

function parseLoopIterations(
  trimmed: string,
  constInts: Map<string, number>,
  stdinVars: Map<string, number>,
): LoopBoundInfo {
  // 1. C-style for loop: for (int i = 0; i < 5; i++) / Go: for i := 0; i < 5; i++
  const cFor = trimmed.match(
    /^for\s*\(?\s*(?:(?:const|let|var|auto|int|long|short|unsigned|signed|size_t|int32_t|int64_t)\s+)*\$?([A-Za-z_]\w*)\s*:?=\s*(-?\d+|[A-Za-z_]\w*)\s*;\s*\$?([A-Za-z_]\w*)\s*(<=|<|>=|>|!=)\s*(-?\d+|[A-Za-z_]\w*)\s*;\s*([^)]+?)\s*\)?\s*\{?$/,
  );
  if (cFor) {
    const [, initVar, startTok, condVar, op, endTok, stepExpr] = cFor;
    if (initVar === condVar) {
      const startVal = resolveNumericToken(startTok, constInts);
      const endVal = resolveNumericToken(endTok, constInts);

      // Parse step magnitude
      let step = 1;
      const stepTrim = stepExpr.trim();
      const plusEq = stepTrim.match(/\+=\s*(\d+)/);
      const minusEq = stepTrim.match(/-=\s*(\d+)/);
      const assignPlus = stepTrim.match(/=\s*\$?[A-Za-z_]\w*\s*\+\s*(\d+)/);
      const assignMinus = stepTrim.match(/=\s*\$?[A-Za-z_]\w*\s*-\s*(\d+)/);
      const isDec = /--/.test(stepTrim) || Boolean(minusEq) || Boolean(assignMinus);
      const isInc = /\+\+/.test(stepTrim) || Boolean(plusEq) || Boolean(assignPlus);

      if (plusEq) step = Number(plusEq[1]);
      else if (minusEq) step = Number(minusEq[1]);
      else if (assignPlus) step = Number(assignPlus[1]);
      else if (assignMinus) step = Number(assignMinus[1]);

      if (step > 0 && startVal !== null) {
        if (endVal !== null) {
          let count = 0;
          if ((op === "<" || op === "!=") && isInc && endVal > startVal) {
            count = Math.ceil((endVal - startVal) / step);
          } else if (op === "<=" && isInc && endVal >= startVal) {
            count = Math.floor((endVal - startVal) / step) + 1;
          } else if ((op === ">" || op === "!=") && isDec && startVal > endVal) {
            count = Math.ceil((startVal - endVal) / step);
          } else if (op === ">=" && isDec && startVal >= endVal) {
            count = Math.floor((startVal - endVal) / step) + 1;
          }
          if (count > 0 && count <= MAX_FIXED_INTERACTIVE_LINES) {
            return { fixedCount: count };
          }
          return { fixedCount: null };
        }
        // Dynamic bound from a previously-read stdin variable: e.g. for (int i = 0; i < n; i++)
        const endIdent = endTok.trim();
        if (
          stdinVars.has(endIdent) &&
          isInc &&
          step === 1 &&
          ((startVal === 0 && op === "<") || (startVal === 1 && op === "<="))
        ) {
          return { fixedCount: null, dynamicVar: endIdent };
        }
      }
    }
  }

  // 2. Python: for i in range(5): / range(1, 6): / range(0, 10, 2): / range(n):
  const pyRange = trimmed.match(
    /^for\s+[A-Za-z_]\w*\s+in\s+range\s*\(\s*([^)]+)\s*\)\s*:$/,
  );
  if (pyRange) {
    const args = pyRange[1].split(",").map((s) => s.trim());
    if (args.length === 1) {
      const n = resolveNumericToken(args[0], constInts);
      if (n !== null && n > 0 && n <= MAX_FIXED_INTERACTIVE_LINES) return { fixedCount: n };
      if (stdinVars.has(args[0])) return { fixedCount: null, dynamicVar: args[0] };
    } else if (args.length === 2 || args.length === 3) {
      const start = resolveNumericToken(args[0], constInts);
      const stop = resolveNumericToken(args[1], constInts);
      const step = args.length === 3 ? resolveNumericToken(args[2], constInts) : 1;
      if (start !== null && stop !== null && step !== null && step !== 0) {
        const count =
          step > 0
            ? stop > start
              ? Math.ceil((stop - start) / step)
              : 0
            : start > stop
              ? Math.ceil((start - stop) / Math.abs(step))
              : 0;
        if (count > 0 && count <= MAX_FIXED_INTERACTIVE_LINES) return { fixedCount: count };
      }
    }
  }

  // 3. Rust / Swift / Kotlin ranges: `for i in 0..5 {`, `for i in 1..=5 {`, `for i in 1...5 {`, `for (i in 0 until 5)`
  const rangeLoop = trimmed.match(
    /^for\s*\(?\s*[A-Za-z_]\w*\s+in\s+(-?\d+|[A-Za-z_]\w*)\s*(\.\.=|\.\.\.|\.\.<|\.\.|\buntil\b)\s*(-?\d+|[A-Za-z_]\w*)\s*\)?\s*\{?$/,
  );
  if (rangeLoop) {
    const [, startTok, rangeOp, endTok] = rangeLoop;
    const start = resolveNumericToken(startTok, constInts);
    const end = resolveNumericToken(endTok, constInts);
    const inclusive = rangeOp === "..=" || rangeOp === "..." || (rangeOp === ".." && trimmed.startsWith("for ("));
    if (start !== null && end !== null) {
      const count = inclusive ? end - start + 1 : end - start;
      if (count > 0 && count <= MAX_FIXED_INTERACTIVE_LINES) return { fixedCount: count };
    } else if (
      start === 0 &&
      !inclusive &&
      stdinVars.has(endTok.trim())
    ) {
      return { fixedCount: null, dynamicVar: endTok.trim() };
    }
  }

  // 4. Ruby: `5.times do`
  const rubyTimes = trimmed.match(/^(\d+|[A-Za-z_]\w*)\.times\b/);
  if (rubyTimes) {
    const n = resolveNumericToken(rubyTimes[1], constInts);
    if (n !== null && n > 0 && n <= MAX_FIXED_INTERACTIVE_LINES) return { fixedCount: n };
    if (stdinVars.has(rubyTimes[1])) return { fixedCount: null, dynamicVar: rubyTimes[1] };
  }

  return { fixedCount: null };
}

type ActiveLoopFrame = {
  kind: "brace" | "indent" | "single";
  threshold: number;
  fixedCount: number | null;
  dynamicVar?: string;
  bodyPrompts: string[];
};

/**
 * Inspect source code to see whether it reads from stdin, estimate how many
 * interactive input lines it expects, and extract nearby prompt strings.
 */
export function analyzeStdinNeeds(source: string): StdinAnalysis {
  const cleaned = stripCommentsPreserveLines(source);
  const lines = cleaned.split("\n");

  let readCount = 0;
  let insideUnboundedLoop = false;
  let hasTokenRead = false;
  let hasLineRead = false;
  let headerPrompt: string | undefined;
  let braceDepth = 0;
  const loopStack: ActiveLoopFrame[] = [];
  let pendingBraceLoop: LoopBoundInfo | null = null;

  // Track simple constant integer declarations (e.g. `const int N = 5;`, `#define N 5`, `int n = 5;`)
  const constInts = new Map<string, number>();
  // Track variables populated via stdin outside loops (e.g. `cin >> n;`) -> line index
  const stdinVars = new Map<string, number>();

  const expandedPrompts: string[] = [];
  const rawPrompts: string[] = [];
  const loopInputVars: string[] = [];

  // Track single dynamic loop (e.g., `cin >> n;` followed by `for (int i = 0; i < n; i++) { cin >> x; }`)
  let dynamicLoopVar: string | null = null;
  let dynamicLoopReads = 0;
  const dynamicLoopPrompts: string[] = [];
  let dynamicLoopBaseBefore = 0;
  let dynamicLoopBaseAfter = 0;
  let dynamicLoopDisqualified = false;

  const popLoopFrame = () => {
    const frame = loopStack.pop();
    if (!frame || frame.bodyPrompts.length === 0) return;
    if (frame.fixedCount !== null) {
      const total = frame.bodyPrompts.length * frame.fixedCount;
      const target =
        loopStack.length > 0 ? loopStack[loopStack.length - 1].bodyPrompts : expandedPrompts;
      if (target.length + total <= MAX_FIXED_INTERACTIVE_LINES) {
        for (let r = 0; r < frame.fixedCount; r++) {
          target.push(...frame.bodyPrompts);
        }
      } else {
        insideUnboundedLoop = true;
        dynamicLoopDisqualified = true;
      }
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trim();
    if (!trimmed) continue;

    const indent = raw.length - raw.trimStart().length;

    // Pop indent-based loops when indentation returns to or below loop header
    while (
      loopStack.length > 0 &&
      loopStack[loopStack.length - 1].kind === "indent" &&
      indent <= loopStack[loopStack.length - 1].threshold
    ) {
      popLoopFrame();
    }

    // Handle Allman-style `{` on the line after `do`, `while (...)`, or `for (...)`
    if (pendingBraceLoop) {
      const info = pendingBraceLoop;
      pendingBraceLoop = null;
      if (trimmed.startsWith("{")) {
        loopStack.push({
          kind: "brace",
          threshold: braceDepth,
          fixedCount: info.fixedCount,
          dynamicVar: info.dynamicVar,
          bodyPrompts: [],
        });
      } else {
        loopStack.push({
          kind: "single",
          threshold: 0,
          fixedCount: info.fixedCount,
          dynamicVar: info.dynamicVar,
          bodyPrompts: [],
        });
      }
    }

    // Record simple integer constant definitions before loop headers
    const defineMatch = trimmed.match(/^#define\s+([A-Za-z_]\w*)\s+(-?\d+)\b/);
    if (defineMatch) {
      constInts.set(defineMatch[1], Number(defineMatch[2]));
    } else if (!STDIN_LINE_RE.test(trimmed)) {
      const intDecl = trimmed.match(
        /^(?:(?:static|final|constexpr|const|let|var|auto|int|long|short|size_t)\s+)*([A-Za-z_]\w*)\s*=\s*(-?\d+)\s*;?$/,
      );
      if (intDecl) {
        constInts.set(intDecl[1], Number(intDecl[2]));
      }
    }

    // Match for/while/do/loop/until/repeat headers (but NOT `} while (...);` closing a do-while)
    const isDoWhileCloser = /^\}\s*while\b/.test(trimmed);
    const isRubyTimes = /^(?:\d+|[A-Za-z_]\w*)\.times\b/.test(trimmed);
    const isLoopHeader =
      !isDoWhileCloser && (/^(?:for|while|do|loop|until|repeat)\b/.test(trimmed) || isRubyTimes);
    const opens = (trimmed.match(/\{/g) ?? []).length;
    const closes = (trimmed.match(/\}/g) ?? []).length;

    if (isLoopHeader) {
      const bound = parseLoopIterations(trimmed, constInts, stdinVars);
      if (opens > 0) {
        loopStack.push({
          kind: "brace",
          threshold: braceDepth,
          fixedCount: bound.fixedCount,
          dynamicVar: bound.dynamicVar,
          bodyPrompts: [],
        });
      } else if (trimmed.endsWith(":") || /\bdo\s*$/.test(trimmed)) {
        if (/^do\s*$/.test(trimmed)) {
          pendingBraceLoop = bound;
        } else {
          loopStack.push({
            kind: "indent",
            threshold: indent,
            fixedCount: bound.fixedCount,
            dynamicVar: bound.dynamicVar,
            bodyPrompts: [],
          });
        }
      } else if (!trimmed.endsWith(";")) {
        pendingBraceLoop = bound;
      }
    }

    braceDepth += opens - closes;
    while (
      loopStack.length > 0 &&
      loopStack[loopStack.length - 1].kind === "brace" &&
      braceDepth <= loopStack[loopStack.length - 1].threshold
    ) {
      popLoopFrame();
    }

    // Avoid false positive on Scanner declaration itself if `.next*()` also exists later
    const isScannerInitOnly =
      /\bScanner\s*\(\s*System\.in\s*\)/.test(trimmed) &&
      !/\.\s*next(?:Line|Int|Double|Float|Long|Boolean)?\s*\(/.test(trimmed);

    if (STDIN_LINE_RE.test(trimmed) && !isScannerInitOnly) {
      readCount++;
      if (TOKEN_ORIENTED_STDIN_RE.test(trimmed)) hasTokenRead = true;
      if (LINE_ORIENTED_STDIN_RE.test(trimmed)) hasLineRead = true;

      const inlinePrompt =
        extractPromptFromLine(trimmed) ||
        (i > 0 ? extractPromptFromLine(lines[i - 1].trim()) : null) ||
        (i > 1 && !lines[i - 1].trim() ? extractPromptFromLine(lines[i - 2].trim()) : null) ||
        "";
      rawPrompts.push(inlinePrompt);

      // If this is the first stdin read and sits inside a loop, look right before the loop header for a banner prompt (e.g. `cout << "Enter 6 prices: ";` or `cout << "Enter scores for 5 students:";`)
      if (readCount === 1 && (loopStack.length > 0 || isLoopHeader)) {
        let sawLoopHeader = isLoopHeader;
        for (let k = i - 1; k >= Math.max(0, i - 5); k--) {
          const prevTrim = lines[k].trim();
          if (!prevTrim || prevTrim === "{") continue;
          if (/^(?:for|while|do|loop|until|repeat)\b/.test(prevTrim)) {
            sawLoopHeader = true;
            continue;
          }
          if (!sawLoopHeader) continue;
          const preBanner = extractPromptFromLine(prevTrim);
          if (preBanner && preBanner !== inlinePrompt) headerPrompt = preBanner;
          break;
        }
      }

      const inputVar = extractSingleInputVar(trimmed);
      if (inputVar) {
        constInts.delete(inputVar);
      }

      const inAnyLoop = loopStack.length > 0 || isLoopHeader;
      if (!inAnyLoop) {
        if (inputVar && !stdinVars.has(inputVar)) {
          stdinVars.set(inputVar, expandedPrompts.length);
        }
        expandedPrompts.push(inlinePrompt);
        if (dynamicLoopVar !== null) {
          dynamicLoopBaseAfter++;
        }
      } else {
        if (inputVar) loopInputVars.push(inputVar);

        const allFixed =
          loopStack.length > 0 && loopStack.every((frame) => frame.fixedCount !== null);
        if (allFixed) {
          loopStack[loopStack.length - 1].bodyPrompts.push(inlinePrompt);
        } else if (
          loopStack.length === 1 &&
          loopStack[0].dynamicVar &&
          !dynamicLoopDisqualified &&
          (dynamicLoopVar === null || dynamicLoopVar === loopStack[0].dynamicVar)
        ) {
          if (dynamicLoopVar === null) {
            dynamicLoopVar = loopStack[0].dynamicVar;
            dynamicLoopBaseBefore = expandedPrompts.length;
          }
          dynamicLoopReads++;
          dynamicLoopPrompts.push(inlinePrompt);
          insideUnboundedLoop = true;
        } else {
          insideUnboundedLoop = true;
          dynamicLoopDisqualified = true;
        }
      }
    }

    // Pop single-statement loop body after processing its single statement line
    while (loopStack.length > 0 && loopStack[loopStack.length - 1].kind === "single") {
      popLoopFrame();
    }
  }

  // Flush any unclosed indent loops at EOF (e.g. Python `for i in range(5):` at end of file)
  while (loopStack.length > 0) {
    popLoopFrame();
  }

  // Fallback if Java uses Scanner(System.in) without matched `.next` call
  const hasScannerOnly = readCount === 0 && /\bScanner\s*\(\s*System\.in\s*\)/.test(cleaned);
  const readsStdin = readCount > 0 || hasScannerOnly;

  const loopStopValue =
    insideUnboundedLoop && readCount === 1 && loopInputVars.length === 1
      ? detectLoopStopValue(cleaned, loopInputVars[0])
      : undefined;

  const dynamicLoop: DynamicLoopSpec | undefined =
    !dynamicLoopDisqualified &&
    dynamicLoopVar !== null &&
    stdinVars.has(dynamicLoopVar) &&
    dynamicLoopReads > 0
      ? {
          countLineIndex: stdinVars.get(dynamicLoopVar)!,
          readsPerIteration: dynamicLoopReads,
          loopPrompts: dynamicLoopPrompts,
          baseLinesBefore: dynamicLoopBaseBefore,
          baseLinesAfter: dynamicLoopBaseAfter,
        }
      : undefined;

  const finalPrompts = insideUnboundedLoop ? rawPrompts : expandedPrompts;
  const expectedLines = readsStdin
    ? insideUnboundedLoop
      ? Math.max(1, Math.min(readCount || 1, 8))
      : Math.max(1, Math.min(expandedPrompts.length || readCount || 1, MAX_FIXED_INTERACTIVE_LINES))
    : 0;

  return {
    readsStdin,
    insideLoop: insideUnboundedLoop,
    expectedLines,
    prompts: finalPrompts,
    headerPrompt,
    tokenReads: hasTokenRead && !hasLineRead,
    loopStopValue,
    dynamicLoop,
  };
}

function buildPromptPattern(promptText: string): RegExp | null {
  const base = promptText.replace(/:\s*$/, "").trim();
  if (base.length < 2) return null;
  const escaped = base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // Match the prompt text, optional dynamic index like ` 1` (from `cout << "Student " << i+1 << ": "`), optional `:`, and trailing spaces/newline
  return new RegExp(`${escaped}(?:\\s+\\d+)?\\s*:?[ \\t]*(?:\\r?\\n)?`);
}

/**
 * Remove leading prompts from program stdout that were already shown line-by-line
 * during interactive terminal input, so stdout only displays the remaining program output.
 */
export function stripShownPromptsFromStdout(stdout: string, shownPrompts: string[]): string {
  if (!stdout || shownPrompts.length === 0) return stdout;
  let remaining = stdout;

  for (const rawPrompt of shownPrompts) {
    const pattern = buildPromptPattern(rawPrompt);
    if (!pattern) continue;
    const anchored = new RegExp(`^[ \\t]*${pattern.source}`);
    const match = remaining.match(anchored);
    if (!match) break;
    remaining = remaining.slice(match[0].length);
  }

  return remaining;
}

export type InterleavedChunk = {
  kind: "out" | "in";
  text: string;
};

/**
 * Interleave user stdin values right after their corresponding output prompts so
 * batch runs (e.g. Output + Stdin mode) display line-by-line like a real terminal
 * instead of clumping all prompts together.
 */
export function interleaveStdoutWithStdin(
  stdout: string,
  stdin: string,
  prompts: string[],
  tokenReads: boolean,
): InterleavedChunk[] | null {
  if (!stdout || !stdin.trim()) return null;
  const nonEmptyPrompts = prompts.filter((p) => p.replace(/:\s*$/, "").trim().length >= 2);
  if (nonEmptyPrompts.length === 0) return null;

  const rawLines = stdin.replace(/\r\n/g, "\n").replace(/\n$/, "").split("\n");
  const values =
    tokenReads && rawLines.length < prompts.length
      ? stdin.trim().split(/\s+/).filter(Boolean)
      : rawLines;
  if (values.length === 0) return null;

  const chunks: InterleavedChunk[] = [];
  let cursor = 0;
  let matchedAny = false;

  const limit = Math.min(values.length, Math.max(prompts.length, values.length));
  for (let i = 0; i < limit; i++) {
    const promptText = prompts[i] ?? prompts[prompts.length - 1] ?? "";
    const pattern = buildPromptPattern(promptText);
    if (!pattern) break;

    const slice = stdout.slice(cursor);
    const match = slice.match(pattern);
    if (!match || match.index === undefined) break;

    matchedAny = true;
    const beforeAndPrompt = slice.slice(0, match.index + match[0].length);
    const cleanPromptPart = beforeAndPrompt.replace(/[ \t]*\r?\n$/, "");
    const spacer = cleanPromptPart.endsWith(" ") ? "" : " ";
    chunks.push({ kind: "out", text: `${cleanPromptPart}${spacer}` });
    chunks.push({ kind: "in", text: `${values[i]}\n` });
    cursor += match.index + match[0].length;
  }

  if (!matchedAny) return null;

  const tail = stdout.slice(cursor);
  if (tail) {
    chunks.push({ kind: "out", text: tail });
  }
  return chunks;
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
