"use client";

import { Download, RotateCcw, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import {
  CodeBlock,
  CopyButton,
  Notice,
  Tabs,
  Toggle,
  useToast,
} from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { downloadText } from "@/lib/utils";

type TargetLang = "fetch" | "axios" | "python" | "go";

interface ParsedCurl {
  method: string;
  url: string;
  baseUrl: string;
  queryParams: Array<[string, string]>;
  headers: Array<[string, string]>;
  body: string | null;
  jsonBody: unknown | undefined;
  basicAuth: { username: string; password: string } | null;
}

const STARTER_EXAMPLES: Array<{ name: string; tag: string; command: string }> = [
  {
    name: "POST JSON API",
    tag: "POST · Bearer",
    command: `curl -X POST 'https://api.example.com/v1/projects?region=us-east' \\
  -H 'Content-Type: application/json' \\
  -H 'Authorization: Bearer demo_token_example_9821' \\
  --data-raw '{"name":"ZestBench","visibility":"public","features":["compilers","dev-tools"]}'`,
  },
  {
    name: "GET with Query Params",
    tag: "GET · Headers",
    command: `curl 'https://api.github.com/search/repositories?q=nextjs+typescript&sort=stars&per_page=5' \\
  -H 'Accept: application/vnd.github+json' \\
  -H 'X-GitHub-Api-Version: 2022-11-28'`,
  },
  {
    name: "Basic Auth + Cookies",
    tag: "PUT · Auth",
    command: `curl -X PUT 'https://api.example.com/v1/customers/cus_123' \\
  -u 'demo_user:demo_password' \\
  -b 'session_id=abc123; theme=dark' \\
  -H 'Content-Type: application/json' \\
  -d '{"email":"dev@zestbench.app","plan":"pro"}'`,
  },
  {
    name: "Form URL-Encoded",
    tag: "POST · Form",
    command: `curl -X POST 'https://auth.example.com/oauth/token' \\
  -H 'Content-Type: application/x-www-form-urlencoded' \\
  --data-urlencode 'grant_type=client_credentials' \\
  --data-urlencode 'scope=read:tools write:runs'`,
  },
];

function tokenizeShell(input: string): string[] {
  const normalized = input.replace(/\\\r?\n/g, " ").trim();
  const tokens: string[] = [];
  let current = "";
  let inSingle = false;
  let inDouble = false;
  let hasToken = false;

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];

    if (inSingle) {
      if (ch === "'") {
        inSingle = false;
      } else {
        current += ch;
      }
      continue;
    }

    if (inDouble) {
      if (ch === "\\") {
        const next = normalized[i + 1];
        if (next === '"' || next === "\\" || next === "$" || next === "`") {
          current += next;
          i++;
        } else if (next === "n") {
          current += "\n";
          i++;
        } else if (next === "t") {
          current += "\t";
          i++;
        } else {
          current += ch;
        }
      } else if (ch === '"') {
        inDouble = false;
      } else {
        current += ch;
      }
      continue;
    }

    // ANSI-C quoting: $'...'
    if (ch === "$" && normalized[i + 1] === "'") {
      hasToken = true;
      i += 2;
      while (i < normalized.length && normalized[i] !== "'") {
        if (normalized[i] === "\\" && i + 1 < normalized.length) {
          const esc = normalized[i + 1];
          if (esc === "n") current += "\n";
          else if (esc === "r") current += "\r";
          else if (esc === "t") current += "\t";
          else current += esc;
          i += 2;
        } else {
          current += normalized[i];
          i++;
        }
      }
      continue;
    }

    if (ch === "'") {
      inSingle = true;
      hasToken = true;
      continue;
    }

    if (ch === '"') {
      inDouble = true;
      hasToken = true;
      continue;
    }

    if (ch === "\\" && i + 1 < normalized.length) {
      hasToken = true;
      current += normalized[i + 1];
      i++;
      continue;
    }

    if (/\s/.test(ch)) {
      if (hasToken) {
        tokens.push(current);
        current = "";
        hasToken = false;
      }
      continue;
    }

    hasToken = true;
    current += ch;
  }

  if (hasToken) tokens.push(current);
  return tokens;
}

