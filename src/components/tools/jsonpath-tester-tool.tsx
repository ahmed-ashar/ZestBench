"use client";

import { RotateCcw, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { CodeBlock, CopyButton, Notice } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";

const SAMPLE_JSON = JSON.stringify(
  {
    studio: "ZestBench",
    totalTools: 100,
    categories: ["Compilers", "Developer", "CSS", "PDF"],
    tools: [
      { id: 1, name: "Python Compiler", category: "Compilers", rating: 4.9, free: true },
      { id: 2, name: "JSON Formatter", category: "Developer", rating: 4.8, free: true },
      { id: 3, name: "Invoice Generator", category: "Utility", rating: 4.7, free: true },
      { id: 4, name: "Mermaid Studio", category: "Developer", rating: 4.9, free: true },
    ],
  },
  null,
  2,
);

const QUICK_QUERIES = [
  { label: "All tool names", expr: "$.tools[*].name" },
  { label: "First tool", expr: "$.tools[0]" },
  { label: "Developer tools", expr: "$.tools[?(@.category == 'Developer')].name" },
  { label: "Rating >= 4.9", expr: "$.tools[?(@.rating >= 4.9)]" },
  { label: "Recursive ratings", expr: "$..rating" },
  { label: "Slice first 2", expr: "$.tools[0:2]" },
];

type NodeHit = { path: string; value: unknown };

function evalFilter(item: unknown, expr: string): boolean {
  if (!item || typeof item !== "object" || Array.isArray(item)) return false;
  const record = item as Record<string, unknown>;
  const match = expr
    .trim()
    .match(/^@\.([a-zA-Z0-9_$]+)\s*(==|!=|>=|<=|>|<)\s*(.+)$/);
  if (!match) return false;
  const [, key, op, rawVal] = match;
  const left = record[key];
  let right: unknown = rawVal.trim();
  if ((rawVal.startsWith("'") && rawVal.endsWith("'")) || (rawVal.startsWith('"') && rawVal.endsWith('"'))) {
    right = rawVal.slice(1, -1);
  } else if (rawVal === "true") right = true;
  else if (rawVal === "false") right = false;
  else if (rawVal === "null") right = null;
  else if (/^-?\d+(\.\d+)?$/.test(rawVal)) right = Number(rawVal);

  switch (op) {
    case "==":
      return left === right;
    case "!=":
      return left !== right;
    case ">":
      return typeof left === "number" && typeof right === "number" && left > right;
    case ">=":
      return typeof left === "number" && typeof right === "number" && left >= right;
    case "<":
      return typeof left === "number" && typeof right === "number" && left < right;
    case "<=":
      return typeof left === "number" && typeof right === "number" && left <= right;
    default:
      return false;
  }
}

function collectRecursive(node: NodeHit, targetKey: string, out: NodeHit[]) {
  const val = node.value;
  if (Array.isArray(val)) {
    val.forEach((child, i) => {
      collectRecursive({ path: `${node.path}[${i}]`, value: child }, targetKey, out);
    });
  } else if (val && typeof val === "object") {
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      const nextPath = `${node.path}.${k}`;
      if (k === targetKey || targetKey === "*") {
        out.push({ path: nextPath, value: v });
      }
      collectRecursive({ path: nextPath, value: v }, targetKey, out);
    }
  }
}

function evaluateJsonPath(root: unknown, rawExpr: string): NodeHit[] {
  const expr = rawExpr.trim();
  if (!expr) return [];
  if (!expr.startsWith("$")) {
    throw new Error("JSONPath expressions must start with `$`.");
  }

  let current: NodeHit[] = [{ path: "$", value: root }];
  let i = 1;

  while (i < expr.length) {
    if (expr.startsWith("..", i)) {
      i += 2;
      const keyMatch = expr.slice(i).match(/^([a-zA-Z0-9_$*]+)/);
      if (!keyMatch) throw new Error("Expected property name after `..`");
      const key = keyMatch[1];
      i += key.length;
      const next: NodeHit[] = [];
      for (const hit of current) collectRecursive(hit, key, next);
      current = next;
    } else if (expr[i] === ".") {
      i++;
      const keyMatch = expr.slice(i).match(/^([a-zA-Z0-9_$*]+)/);
      if (!keyMatch) throw new Error("Expected property name after `.`");
      const key = keyMatch[1];
      i += key.length;
      const next: NodeHit[] = [];
      for (const hit of current) {
        if (hit.value && typeof hit.value === "object" && !Array.isArray(hit.value)) {
          const obj = hit.value as Record<string, unknown>;
          if (key === "*") {
            for (const [k, v] of Object.entries(obj)) next.push({ path: `${hit.path}.${k}`, value: v });
          } else if (key in obj) {
            next.push({ path: `${hit.path}.${key}`, value: obj[key] });
          }
        }
      }
      current = next;
    } else if (expr[i] === "[") {
      const close = expr.indexOf("]", i);
      if (close === -1) throw new Error("Unclosed `[` bracket in JSONPath.");
      const inside = expr.slice(i + 1, close).trim();
      i = close + 1;
      const next: NodeHit[] = [];

      if (inside === "*") {
        for (const hit of current) {
          if (Array.isArray(hit.value)) {
            hit.value.forEach((v, idx) => next.push({ path: `${hit.path}[${idx}]`, value: v }));
          } else if (hit.value && typeof hit.value === "object") {
            for (const [k, v] of Object.entries(hit.value as Record<string, unknown>)) {
              next.push({ path: `${hit.path}.${k}`, value: v });
            }
          }
        }
      } else if (inside.startsWith("?(") && inside.endsWith(")")) {
        const filterBody = inside.slice(2, -1);
        for (const hit of current) {
          if (Array.isArray(hit.value)) {
            hit.value.forEach((v, idx) => {
              if (evalFilter(v, filterBody)) next.push({ path: `${hit.path}[${idx}]`, value: v });
            });
          }
        }
      } else if (inside.includes(":")) {
        const [startStr, endStr] = inside.split(":");
        for (const hit of current) {
          if (Array.isArray(hit.value)) {
            const start = startStr ? Number(startStr) : 0;
            const end = endStr ? Number(endStr) : hit.value.length;
            hit.value.slice(start, end).forEach((v, idx) => {
              next.push({ path: `${hit.path}[${start + idx}]`, value: v });
            });
          }
        }
      } else if (/^-?\d+$/.test(inside)) {
        const idx = Number(inside);
        for (const hit of current) {
          if (Array.isArray(hit.value)) {
            const actual = idx < 0 ? hit.value.length + idx : idx;
            if (actual >= 0 && actual < hit.value.length) {
              next.push({ path: `${hit.path}[${actual}]`, value: hit.value[actual] });
            }
          }
        }
      } else if ((inside.startsWith("'") && inside.endsWith("'")) || (inside.startsWith('"') && inside.endsWith('"'))) {
        const key = inside.slice(1, -1);
        for (const hit of current) {
          if (hit.value && typeof hit.value === "object" && !Array.isArray(hit.value)) {
            const obj = hit.value as Record<string, unknown>;
            if (key in obj) next.push({ path: `${hit.path}['${key}']`, value: obj[key] });
          }
        }
      } else {
        throw new Error(`Unsupported bracket expression: [${inside}]`);
      }

      current = next;
    } else {
      throw new Error(`Unexpected token at position ${i}: "${expr.slice(i)}"`);
    }
  }

  return current;
}

