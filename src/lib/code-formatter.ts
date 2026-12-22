/**
 * Lightweight, zero-dependency, string-and-comment-safe code formatter for
 * ZestBench Online Compilers (C, C++, Java, C#, JS, TS, Go, Rust, Swift,
 * Kotlin, Scala, Dart, PHP, R, Python, Ruby).
 */

type Segment = { kind: "code" | "raw"; text: string };

/** Split a single line into code segments vs protected strings/chars/comments. */
function splitLineSegments(line: string, inBlockComment: boolean): {
  segments: Segment[];
  endsInBlockComment: boolean;
} {
  const segments: Segment[] = [];
  let i = 0;
  let block = inBlockComment;
  let codeBuf = "";

  const flushCode = () => {
    if (codeBuf) {
      segments.push({ kind: "code", text: codeBuf });
      codeBuf = "";
    }
  };

  while (i < line.length) {
    if (block) {
      const end = line.indexOf("*/", i);
      if (end === -1) {
        segments.push({ kind: "raw", text: line.slice(i) });
        return { segments, endsInBlockComment: true };
      }
      segments.push({ kind: "raw", text: line.slice(i, end + 2) });
      i = end + 2;
      block = false;
      continue;
    }

    const ch = line[i];
    const next = line[i + 1];

    // Single-line comment //
    if (ch === "/" && next === "/") {
      flushCode();
      segments.push({ kind: "raw", text: line.slice(i) });
      return { segments, endsInBlockComment: false };
    }

    // Block comment /*
    if (ch === "/" && next === "*") {
      flushCode();
      const end = line.indexOf("*/", i + 2);
      if (end === -1) {
        segments.push({ kind: "raw", text: line.slice(i) });
        return { segments, endsInBlockComment: true };
      }
      segments.push({ kind: "raw", text: line.slice(i, end + 2) });
      i = end + 2;
      continue;
    }

    // String / char / template literal
    if (ch === '"' || ch === "'" || ch === "`") {
      flushCode();
      const start = i;
      i++;
      while (i < line.length) {
        if (line[i] === "\\") {
          i += 2;
          continue;
        }
        if (line[i] === ch) {
          i++;
          break;
        }
        i++;
      }
      segments.push({ kind: "raw", text: line.slice(start, i) });
      continue;
    }

    codeBuf += ch;
    i++;
  }

  flushCode();
  return { segments, endsInBlockComment: block };
}