function parseCurlCommand(raw: string): { ok: true; data: ParsedCurl } | { ok: false; error: string } {
  const tokens = tokenizeShell(raw);
  if (tokens.length === 0) {
    return { ok: false, error: "Paste a cURL command above to generate code." };
  }

  let idx = 0;
  if (tokens[0].toLowerCase() === "curl") idx = 1;

  let method: string | null = null;
  let url = "";
  let forceGet = false;
  const headers: Array<[string, string]> = [];
  const dataParts: string[] = [];
  let basicAuth: { username: string; password: string } | null = null;

  const valueFlagsToIgnore = new Set([
    "-o",
    "--output",
    "--connect-timeout",
    "-m",
    "--max-time",
    "-x",
    "--proxy",
    "--resolve",
    "--cacert",
    "--cert",
    "--key",
    "-w",
    "--write-out",
  ]);

  while (idx < tokens.length) {
    const token = tokens[idx];

    if (token === "-X" || token === "--request") {
      method = (tokens[++idx] ?? "GET").toUpperCase();
    } else if (token.startsWith("-X") && token.length > 2) {
      method = token.slice(2).toUpperCase();
    } else if (token === "-I" || token === "--head") {
      method = "HEAD";
    } else if (token === "-G" || token === "--get") {
      forceGet = true;
    } else if (token === "--url") {
      url = tokens[++idx] ?? "";
    } else if (token === "-H" || token === "--header") {
      const headerLine = tokens[++idx] ?? "";
      const colonIdx = headerLine.indexOf(":");
      if (colonIdx > 0) {
        const key = headerLine.slice(0, colonIdx).trim();
        const val = headerLine.slice(colonIdx + 1).trim();
        headers.push([key, val]);
      }
    } else if (
      token === "-d" ||
      token === "--data" ||
      token === "--data-raw" ||
      token === "--data-binary" ||
      token === "--data-ascii"
    ) {
      dataParts.push(tokens[++idx] ?? "");
    } else if (token === "--data-urlencode") {
      const val = tokens[++idx] ?? "";
      const eq = val.indexOf("=");
      if (eq >= 0) {
        dataParts.push(`${encodeURIComponent(val.slice(0, eq))}=${encodeURIComponent(val.slice(eq + 1))}`);
      } else {
        dataParts.push(encodeURIComponent(val));
      }
    } else if (token === "-u" || token === "--user") {
      const cred = tokens[++idx] ?? "";
      const colon = cred.indexOf(":");
      basicAuth =
        colon >= 0
          ? { username: cred.slice(0, colon), password: cred.slice(colon + 1) }
          : { username: cred, password: "" };
    } else if (token === "-b" || token === "--cookie") {
      headers.push(["Cookie", tokens[++idx] ?? ""]);
    } else if (token === "-A" || token === "--user-agent") {
      headers.push(["User-Agent", tokens[++idx] ?? ""]);
    } else if (token === "-e" || token === "--referer") {
      headers.push(["Referer", tokens[++idx] ?? ""]);
    } else if (valueFlagsToIgnore.has(token)) {
      idx++;
    } else if (token.startsWith("-")) {
      // Boolean curl flag like -L, -s, -k, --compressed, -v, -i
    } else if (!url) {
      url = token;
    }

    idx++;
  }

  if (!url) {
    return {
      ok: false,
      error: "No URL found in the cURL command. Include an http:// or https:// endpoint.",
    };
  }

  const normalizedUrl = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(url) ? url : `https://${url}`;

  let finalUrl = normalizedUrl;
  let baseUrl = normalizedUrl;
  const queryParams: Array<[string, string]> = [];

  try {
    const parsed = new URL(normalizedUrl);
    if (forceGet && dataParts.length > 0) {
      const combined = dataParts.join("&");
      const extra = new URLSearchParams(combined);
      extra.forEach((v, k) => parsed.searchParams.append(k, v));
    }
    parsed.searchParams.forEach((v, k) => queryParams.push([k, v]));
    finalUrl = parsed.toString();
    baseUrl = `${parsed.origin}${parsed.pathname}`;
  } catch {
    return { ok: false, error: `Could not parse endpoint URL: "${url}".` };
  }

  const rawBody = !forceGet && dataParts.length > 0 ? dataParts.join("&") : null;
  const finalMethod = forceGet ? "GET" : method ?? (rawBody !== null ? "POST" : "GET");

  let jsonBody: unknown | undefined = undefined;
  if (rawBody !== null) {
    try {
      const parsedJson = JSON.parse(rawBody);
      if (parsedJson !== null && typeof parsedJson === "object") {
        jsonBody = parsedJson;
      }
    } catch {
      jsonBody = undefined;
    }
  }

  return {
    ok: true,
    data: {
      method: finalMethod,
      url: finalUrl,
      baseUrl,
      queryParams,
      headers,
      body: rawBody,
      jsonBody,
      basicAuth,
    },
  };
}