export function JsonPathTesterTool() {
  const [query, setQuery] = useState("$.tools[*].name");
  const [jsonInput, setJsonInput] = useState(SAMPLE_JSON);

  const evaluation = useMemo(() => {
    if (!jsonInput.trim()) return { ok: false as const, error: "Paste JSON payload below." };
    let data: unknown;
    try {
      data = JSON.parse(jsonInput);
    } catch (err) {
      return {
        ok: false as const,
        error: `Invalid JSON: ${err instanceof Error ? err.message : "Syntax error"}`,
      };
    }
    try {
      const hits = evaluateJsonPath(data, query);
      return {
        ok: true as const,
        hits,
        output: JSON.stringify(
          hits.map((h) => h.value),
          null,
          2,
        ),
      };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : "Invalid JSONPath expression",
      };
    }
  }, [jsonInput, query]);

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="JSONPath query & live matches"
            meta="Supports dot notation, wildcards [*], slices [0:2], recursive descent .., and filters [?(@.k == v)]"
            actions={
              evaluation.ok ? <CopyButton text={evaluation.output} label="Copy results" variant="primary" /> : null
            }
            footer={
              <PreviewFooter>
                {evaluation.ok
                  ? `${evaluation.hits.length} matched node${evaluation.hits.length === 1 ? "" : "s"}`
                  : "Fix JSON or JSONPath syntax"}
              </PreviewFooter>
            }
          >
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label htmlFor="jp-expr" className="field-label">
                  JSONPath Expression
                </label>
                <input
                  id="jp-expr"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  spellCheck={false}
                  placeholder="$.tools[*].name"
                  className="input font-mono text-sm font-bold"
                />
              </div>

              {!evaluation.ok ? <Notice tone="error">{evaluation.error}</Notice> : null}

              <CodeBlock
                code={evaluation.ok ? evaluation.output : "// Fix error to inspect matches"}
                label="MATCHED VALUES"
                language="json"
                maxHeight={260}
              />

              {evaluation.ok && evaluation.hits.length > 0 ? (
                <div className="rounded-xl border border-line bg-panel-2 p-3">
                  <p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-muted">
                    Matched Paths
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {evaluation.hits.slice(0, 24).map((h, i) => (
                      <span
                        key={`${h.path}-${i}`}
                        className="rounded-md border border-line bg-panel px-2 py-0.5 font-mono text-[11px] font-semibold text-accent"
                      >
                        {h.path}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </PreviewCard>

          <PreviewCard
            title="JSON document"
            meta="Edit or paste any JSON object/array"
            actions={
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setJsonInput("")}>
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            }
          >
            <textarea
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              rows={10}
              spellCheck={false}
              aria-label="JSON source document"
              className="input font-mono text-[12px] leading-relaxed"
            />
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="Query examples"
          subtitle="Click to test common JSONPath syntax"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setQuery("$.tools[*].name");
                setJsonInput(SAMPLE_JSON);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Quick queries">
            <div className="grid grid-cols-1 gap-1.5">
              {QUICK_QUERIES.map((item) => (
                <button
                  key={item.expr}
                  type="button"
                  onClick={() => setQuery(item.expr)}
                  className="rounded-xl border border-line bg-panel px-3 py-2 text-left transition hover:border-accent"
                >
                  <p className="text-xs font-bold text-ink">{item.label}</p>
                  <p className="mt-0.5 truncate font-mono text-[10.5px] text-accent">{item.expr}</p>
                </button>
              ))}
            </div>
          </ControlSection>

          <ControlSection title="Stats">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Matches" value={evaluation.ok ? evaluation.hits.length : "Err"} />
              <MiniStat label="Status" value={evaluation.ok ? "Valid" : "Error"} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