function formatCodeSegment(seg: string, langId: string): string {
  let s = seg;

  // Collapse runs of internal spaces (keep leading/trailing single space if adjacent to raw segment)
  const leadingSpace = /^\s/.test(s);
  const trailingSpace = /\s$/.test(s);
  s = s.trim().replace(/[ \t]{2,}/g, " ");
  if (!s) return leadingSpace || trailingSpace ? " " : "";

  // Keyword spacing: for(, if(, while(, switch(, catch(
  s = s.replace(/\b(for|if|while|switch|catch)\s*\(/g, "$1 (");
  // Brace spacing: ){ -> ) {, else{ -> else {, do{ -> do {, }else -> } else
  s = s.replace(/\)\s*\{/g, ") {");
  s = s.replace(/\b(else|do|try|finally)\s*\{/g, "$1 {");
  s = s.replace(/\}\s*else\b/g, "} else");
  s = s.replace(/\}\s*while\b/g, "} while");
  s = s.replace(/\}\s*catch\b/g, "} catch");

  // Comma spacing: a,b -> a, b
  s = s.replace(/,\s*(?=\S)/g, ", ");

  // Semicolon spacing inside for(...) headers: for (int i=0;i<6;i++)
  s = s.replace(/;\s*(?=\S)/g, "; ");

  // C/C++ stream operators << and >> (avoid breaking templates like vector<int>)
  if (langId === "cpp") {
    s = s.replace(/\s*<<\s*/g, " << ");
    if (/\b(?:std::)?cin\b/.test(s) || /^>>/.test(s)) {
      s = s.replace(/\s*>>\s*/g, " >> ");
    }
  }

  // Compound assignment & comparison operators (protect =>, ->, ::, ++, --, &&, ||)
  s = s.replace(/\s*(===|!==|==|!=|<=|>=|\+=|-=|\*=|\/=|%=|:=|&&|\|\|)\s*/g, " $1 ");
  // Single `=` (not part of ==, !=, <=, >=, +=, -=, *=, /=, %=, :=, =>)
  s = s.replace(/(?<![=!<>+\-*/%:])=(?![=>])/g, " = ");

  // Binary `<` and `>` inside conditions/loops (avoid C++ template angle brackets like vector<int> or map<string, int>)
  const looksLikeTemplate =
    /\b(?:vector|map|unordered_map|set|unordered_set|pair|tuple|array|list|queue|stack|deque|shared_ptr|unique_ptr|optional|variant|ArrayList|HashMap|List|Map|Set|Option|Result|Vec|Box|HashSet|BTreeMap|Record|Promise|Array)\s*</.test(
      s,
    ) || /<\s*(?:int|long|short|double|float|char|bool|string|std::string|size_t|T|K|V|String|Integer)\s*[,>]/.test(s);

  if (!looksLikeTemplate) {
    // Space `<` and `>` when surrounded by operands (not `<<`, `>>`, `<=`, `>=`, `->`, `=>`)
    s = s.replace(/([A-Za-z0-9_)\]])\s*(?<!<)<(?![<=])\s*([A-Za-z0-9_(\-])/g, "$1 < $2");
    s = s.replace(/([A-Za-z0-9_)\]])\s*(?<![->=])>(?![>=])\s*([A-Za-z0-9_(\-])/g, "$1 > $2");
  }

  // Binary + and - inside expressions like `5-i` or `j+1` (avoid `++`, `--`, `->`, `+=`, `-=`, scientific `1e-5`, unary `-1`)
  s = s.replace(/([A-Za-z0-9_)\]])\s*(?<!\+)\+(?![+=])\s*([A-Za-z0-9_(])/g, "$1 + $2");
  s = s.replace(/([A-Za-z0-9_)\]])\s*(?<!-)-(?![->=])\s*([A-Za-z0-9_(])/g, "$1 - $2");

  // Clean up any double spaces created around operators and spaces inside parentheses/brackets
  s = s.replace(/[ \t]{2,}/g, " ");
  s = s.replace(/\(\s+/g, "(").replace(/\s+\)/g, ")");
  s = s.replace(/\[\s+/g, "[").replace(/\s+\]/g, "]");
  s = s.replace(/\s+;/g, ";");

  const prefix = leadingSpace && !/^[([.,;)]/.test(s) ? " " : "";
  const suffix = trailingSpace && !/[([.]$/.test(s) ? " " : "";
  return `${prefix}${s}${suffix}`;
}

function formatBraceLine(trimmed: string, langId: string, inBlockComment: boolean): {
  formatted: string;
  endsInBlockComment: boolean;
  codeOnly: string;
} {
  // Preserve C/C++ preprocessor directives verbatim (e.g. #include <iostream>)
  if (!inBlockComment && (langId === "c" || langId === "cpp") && trimmed.startsWith("#")) {
    return { formatted: trimmed, endsInBlockComment: false, codeOnly: "" };
  }

  const { segments, endsInBlockComment } = splitLineSegments(trimmed, inBlockComment);
  let codeOnly = "";
  const rebuilt = segments
    .map((seg) => {
      if (seg.kind === "raw") return seg.text;
      codeOnly += seg.text;
      return formatCodeSegment(seg.text, langId);
    })
    .join("");

  // Ensure clean space between stream operator and string literal (`cout << "hi"`), and clean trailing spaces
  let formatted = rebuilt.replace(/\s+$/g, "").replace(/^\s+/g, "");
  if (langId === "cpp") {
    formatted = formatted.replace(/<<(?!\s)/g, "<< ").replace(/(?<!\s)<</g, " <<");
    formatted = formatted.replace(/[ \t]{2,}/g, " ");
  }
  return { formatted, endsInBlockComment, codeOnly };
}

function formatBraceLanguage(source: string, langId: string): string {
  const indentUnit = langId === "javascript" || langId === "typescript" || langId === "dart" ? "  " : "    ";
  const rawLines = source.replace(/\r\n/g, "\n").split("\n");
  const result: string[] = [];

  let depth = 0;
  let inBlockComment = false;
  let singleLineIndent = false;
  let consecutiveBlanks = 0;

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      consecutiveBlanks++;
      if (consecutiveBlanks <= 1 && result.length > 0) {
        result.push("");
      }
      continue;
    }
    consecutiveBlanks = 0;

    const { formatted, endsInBlockComment, codeOnly } = formatBraceLine(
      trimmed,
      langId,
      inBlockComment,
    );
    inBlockComment = endsInBlockComment;

    // Preprocessor lines stay at column 0
    if ((langId === "c" || langId === "cpp") && formatted.startsWith("#")) {
      result.push(formatted);
      singleLineIndent = false;
      continue;
    }

    // Count leading closing braces before calculating line indent
    const leadingCloses = (codeOnly.trimStart().match(/^\}+/) ?? [""])[0].length;
    const totalOpens = (codeOnly.match(/\{/g) ?? []).length;
    const totalCloses = (codeOnly.match(/\}/g) ?? []).length;

    const isCaseOrAccessLabel =
      /^(?:case\b.*:|default\s*:|public\s*:|private\s*:|protected\s*:)$/.test(formatted);

    let lineDepth = Math.max(0, depth - leadingCloses);
    if (isCaseOrAccessLabel && lineDepth > 0) {
      lineDepth -= 1;
    }
    if (singleLineIndent && !formatted.startsWith("{")) {
      lineDepth += 1;
    }

    result.push(`${indentUnit.repeat(lineDepth)}${formatted}`);

    // Update single-line control-body flag (e.g. `if (x)` without `{` followed by a statement on the next line)
    if (singleLineIndent) {
      singleLineIndent = false;
    }
    const codeTrim = codeOnly.trim();
    if (
      totalOpens === 0 &&
      !codeTrim.endsWith(";") &&
      (/^(?:if|for|while|else\s+if)\s*\(.*\)$/.test(codeTrim) || /^(?:else|do)$/.test(codeTrim))
    ) {
      singleLineIndent = true;
    }

    depth = Math.max(0, depth + totalOpens - totalCloses);
  }

  while (result.length > 0 && result[result.length - 1] === "") {
    result.pop();
  }
  return result.join("\n") + "\n";
}

