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

type SchemaTarget = "zod" | "typescript" | "jsonschema" | "pydantic";

const SAMPLE_JSONS: Array<{ name: string; root: string; json: string }> = [
  {
    name: "User API Response",
    root: "UserResponse",
    json: JSON.stringify(
      {
        id: "usr_91f2a8",
        name: "Amina Tariq",
        email: "amina@zestbench.app",
        verified: true,
        age: 27,
        website: "https://zestbench.vercel.app",
        roles: ["admin", "editor"],
        profile: {
          city: "Karachi",
          score: 98.5,
          avatarUrl: null,
        },
        projects: [
          { id: 1, title: "ZestBench", active: true },
          { id: 2, title: "Docs Engine", active: false },
        ],
      },
      null,
      2,
    ),
  },
  {
    name: "E-Commerce Order",
    root: "OrderPayload",
    json: JSON.stringify(
      {
        orderId: "ORD-2026-441",
        currency: "USD",
        total: 149.99,
        paid: true,
        createdAt: "2026-12-21T14:30:00Z",
        items: [
          { sku: "ZB-PRO", qty: 2, unitPrice: 49.99 },
          { sku: "ZB-TEAM", qty: 1, unitPrice: 50.01 },
        ],
      },
      null,
      2,
    ),
  },
];

function toPascal(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9]+/g, " ").trim();
  if (!cleaned) return "RootData";
  return cleaned
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("");
}

function isValidIdent(key: string): boolean {
  return /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key);
}

function isIsoDate(val: string): boolean {
  return /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})?)?$/.test(val);
}

function isEmail(val: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
}

function isUrl(val: string): boolean {
  return /^https?:\/\/\S+$/i.test(val);
}

function inferZod(val: unknown, indent = 0, optionalAll = false): string {
  const pad = "  ".repeat(indent);
  if (val === null) return "z.null()";
  if (typeof val === "boolean") return "z.boolean()";
  if (typeof val === "number") return Number.isInteger(val) ? "z.number().int()" : "z.number()";
  if (typeof val === "string") {
    if (isEmail(val)) return "z.string().email()";
    if (isUrl(val)) return "z.string().url()";
    if (isIsoDate(val)) return "z.string().datetime()";
    return "z.string()";
  }
  if (Array.isArray(val)) {
    if (val.length === 0) return "z.array(z.unknown())";
    const inner = inferZod(val[0], indent, optionalAll);
    return `z.array(${inner})`;
  }
  const entries = Object.entries(val as Record<string, unknown>);
  if (entries.length === 0) return "z.record(z.string(), z.unknown())";
  const lines = entries.map(([k, v]) => {
    const key = isValidIdent(k) ? k : JSON.stringify(k);
    const expr = inferZod(v, indent + 1, optionalAll);
    const suffix = optionalAll && v !== null ? ".optional()" : "";
    return `${pad}  ${key}: ${expr}${suffix},`;
  });
  return `z.object({\n${lines.join("\n")}\n${pad}})`;
}

function buildZodOutput(parsed: unknown, rootName: string, exportTypes: boolean, optionalAll: boolean): string {
  const name = toPascal(rootName);
  const schemaName = `${name.charAt(0).toLowerCase()}${name.slice(1)}Schema`;
  const exp = exportTypes ? "export " : "";
  return [
    'import { z } from "zod";',
    "",
    `${exp}const ${schemaName} = ${inferZod(parsed, 0, optionalAll)};`,
    "",
    `${exp}type ${name} = z.infer<typeof ${schemaName}>;`,
  ].join("\n");
}

function inferTs(val: unknown, indent = 0, optionalAll = false): string {
  const pad = "  ".repeat(indent);
  if (val === null) return "null";
  if (typeof val !== "object") return typeof val;
  if (Array.isArray(val)) {
    if (val.length === 0) return "unknown[]";
    const inner = inferTs(val[0], indent, optionalAll);
    return inner.includes("\n") ? `Array<${inner}>` : `${inner}[]`;
  }
  const entries = Object.entries(val as Record<string, unknown>);
  if (entries.length === 0) return "Record<string, unknown>";
  const lines = entries.map(([k, v]) => {
    const key = isValidIdent(k) ? k : JSON.stringify(k);
    const opt = optionalAll ? "?" : "";
    return `${pad}  ${key}${opt}: ${inferTs(v, indent + 1, optionalAll)};`;
  });
  return `{\n${lines.join("\n")}\n${pad}}`;
}

