"use client";

import { Download, RotateCcw, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import {
  CodeBlock,
  CopyButton,
  Notice,
  Segmented,
  Tabs,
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

type InputFormat = "env" | "json" | "yaml" | "toml";
type OutputFormat = "json" | "yaml" | "toml" | "env" | "env_example";

const SAMPLES: Record<InputFormat, string> = {
  env: `APP_NAME=ZestBench
APP_ENV=production
PORT=3000
ENABLE_WASM=true
DATABASE_URL=postgres://user:pass@localhost:5432/zestbench
API_SECRET_KEY=demo_replace_me_12345`,
  json: JSON.stringify(
    {
      app: { name: "ZestBench", env: "production", port: 3000, localFirst: true },
      database: { host: "localhost", port: 5432, url: "postgres://user:pass@localhost/app" },
      secrets: { jwtToken: "demo_jwt_placeholder" },
    },
    null,
    2,
  ),
  yaml: `app:
  name: ZestBench
  env: production
  port: 3000
  localFirst: true
database:
  host: localhost
  port: 5432`,
  toml: `app_name = "ZestBench"
port = 3000
local_first = true

[database]
host = "localhost"
port = 5432`,
};

function parseScalar(raw: string): unknown {
  const s = raw.trim();
  if (s === "true") return true;
  if (s === "false") return false;
  if (s === "null" || s === "~") return null;
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  return s;
}

function parseEnv(raw: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const line of raw.split(/\r?\n/)) {
    const clean = line.trim();
    if (!clean || clean.startsWith("#")) continue;
    const eq = clean.indexOf("=");
    if (eq <= 0) continue;
    const key = clean.slice(0, eq).replace(/^export\s+/, "").trim();
    const val = clean.slice(eq + 1).trim();
    out[key] = parseScalar(val);
  }
  return out;
}

function parseToml(raw: string): Record<string, unknown> {
  const root: Record<string, unknown> = {};
  let current: Record<string, unknown> = root;
  for (const line of raw.split(/\r?\n/)) {
    const clean = line.replace(/\s+#.*$/, "").trim();
    if (!clean || clean.startsWith("#")) continue;
    const section = clean.match(/^\[([^\]]+)\]$/);
    if (section) {
      const name = section[1].trim();
      if (!root[name] || typeof root[name] !== "object") root[name] = {};
      current = root[name] as Record<string, unknown>;
      continue;
    }
    const eq = clean.indexOf("=");
    if (eq > 0) {
      const key = clean.slice(0, eq).trim();
      const val = clean.slice(eq + 1).trim();
      current[key] = parseScalar(val);
    }
  }
  return root;
}

function parseSimpleYaml(raw: string): Record<string, unknown> {
  const root: Record<string, unknown> = {};
  const stack: Array<{ indent: number; obj: Record<string, unknown> }> = [{ indent: -1, obj: root }];
  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const indent = line.search(/\S/);
    const content = line.trim();
    const colon = content.indexOf(":");
    if (colon <= 0) continue;
    const key = content.slice(0, colon).trim();
    const rest = content.slice(colon + 1).trim();

    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) {
      stack.pop();
    }
    const parent = stack[stack.length - 1].obj;
    if (rest === "") {
      const child: Record<string, unknown> = {};
      parent[key] = child;
      stack.push({ indent, obj: child });
    } else {
      parent[key] = parseScalar(rest);
    }
  }
  return root;
}

function toYaml(val: unknown, indent = 0): string {
  const pad = "  ".repeat(indent);
  if (val === null) return "null";
  if (typeof val === "boolean" || typeof val === "number") return String(val);
  if (typeof val === "string") return /[:#\-\n"']|^\s|\s$/.test(val) || val === "" ? JSON.stringify(val) : val;
  if (Array.isArray(val)) {
    return val.map((item) => `${pad}- ${toYaml(item, indent + 1)}`).join("\n");
  }
  return Object.entries(val as Record<string, unknown>)
    .map(([k, v]) => {
      if (v && typeof v === "object" && !Array.isArray(v)) {
        return `${pad}${k}:\n${toYaml(v, indent + 1)}`;
      }
      return `${pad}${k}: ${toYaml(v, indent + 1)}`;
    })
    .join("\n");
}

function toToml(obj: Record<string, unknown>): string {
  const scalars: string[] = [];
  const sections: string[] = [];
  const fmt = (v: unknown) =>
    typeof v === "string" ? JSON.stringify(v) : typeof v === "boolean" || typeof v === "number" ? String(v) : JSON.stringify(v);

  for (const [k, v] of Object.entries(obj)) {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const body = Object.entries(v as Record<string, unknown>)
        .map(([ck, cv]) => `${ck} = ${fmt(cv)}`)
        .join("\n");
      sections.push(`[${k}]\n${body}`);
    } else {
      scalars.push(`${k} = ${fmt(v)}`);
    }
  }
  return [...scalars, ...(scalars.length && sections.length ? [""] : []), ...sections].join("\n");
}