function formatPython(source: string): string {
  const rawLines = source.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  let consecutiveBlanks = 0;

  for (const rawLine of rawLines) {
    const expanded = rawLine.replace(/\t/g, "    ").replace(/[ \t]+$/g, "");
    if (!expanded.trim()) {
      consecutiveBlanks++;
      if (consecutiveBlanks <= 2 && out.length > 0) out.push("");
      continue;
    }
    consecutiveBlanks = 0;
    const leadMatch = expanded.match(/^(\s*)(.*)$/);
    const lead = leadMatch?.[1] ?? "";
    const body = leadMatch?.[2] ?? expanded;

    // Preserve comments & strings untouched; lightly tidy commas outside strings
    if (body.startsWith("#")) {
      out.push(`${lead}${body}`);
      continue;
    }
    const { segments } = splitLineSegments(body, false);
    const rebuilt = segments
      .map((seg) => {
        if (seg.kind === "raw") return seg.text;
        return seg.text
          .replace(/,\s*(?=\S)/g, ", ")
          .replace(/\s*(==|!=|<=|>=|\+=|-=|\*=|\/=)\s*/g, " $1 ");
      })
      .join("")
      .replace(/[ \t]+$/g, "");
    out.push(`${lead}${rebuilt}`);
  }

  while (out.length > 0 && out[out.length - 1] === "") out.pop();
  return out.join("\n") + "\n";
}

function formatRuby(source: string): string {
  const rawLines = source.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  let depth = 0;
  let consecutiveBlanks = 0;

  const openerRe = /^(?:def|class|module|if|unless|while|until|for|case|begin)\b|\bdo(?:\s*\|[^|]*\|)?\s*$/;
  const midRe = /^(?:elsif|else|when|rescue|ensure)\b/;
  const closerRe = /^end\b/;

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      consecutiveBlanks++;
      if (consecutiveBlanks <= 1 && out.length > 0) out.push("");
      continue;
    }
    consecutiveBlanks = 0;

    if (closerRe.test(trimmed)) {
      depth = Math.max(0, depth - 1);
    }
    const lineDepth = midRe.test(trimmed) ? Math.max(0, depth - 1) : depth;
    out.push(`${"  ".repeat(lineDepth)}${trimmed}`);

    if (!trimmed.startsWith("#") && openerRe.test(trimmed) && !/\bend\s*$/.test(trimmed)) {
      depth++;
    }
  }

  while (out.length > 0 && out[out.length - 1] === "") out.pop();
  return out.join("\n") + "\n";
}

/**
 * Format source code cleanly for any ZestBench compiler language.
 */
export function formatCompilerCode(source: string, langId: string): string {
  if (!source.trim()) return source;
  if (langId === "python") return formatPython(source);
  if (langId === "ruby") return formatRuby(source);
  return formatBraceLanguage(source, langId);
}