function buildTsOutput(parsed: unknown, rootName: string, exportTypes: boolean, optionalAll: boolean): string {
  const name = toPascal(rootName);
  const exp = exportTypes ? "export " : "";
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    return `${exp}interface ${name} ${inferTs(parsed, 0, optionalAll)}`;
  }
  return `${exp}type ${name} = ${inferTs(parsed, 0, optionalAll)};`;
}

function inferJsonSchema(val: unknown, optionalAll = false): Record<string, unknown> {
  if (val === null) return { type: "null" };
  if (typeof val === "boolean") return { type: "boolean" };
  if (typeof val === "number") return { type: Number.isInteger(val) ? "integer" : "number" };
  if (typeof val === "string") {
    if (isEmail(val)) return { type: "string", format: "email" };
    if (isUrl(val)) return { type: "string", format: "uri" };
    if (isIsoDate(val)) return { type: "string", format: "date-time" };
    return { type: "string" };
  }
  if (Array.isArray(val)) {
    return {
      type: "array",
      items: val.length > 0 ? inferJsonSchema(val[0], optionalAll) : {},
    };
  }
  const entries = Object.entries(val as Record<string, unknown>);
  const properties: Record<string, unknown> = {};
  const required: string[] = [];
  for (const [k, v] of entries) {
    properties[k] = inferJsonSchema(v, optionalAll);
    if (!optionalAll && v !== null) required.push(k);
  }
  return {
    type: "object",
    properties,
    ...(required.length > 0 ? { required } : {}),
  };
}

function buildJsonSchemaOutput(parsed: unknown, rootName: string, optionalAll: boolean): string {
  const schema = {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    title: toPascal(rootName),
    ...inferJsonSchema(parsed, optionalAll),
  };
  return JSON.stringify(schema, null, 2);
}

function buildPydanticOutput(parsed: unknown, rootName: string, optionalAll: boolean): string {
  const models: string[] = [];
  const seen = new Set<string>();

  function pyType(val: unknown, hintName: string): string {
    if (val === null) return "Optional[Any]";
    if (typeof val === "boolean") return "bool";
    if (typeof val === "number") return Number.isInteger(val) ? "int" : "float";
    if (typeof val === "string") return "str";
    if (Array.isArray(val)) {
      if (val.length === 0) return "list[Any]";
      const itemType = pyType(val[0], `${hintName}Item`);
      return `list[${itemType}]`;
    }
    const clsName = toPascal(hintName);
    emitModel(val as Record<string, unknown>, clsName);
    return clsName;
  }

  function emitModel(obj: Record<string, unknown>, clsName: string) {
    if (seen.has(clsName)) return;
    seen.add(clsName);
    const entries = Object.entries(obj);
    const fields =
      entries.length === 0
        ? ["    pass"]
        : entries.map(([k, v]) => {
            const fieldName = k.replace(/[^a-zA-Z0-9_]/g, "_");
            const t = pyType(v, fieldName);
            if (v === null) return `    ${fieldName}: Optional[Any] = None`;
            if (optionalAll) return `    ${fieldName}: Optional[${t}] = None`;
            return `    ${fieldName}: ${t}`;
          });
    models.push(`class ${clsName}(BaseModel):\n${fields.join("\n")}`);
  }

  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    emitModel(parsed as Record<string, unknown>, toPascal(rootName));
  } else {
    const t = pyType(parsed, rootName);
    models.push(`${toPascal(rootName)} = ${t}`);
  }

  return [
    "from typing import Any, Optional",
    "from pydantic import BaseModel",
    "",
    models.join("\n\n"),
  ].join("\n");
}

const FILE_EXT: Record<SchemaTarget, string> = {
  zod: "schema.ts",
  typescript: "types.ts",
  jsonschema: "schema.json",
  pydantic: "models.py",
};