function encodeBasicAuth(username: string, password: string): string {
  const bytes = new TextEncoder().encode(`${username}:${password}`);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function generateFetch(req: ParsedCurl, includeLogs: boolean): string {
  const headerEntries = [...req.headers];
  if (req.basicAuth) {
    const token = encodeBasicAuth(req.basicAuth.username, req.basicAuth.password);
    headerEntries.push(["Authorization", `Basic ${token}`]);
  }

  const lines: string[] = [];
  lines.push(`const response = await fetch(${JSON.stringify(req.url)}, {`);
  lines.push(`  method: ${JSON.stringify(req.method)},`);
  if (headerEntries.length > 0) {
    lines.push("  headers: {");
    for (const [k, v] of headerEntries) {
      lines.push(`    ${JSON.stringify(k)}: ${JSON.stringify(v)},`);
    }
    lines.push("  },");
  }
  if (req.body !== null) {
    if (req.jsonBody !== undefined) {
      const formatted = JSON.stringify(req.jsonBody, null, 2)
        .split("\n")
        .map((line, i) => (i === 0 ? line : `  ${line}`))
        .join("\n");
      lines.push(`  body: JSON.stringify(${formatted}),`);
    } else {
      lines.push(`  body: ${JSON.stringify(req.body)},`);
    }
  }
  lines.push("});");

  if (includeLogs) {
    lines.push("");
    lines.push("if (!response.ok) {");
    lines.push("  throw new Error(`HTTP error ${response.status}`);");
    lines.push("}");
    lines.push("const data = await response.json();");
    lines.push("console.log(data);");
  }
  return lines.join("\n");
}

function generateAxios(req: ParsedCurl, includeLogs: boolean): string {
  const lines: string[] = ['import axios from "axios";', ""];
  lines.push("const response = await axios.request({");
  lines.push(`  method: ${JSON.stringify(req.method)},`);
  lines.push(`  url: ${JSON.stringify(req.queryParams.length > 0 ? req.baseUrl : req.url)},`);

  if (req.queryParams.length > 0) {
    lines.push("  params: {");
    for (const [k, v] of req.queryParams) {
      lines.push(`    ${JSON.stringify(k)}: ${JSON.stringify(v)},`);
    }
    lines.push("  },");
  }

  if (req.headers.length > 0) {
    lines.push("  headers: {");
    for (const [k, v] of req.headers) {
      lines.push(`    ${JSON.stringify(k)}: ${JSON.stringify(v)},`);
    }
    lines.push("  },");
  }

  if (req.basicAuth) {
    lines.push("  auth: {");
    lines.push(`    username: ${JSON.stringify(req.basicAuth.username)},`);
    lines.push(`    password: ${JSON.stringify(req.basicAuth.password)},`);
    lines.push("  },");
  }

  if (req.body !== null) {
    if (req.jsonBody !== undefined) {
      const formatted = JSON.stringify(req.jsonBody, null, 2)
        .split("\n")
        .map((line, i) => (i === 0 ? line : `  ${line}`))
        .join("\n");
      lines.push(`  data: ${formatted},`);
    } else {
      lines.push(`  data: ${JSON.stringify(req.body)},`);
    }
  }

  lines.push("});");
  if (includeLogs) {
    lines.push("");
    lines.push("console.log(response.data);");
  }
  return lines.join("\n");
}

function toPythonLiteral(val: unknown, indent = 0): string {
  const pad = " ".repeat(indent);
  if (val === null) return "None";
  if (typeof val === "boolean") return val ? "True" : "False";
  if (typeof val === "number") return String(val);
  if (typeof val === "string") return JSON.stringify(val);
  if (Array.isArray(val)) {
    if (val.length === 0) return "[]";
    const items = val.map((item) => toPythonLiteral(item, indent + 4));
    return `[${items.join(", ")}]`;
  }
  const entries = Object.entries(val as Record<string, unknown>);
  if (entries.length === 0) return "{}";
  const inner = entries
    .map(([k, v]) => `${pad}    ${JSON.stringify(k)}: ${toPythonLiteral(v, indent + 4)},`)
    .join("\n");
  return `{\n${inner}\n${pad}}`;
}

function generatePython(req: ParsedCurl, includeLogs: boolean): string {
  const lines: string[] = ["import requests", ""];

  if (req.queryParams.length > 0) {
    lines.push("params = {");
    for (const [k, v] of req.queryParams) {
      lines.push(`    ${JSON.stringify(k)}: ${JSON.stringify(v)},`);
    }
    lines.push("}");
    lines.push("");
  }

  if (req.headers.length > 0) {
    lines.push("headers = {");
    for (const [k, v] of req.headers) {
      lines.push(`    ${JSON.stringify(k)}: ${JSON.stringify(v)},`);
    }
    lines.push("}");
    lines.push("");
  }

  if (req.body !== null) {
    if (req.jsonBody !== undefined) {
      lines.push(`payload = ${toPythonLiteral(req.jsonBody)}`);
    } else {
      lines.push(`payload = ${JSON.stringify(req.body)}`);
    }
    lines.push("");
  }

  const pyMethod = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"].includes(req.method)
    ? req.method.toLowerCase()
    : null;

  const args: string[] = [];
  if (!pyMethod) args.push(`    ${JSON.stringify(req.method)},`);
  args.push(`    ${JSON.stringify(req.queryParams.length > 0 ? req.baseUrl : req.url)},`);
  if (req.queryParams.length > 0) args.push("    params=params,");
  if (req.headers.length > 0) args.push("    headers=headers,");
  if (req.basicAuth) {
    args.push(`    auth=(${JSON.stringify(req.basicAuth.username)}, ${JSON.stringify(req.basicAuth.password)}),`);
  }
  if (req.body !== null) {
    args.push(req.jsonBody !== undefined ? "    json=payload," : "    data=payload,");
  }

  lines.push(`response = requests.${pyMethod ?? "request"}(`);
  lines.push(...args);
  lines.push(")");

  if (includeLogs) {
    lines.push("");
    lines.push("response.raise_for_status()");
    lines.push("print(response.status_code, response.text)");
  }
  return lines.join("\n");
}

function generateGo(req: ParsedCurl): string {
  const hasBody = req.body !== null;
  const lines: string[] = ["package main", "", "import ("];
  lines.push('\t"fmt"');
  lines.push('\t"io"');
  lines.push('\t"net/http"');
  if (hasBody) lines.push('\t"strings"');
  lines.push(")", "", "func main() {");

  if (hasBody) {
    lines.push(`\tbody := strings.NewReader(${JSON.stringify(req.body)})`);
    lines.push(`\treq, err := http.NewRequest(${JSON.stringify(req.method)}, ${JSON.stringify(req.url)}, body)`);
  } else {
    lines.push(`\treq, err := http.NewRequest(${JSON.stringify(req.method)}, ${JSON.stringify(req.url)}, nil)`);
  }
  lines.push("\tif err != nil {");
  lines.push("\t\tpanic(err)");
  lines.push("\t}");

  if (req.headers.length > 0) {
    lines.push("");
    for (const [k, v] of req.headers) {
      lines.push(`\treq.Header.Set(${JSON.stringify(k)}, ${JSON.stringify(v)})`);
    }
  }

  if (req.basicAuth) {
    lines.push("");
    lines.push(
      `\treq.SetBasicAuth(${JSON.stringify(req.basicAuth.username)}, ${JSON.stringify(req.basicAuth.password)})`,
    );
  }

  lines.push("");
  lines.push("\tresp, err := http.DefaultClient.Do(req)");
  lines.push("\tif err != nil {");
  lines.push("\t\tpanic(err)");
  lines.push("\t}");
  lines.push("\tdefer resp.Body.Close()");
  lines.push("");
  lines.push("\tdata, _ := io.ReadAll(resp.Body)");
  lines.push('\tfmt.Println(resp.StatusCode, string(data))');
  lines.push("}");
  return lines.join("\n");
}

const FILE_EXT: Record<TargetLang, string> = {
  fetch: "request.js",
  axios: "request.axios.js",
  python: "request.py",
  go: "main.go",
};

const LANG_LABEL: Record<TargetLang, string> = {
  fetch: "JAVASCRIPT FETCH",
  axios: "AXIOS",
  python: "PYTHON REQUESTS",
  go: "GO NET/HTTP",
};

export function CurlConverterTool() {
  const toast = useToast();
  const [curlInput, setCurlInput] = useState(STARTER_EXAMPLES[0].command);
  const [target, setTarget] = useState<TargetLang>("fetch");
  const [includeLogs, setIncludeLogs] = useState(true);

  const parsed = useMemo(() => parseCurlCommand(curlInput), [curlInput]);

  const generatedCode = useMemo(() => {
    if (!parsed.ok) return "";
    switch (target) {
      case "axios":
        return generateAxios(parsed.data, includeLogs);
      case "python":
        return generatePython(parsed.data, includeLogs);
      case "go":
        return generateGo(parsed.data);
      default:
        return generateFetch(parsed.data, includeLogs);
    }
  }, [includeLogs, parsed, target]);

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="cURL command input"
            meta="Paste directly from browser DevTools (“Copy as cURL”) or terminal"
            actions={
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setCurlInput("")}
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            }
            footer={
              <PreviewFooter>
                Supports -X, -H, -d / --data-raw, -u Basic Auth, -b cookies & query params
              </PreviewFooter>
            }
          >
            <textarea
              value={curlInput}
              onChange={(e) => setCurlInput(e.target.value)}
              rows={6}
              spellCheck={false}
              aria-label="cURL command"
              placeholder="curl -X POST 'https://api.example.com/v1/items' -H 'Content-Type: application/json' -d '{...}'"
              className="input font-mono text-[12px] leading-relaxed"
            />
            {!parsed.ok && curlInput.trim() ? (
              <Notice tone="error" className="mt-3">
                {parsed.error}
              </Notice>
            ) : null}
          </PreviewCard>

          <PreviewCard
            title="Generated HTTP client code"
            meta="Switch target language anytime — updates live as you edit"
            actions={
              generatedCode ? (
                <div className="flex items-center gap-1.5">
                  <CopyButton text={generatedCode} label="Copy code" variant="primary" />
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      downloadText(generatedCode, FILE_EXT[target]);
                      toast(`Downloaded ${FILE_EXT[target]}`);
                    }}
                  >
                    <Download className="h-3.5 w-3.5" /> Save
                  </button>
                </div>
              ) : null
            }
          >
            <Tabs<TargetLang>
              value={target}
              onChange={setTarget}
              className="mb-4"
              tabs={[
                { value: "fetch", label: "JS Fetch" },
                { value: "axios", label: "Axios" },
                { value: "python", label: "Python requests" },
                { value: "go", label: "Go net/http" },
              ]}
            />

            <CodeBlock
              code={generatedCode || "// Paste a valid cURL command above to generate code"}
              label={LANG_LABEL[target]}
              language={target === "python" ? "python" : target === "go" ? "go" : "javascript"}
              maxHeight={420}
            />
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="Converter options"
          subtitle="Starter API examples & parsed request"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setCurlInput(STARTER_EXAMPLES[0].command);
                setTarget("fetch");
                setIncludeLogs(true);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Starter API examples">
            <div className="grid grid-cols-1 gap-1.5">
              {STARTER_EXAMPLES.map((example) => (
                <button
                  key={example.name}
                  type="button"
                  onClick={() => setCurlInput(example.command)}
                  className="flex items-center justify-between gap-2 rounded-xl border border-line bg-panel px-3 py-2 text-left transition hover:border-accent"
                >
                  <span className="text-xs font-bold text-ink">{example.name}</span>
                  <span className="rounded bg-panel-2 px-1.5 py-0.5 font-mono text-[10px] font-bold text-muted">
                    {example.tag}
                  </span>
                </button>
              ))}
            </div>
          </ControlSection>

          {target !== "go" ? (
            <ControlSection title="Output style">
              <Toggle
                label="Include response handling"
                hint="Adds status check and console/print output"
                checked={includeLogs}
                onChange={setIncludeLogs}
              />
            </ControlSection>
          ) : null}

          <ControlSection title="Parsed request summary">
            {parsed.ok ? (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <MiniStat label="Method" value={parsed.data.method} />
                  <MiniStat label="Headers" value={parsed.data.headers.length} />
                  <MiniStat label="Query params" value={parsed.data.queryParams.length} />
                  <MiniStat
                    label="Body"
                    value={
                      parsed.data.body === null
                        ? "None"
                        : parsed.data.jsonBody !== undefined
                          ? "JSON"
                          : "Raw"
                    }
                  />
                </div>
                <div className="rounded-xl border border-line bg-panel-2 p-2.5">
                  <p className="text-[9.5px] font-bold uppercase tracking-wider text-muted">
                    Endpoint
                  </p>
                  <p className="mt-0.5 break-all font-mono text-[11px] text-ink">
                    {parsed.data.baseUrl}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted">Waiting for a valid cURL command.</p>
            )}
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
