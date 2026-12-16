"use client";

import { Download, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import {
  CodeBlock,
  CopyButton,
  Segmented,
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

type OutputMode = "pretty" | "minified" | "yaml" | "csv" | "typescript";

const sampleJson = JSON.stringify(
  {
    name: "ZestBench",
    version: "2.0.0",
    localFirst: true,
    categories: ["CSS", "Developer", "PDF", "Utility"],
    tools: [
      { id: 1, name: "JSON Formatter", free: true, rating: 4.9 },
      { id: 2, name: "QR Code Generator", free: true, rating: 4.8 },
      { id: 3, name: "Merge PDF", free: true, rating: 5.0 },
    ],
    meta: { uploads: 0, author: "ZestBench Studio" },
  },
  null,
  2,
);

function sortKeysDeep(val: unknown): unknown {
  if (Array.isArray(val)) return val.map(sortKeysDeep);
  if (val && typeof val === "object") {
    const out: Record<string, unknown> = {};
    Object.keys(val as Record<string, unknown>)
      .sort()
      .forEach((k) => {
        out[k] = sortKeysDeep((val as Record<string, unknown>)[k]);
      });
    return out;
  }
  return val;
}

function toYaml(val: unknown, indent = 0): string {
  const pad = "  ".repeat(indent);
  if (val === null) return "null";
  if (typeof val === "boolean" || typeof val === "number") return String(val);
  if (typeof val === "string") {
    return /[:#\-\n"']|^\s|\s$/.test(val) || val === "" ? JSON.stringify(val) : val;
  }
  if (Array.isArray(val)) {
    if (val.length === 0) return "[]";
    return val
      .map((item) => {
        if (item && typeof item === "object") {
          const nested = toYaml(item, indent + 1);
          return `${pad}-\n${nested}`;
        }
        return `${pad}- ${toYaml(item, indent + 1)}`;
      })
      .join("\n");
  }
  const entries = Object.entries(val as Record<string, unknown>);
  if (entries.length === 0) return "{}";
  return entries
    .map(([k, v]) => {
      if (v && typeof v === "object" && Object.keys(v).length > 0) {
        return `${pad}${k}:\n${toYaml(v, indent + 1)}`;
      }
      return `${pad}${k}: ${toYaml(v, indent + 1)}`;
    })
    .join("\n");
}

function toCsv(val: unknown): string {
  let rows: unknown[] = [];
  if (Array.isArray(val)) {
    rows = val;
  } else if (val && typeof val === "object") {
    const firstArray = Object.values(val as Record<string, unknown>).find(
      (v) => Array.isArray(v) && v.length > 0 && typeof v[0] === "object",
    );
    rows = Array.isArray(firstArray) ? firstArray : [val];
  }
  if (rows.length === 0 || typeof rows[0] !== "object" || rows[0] === null) {
    return "# Provide a JSON array of objects (or an object containing one) to export CSV.";
  }
  const headers = Array.from(
    new Set(
      rows.flatMap((r) =>
        r && typeof r === "object" ? Object.keys(r as Record<string, unknown>) : [],
      ),
    ),
  );
  const esc = (cell: unknown) => {
    const raw =
      cell === null || cell === undefined
        ? ""
        : typeof cell === "object"
          ? JSON.stringify(cell)
          : String(cell);
    return /[",\n]/.test(raw) ? `"${raw.replace(/"/g, '""')}"` : raw;
  };
  const lines = [
    headers.map(esc).join(","),
    ...rows.map((r) =>
      headers.map((h) => esc((r as Record<string, unknown>)?.[h])).join(","),
    ),
  ];
  return lines.join("\n");
}

function inferTs(val: unknown, indent = 0): string {
  const pad = "  ".repeat(indent);
  if (val === null) return "null";
  if (Array.isArray(val)) {
    if (val.length === 0) return "unknown[]";
    const first = inferTs(val[0], indent);
    return first.includes("\n") ? `Array<${first}>` : `${first}[]`;
  }
  if (typeof val === "object") {
    const entries = Object.entries(val as Record<string, unknown>);
    if (entries.length === 0) return "Record<string, unknown>";
    const inner = entries
      .map(([k, v]) => {
        const key = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
        return `${pad}  ${key}: ${inferTs(v, indent + 1)};`;
      })
      .join("\n");
    return `{\n${inner}\n${pad}}`;
  }
  return typeof val;
}

function measureStats(val: unknown): { keys: number; depth: number } {
  let keys = 0;
  function walk(node: unknown, d: number): number {
    if (Array.isArray(node)) {
      return node.reduce<number>((m, item) => Math.max(m, walk(item, d + 1)), d);
    }
    if (node && typeof node === "object") {
      const entries = Object.entries(node as Record<string, unknown>);
      keys += entries.length;
      return entries.reduce<number>((m, [, v]) => Math.max(m, walk(v, d + 1)), d);
    }
    return d;
  }
  return { keys, depth: walk(val, 0) };
}

export function JsonFormatterTool() {
  const toast = useToast();
  const [input, setInput] = useState(sampleJson);
  const [mode, setMode] = useState<OutputMode>("pretty");
  const [indentSize, setIndentSize] = useState<"2" | "4">("2");
  const [sortKeys, setSortKeys] = useState(false);

  const parsed = useMemo(() => {
    if (!input.trim()) return { ok: false as const, error: "Paste JSON on the left to inspect." };
    try {
      const data = JSON.parse(input);
      const prepared = sortKeys ? sortKeysDeep(data) : data;
      const stats = measureStats(prepared);
      return { ok: true as const, data: prepared, stats };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : "Invalid JSON syntax",
      };
    }
  }, [input, sortKeys]);

  const output = useMemo(() => {
    if (!parsed.ok) return "";
    if (mode === "pretty") return JSON.stringify(parsed.data, null, Number(indentSize));
    if (mode === "minified") return JSON.stringify(parsed.data);
    if (mode === "yaml") return toYaml(parsed.data);
    if (mode === "csv") return toCsv(parsed.data);
    return `export interface RootPayload ${inferTs(parsed.data)}`;
  }, [indentSize, mode, parsed]);

  const ext =
    mode === "yaml" ? "yaml" : mode === "csv" ? "csv" : mode === "typescript" ? "ts" : "json";

  const handleDownload = () => {
    if (!output) return;
    downloadText(output, `converted.${ext}`, "text/plain");
    toast(`Downloaded converted.${ext}`);
  };

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="Input JSON"
            meta="Paste any API payload, config file, or array of objects"
            actions={
              <div className="flex flex-wrap items-center gap-1.5">
                {parsed.ok ? (
                  <span className="chip border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                    Valid JSON
                  </span>
                ) : (
                  <span className="chip border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-300">
                    Invalid
                  </span>
                )}
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setInput(sampleJson)}
                >
                  <Sparkles className="h-3.5 w-3.5" /> Sample
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setInput("")}>
                  <Trash2 className="h-3.5 w-3.5" /> Clear
                </button>
              </div>
            }
            footer={
              <PreviewFooter>
                {parsed.ok
                  ? `${parsed.stats.keys} keys · depth ${parsed.stats.depth}`
                  : parsed.error}
              </PreviewFooter>
            }
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              rows={11}
              spellCheck={false}
              aria-label="JSON input"
              placeholder='{"hello": "world"}'
              className="input font-mono text-[12.5px] leading-relaxed"
            />
            {!parsed.ok && input.trim() ? (
              <p className="mt-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 font-mono text-xs text-red-600 dark:text-red-300">
                {parsed.error}
              </p>
            ) : null}
          </PreviewCard>

          <PreviewCard
            title="Formatted / Converted Output"
            meta={`Mode: ${mode.toUpperCase()}`}
            actions={
              <div className="flex flex-wrap items-center gap-1.5">
                <CopyButton text={output} label="Copy" variant="primary" />
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={!output}
                  onClick={handleDownload}
                >
                  <Download className="h-3.5 w-3.5" /> .{ext}
                </button>
              </div>
            }
          >
            <CodeBlock
              code={output || "// Fix JSON syntax above to see formatted output"}
              label={`${mode} output`}
              language={ext}
              maxHeight={380}
            />
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="Format & convert"
          subtitle="Transform JSON locally"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setInput(sampleJson);
                setMode("pretty");
                setIndentSize("2");
                setSortKeys(false);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Output format">
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ["pretty", "Beautify"],
                  ["minified", "Minify"],
                  ["yaml", "YAML"],
                  ["csv", "CSV"],
                  ["typescript", "TypeScript"],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setMode(val)}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    mode === val
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-line bg-panel text-muted hover:border-line-strong hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </ControlSection>

          <ControlSection title="Options">
            {mode === "pretty" ? (
              <div className="space-y-1.5">
                <span className="field-label">Indentation</span>
                <Segmented
                  value={indentSize}
                  onChange={setIndentSize}
                  options={[
                    { value: "2", label: "2 spaces" },
                    { value: "4", label: "4 spaces" },
                  ]}
                />
              </div>
            ) : null}
            <Toggle
              label="Sort object keys A→Z"
              checked={sortKeys}
              onChange={setSortKeys}
            />
            {parsed.ok ? (
              <button
                type="button"
                className="btn btn-sm w-full"
                onClick={() => setInput(JSON.stringify(parsed.data, null, Number(indentSize)))}
              >
                Format input in place
              </button>
            ) : null}
          </ControlSection>

          {parsed.ok ? (
            <ControlSection title="Payload telemetry">
              <div className="grid grid-cols-2 gap-2">
                <MiniStat label="Keys" value={parsed.stats.keys} />
                <MiniStat label="Max depth" value={parsed.stats.depth} />
                <MiniStat label="Input chars" value={input.length.toLocaleString()} />
                <MiniStat label="Output chars" value={output.length.toLocaleString()} />
              </div>
            </ControlSection>
          ) : null}
        </ControlCard>
      }
    />
  );
}