export function JsonSchemaTool() {
  const toast = useToast();
  const [jsonInput, setJsonInput] = useState(SAMPLE_JSONS[0].json);
  const [rootName, setRootName] = useState(SAMPLE_JSONS[0].root);
  const [target, setTarget] = useState<SchemaTarget>("zod");
  const [exportTypes, setExportTypes] = useState(true);
  const [optionalAll, setOptionalAll] = useState(false);

  const parsed = useMemo(() => {
    if (!jsonInput.trim()) return { ok: false as const, error: "Paste JSON payload above to generate schemas." };
    try {
      const data = JSON.parse(jsonInput);
      return { ok: true as const, data };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : "Invalid JSON syntax.",
      };
    }
  }, [jsonInput]);

  const generated = useMemo(() => {
    if (!parsed.ok) return "";
    switch (target) {
      case "typescript":
        return buildTsOutput(parsed.data, rootName, exportTypes, optionalAll);
      case "jsonschema":
        return buildJsonSchemaOutput(parsed.data, rootName, optionalAll);
      case "pydantic":
        return buildPydanticOutput(parsed.data, rootName, optionalAll);
      default:
        return buildZodOutput(parsed.data, rootName, exportTypes, optionalAll);
    }
  }, [exportTypes, optionalAll, parsed, rootName, target]);

  const fieldCount = useMemo(() => {
    if (!parsed.ok || !parsed.data || typeof parsed.data !== "object") return 0;
    return Array.isArray(parsed.data) ? parsed.data.length : Object.keys(parsed.data as Record<string, unknown>).length;
  }, [parsed]);

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="JSON payload input"
            meta="Paste any API response to infer Zod, TypeScript, JSON Schema, or Pydantic v2 models"
            actions={
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setJsonInput("")}>
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            }
            footer={
              <PreviewFooter>
                Auto-detects email, URL, ISO datetime, integers & nested objects locally
              </PreviewFooter>
            }
          >
            <textarea
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              rows={9}
              spellCheck={false}
              aria-label="JSON payload"
              placeholder='{"id": 1, "name": "ZestBench"}'
              className="input font-mono text-[12px] leading-relaxed"
            />
            {!parsed.ok && jsonInput.trim() ? (
              <Notice tone="error" className="mt-3">
                {parsed.error}
              </Notice>
            ) : null}
          </PreviewCard>

          <PreviewCard
            title="Generated schema output"
            meta="Switch targets anytime with zero server round-trips"
            actions={
              generated ? (
                <div className="flex items-center gap-1.5">
                  <CopyButton text={generated} label="Copy schema" variant="primary" />
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      downloadText(generated, FILE_EXT[target]);
                      toast(`Downloaded ${FILE_EXT[target]}`);
                    }}
                  >
                    <Download className="h-3.5 w-3.5" /> Save
                  </button>
                </div>
              ) : null
            }
          >
            <Tabs<SchemaTarget>
              value={target}
              onChange={setTarget}
              className="mb-4"
              tabs={[
                { value: "zod", label: "Zod Schema" },
                { value: "typescript", label: "TypeScript" },
                { value: "jsonschema", label: "JSON Schema" },
                { value: "pydantic", label: "Pydantic v2" },
              ]}
            />
            <CodeBlock
              code={generated || "// Fix JSON input to generate schema"}
              label={target.toUpperCase()}
              language={target === "pydantic" ? "python" : target === "jsonschema" ? "json" : "typescript"}
              maxHeight={420}
            />
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="Schema options"
          subtitle="Root name, modifiers & samples"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setJsonInput(SAMPLE_JSONS[0].json);
                setRootName(SAMPLE_JSONS[0].root);
                setExportTypes(true);
                setOptionalAll(false);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Root symbol name">
            <input
              type="text"
              value={rootName}
              onChange={(e) => setRootName(e.target.value)}
              placeholder="UserResponse"
              className="input font-mono text-xs font-bold"
            />
          </ControlSection>

          <ControlSection title="Inference rules">
            {target === "zod" || target === "typescript" ? (
              <Toggle
                label="Add export keyword"
                hint="Prefix declarations with export"
                checked={exportTypes}
                onChange={setExportTypes}
              />
            ) : null}
            <Toggle
              label="Mark fields optional"
              hint="Allow missing keys in partial payloads"
              checked={optionalAll}
              onChange={setOptionalAll}
            />
          </ControlSection>

          <ControlSection title="Sample payloads">
            <div className="grid grid-cols-1 gap-1.5">
              {SAMPLE_JSONS.map((s) => (
                <button
                  key={s.name}
                  type="button"
                  onClick={() => {
                    setJsonInput(s.json);
                    setRootName(s.root);
                  }}
                  className="rounded-xl border border-line bg-panel px-3 py-2 text-left text-xs font-bold text-ink transition hover:border-accent hover:text-accent"
                >
                  {s.name}
                </button>
              ))}
            </div>
          </ControlSection>

          <ControlSection title="Stats">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Top keys" value={fieldCount} />
              <MiniStat label="Lines" value={generated ? generated.split("\n").length : 0} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