function flattenToEnv(obj: Record<string, unknown>, prefix = ""): Array<[string, string]> {
  const rows: Array<[string, string]> = [];
  for (const [k, v] of Object.entries(obj)) {
    const envKey = (prefix ? `${prefix}_${k}` : k).replace(/[^a-zA-Z0-9_]/g, "_").toUpperCase();
    if (v && typeof v === "object" && !Array.isArray(v)) {
      rows.push(...flattenToEnv(v as Record<string, unknown>, envKey));
    } else {
      rows.push([envKey, v === null || v === undefined ? "" : String(v)]);
    }
  }
  return rows;
}

function maskSecretValue(key: string, value: string): string {
  if (/(SECRET|TOKEN|KEY|PASS|PWD|AUTH|DATABASE_URL|URI|PRIVATE)/i.test(key)) {
    return `"<your_${key.toLowerCase()}>"`;
  }
  return /\s/.test(value) ? JSON.stringify(value) : value;
}

const OUT_EXT: Record<OutputFormat, string> = {
  json: "config.json",
  yaml: "config.yaml",
  toml: "config.toml",
  env: ".env",
  env_example: ".env.example",
};

export function ConfigConverterTool() {
  const toast = useToast();
  const [inputFormat, setInputFormat] = useState<InputFormat>("env");
  const [outputFormat, setOutputFormat] = useState<OutputFormat>("json");
  const [rawInput, setRawInput] = useState(SAMPLES.env);

  const parsed = useMemo(() => {
    if (!rawInput.trim()) return { ok: false as const, error: "Paste configuration text above." };
    try {
      let data: Record<string, unknown>;
      if (inputFormat === "json") {
        const obj = JSON.parse(rawInput);
        if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
          throw new Error("Root JSON value must be an object.");
        }
        data = obj as Record<string, unknown>;
      } else if (inputFormat === "env") {
        data = parseEnv(rawInput);
      } else if (inputFormat === "toml") {
        data = parseToml(rawInput);
      } else {
        data = parseSimpleYaml(rawInput);
      }
      return { ok: true as const, data };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : "Could not parse input config.",
      };
    }
  }, [inputFormat, rawInput]);

  const output = useMemo(() => {
    if (!parsed.ok) return "";
    if (outputFormat === "json") return JSON.stringify(parsed.data, null, 2);
    if (outputFormat === "yaml") return toYaml(parsed.data);
    if (outputFormat === "toml") return toToml(parsed.data);
    const flat = flattenToEnv(parsed.data);
    if (outputFormat === "env_example") {
      return flat.map(([k, v]) => `${k}=${maskSecretValue(k, v)}`).join("\n");
    }
    return flat.map(([k, v]) => `${k}=${/\s/.test(v) ? JSON.stringify(v) : v}`).join("\n");
  }, [outputFormat, parsed]);

  const keyCount = parsed.ok ? flattenToEnv(parsed.data).length : 0;

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="Configuration input"
            meta="Convert between .env, JSON, YAML, TOML — plus auto-masked .env.example"
            actions={
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRawInput("")}>
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            }
            footer={
              <PreviewFooter>
                100% browser-side conversion · Secret values never leave your device
              </PreviewFooter>
            }
          >
            <textarea
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              rows={8}
              spellCheck={false}
              aria-label="Configuration source"
              className="input font-mono text-[12px] leading-relaxed"
            />
            {!parsed.ok && rawInput.trim() ? (
              <Notice tone="error" className="mt-3">
                {parsed.error}
              </Notice>
            ) : null}
          </PreviewCard>

          <PreviewCard
            title="Converted config output"
            meta="Switch target format or generate a safe secret-masked .env.example"
            actions={
              output ? (
                <div className="flex items-center gap-1.5">
                  <CopyButton text={output} label="Copy" variant="primary" />
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      downloadText(output, OUT_EXT[outputFormat]);
                      toast(`Downloaded ${OUT_EXT[outputFormat]}`);
                    }}
                  >
                    <Download className="h-3.5 w-3.5" /> Save
                  </button>
                </div>
              ) : null
            }
          >
            <Tabs<OutputFormat>
              value={outputFormat}
              onChange={setOutputFormat}
              className="mb-4"
              tabs={[
                { value: "json", label: "JSON" },
                { value: "yaml", label: "YAML" },
                { value: "toml", label: "TOML" },
                { value: "env", label: ".env" },
                { value: "env_example", label: ".env.example" },
              ]}
            />
            <CodeBlock
              code={output || "// Enter valid config above"}
              label={outputFormat.toUpperCase()}
              language={outputFormat === "json" ? "json" : outputFormat === "yaml" ? "yaml" : "text"}
              maxHeight={380}
            />
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="Format settings"
          subtitle="Source format & sample configs"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setInputFormat("env");
                setRawInput(SAMPLES.env);
                setOutputFormat("json");
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Input format">
            <Segmented<InputFormat>
              ariaLabel="Input config format"
              value={inputFormat}
              onChange={(fmt) => {
                setInputFormat(fmt);
                setRawInput(SAMPLES[fmt]);
              }}
              className="grid grid-cols-2"
              options={[
                { value: "env", label: ".env" },
                { value: "json", label: "JSON" },
                { value: "yaml", label: "YAML" },
                { value: "toml", label: "TOML" },
              ]}
            />
          </ControlSection>

          <ControlSection title="Stats">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Keys" value={keyCount} />
              <MiniStat label="Output" value={OUT_EXT[outputFormat]} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
