"use client";

import { Download, Plus, RefreshCw, RotateCcw, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import {
  CodeBlock,
  CopyButton,
  SelectField,
  Slider,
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
import { downloadText, seededRandom } from "@/lib/utils";

type FieldType =
  | "id"
  | "uuid"
  | "fullName"
  | "email"
  | "phone"
  | "city"
  | "company"
  | "jobTitle"
  | "price"
  | "integer"
  | "boolean"
  | "date"
  | "status";

type ExportTab = "json" | "csv" | "sql";

interface SchemaField {
  id: number;
  name: string;
  type: FieldType;
}

const FIELD_TYPES: Array<{ value: FieldType; label: string }> = [
  { value: "id", label: "Auto ID (1..N)" },
  { value: "uuid", label: "UUID v4" },
  { value: "fullName", label: "Full Name" },
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone" },
  { value: "city", label: "City" },
  { value: "company", label: "Company" },
  { value: "jobTitle", label: "Job Title" },
  { value: "price", label: "Price (USD)" },
  { value: "integer", label: "Integer (1–1000)" },
  { value: "boolean", label: "Boolean" },
  { value: "date", label: "ISO Date" },
  { value: "status", label: "Status Enum" },
];

const FIRST_NAMES = ["Amina", "Bilal", "Sara", "Usman", "Zainab", "Omar", "Hina", "Alex", "Maya", "Liam", "Nadia", "Tariq"];
const LAST_NAMES = ["Khan", "Ahmed", "Tariq", "Ali", "Malik", "Rivera", "Chen", "Patel", "Hassan", "Sheikh", "Raza", "Noor"];
const CITIES = ["Karachi", "Lahore", "Islamabad", "Dubai", "London", "Toronto", "New York", "Berlin", "Tokyo", "Singapore"];
const COMPANIES = ["ZestBench Labs", "Northstar Tech", "Crescent Cloud", "Apex Systems", "Pulse Digital", "Vertex AI", "Orbit Commerce", "Signal Studio"];
const JOBS = ["Frontend Engineer", "Backend Developer", "Product Designer", "Data Analyst", "DevOps Engineer", "QA Lead", "Full-Stack Developer"];
const STATUSES = ["active", "pending", "completed", "archived"];

const INITIAL_FIELDS: SchemaField[] = [
  { id: 1, name: "id", type: "id" },
  { id: 2, name: "name", type: "fullName" },
  { id: 3, name: "email", type: "email" },
  { id: 4, name: "city", type: "city" },
  { id: 5, name: "plan_price", type: "price" },
  { id: 6, name: "status", type: "status" },
];

function makeUuid(rand: () => number): string {
  const hex = () => Math.floor(rand() * 16).toString(16);
  const seg = (n: number) => Array.from({ length: n }, hex).join("");
  return `${seg(8)}-${seg(4)}-4${seg(3)}-${["8", "9", "a", "b"][Math.floor(rand() * 4)]}${seg(3)}-${seg(12)}`;
}

export function MockDataTool() {
  const toast = useToast();
  const [fields, setFields] = useState<SchemaField[]>(INITIAL_FIELDS);
  const [rowsCount, setRowsCount] = useState(12);
  const [seed, setSeed] = useState(2026);
  const [tableName, setTableName] = useState("mock_users");
  const [tab, setTab] = useState<ExportTab>("json");

  const records = useMemo(() => {
    const rand = seededRandom(seed);
    const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];

    return Array.from({ length: rowsCount }, (_, rowIdx) => {
      const first = pick(FIRST_NAMES);
      const last = pick(LAST_NAMES);
      const record: Record<string, string | number | boolean> = {};

      for (const field of fields) {
        const key = field.name.trim() || `field_${field.id}`;
        switch (field.type) {
          case "id":
            record[key] = rowIdx + 1;
            break;
          case "uuid":
            record[key] = makeUuid(rand);
            break;
          case "fullName":
            record[key] = `${first} ${last}`;
            break;
          case "email":
            record[key] = `${first.toLowerCase()}.${last.toLowerCase()}${rowIdx + 1}@example.com`;
            break;
          case "phone":
            record[key] = `+92-3${Math.floor(rand() * 5)}0-${Math.floor(1000000 + rand() * 8999999)}`;
            break;
          case "city":
            record[key] = pick(CITIES);
            break;
          case "company":
            record[key] = pick(COMPANIES);
            break;
          case "jobTitle":
            record[key] = pick(JOBS);
            break;
          case "price":
            record[key] = Number((9 + rand() * 490).toFixed(2));
            break;
          case "integer":
            record[key] = Math.floor(1 + rand() * 999);
            break;
          case "boolean":
            record[key] = rand() > 0.35;
            break;
          case "date": {
            const day = String(1 + Math.floor(rand() * 28)).padStart(2, "0");
            const mon = String(1 + Math.floor(rand() * 12)).padStart(2, "0");
            record[key] = `2026-${mon}-${day}`;
            break;
          }
          case "status":
            record[key] = pick(STATUSES);
            break;
        }
      }
      return record;
    });
  }, [fields, rowsCount, seed]);

  const jsonOutput = useMemo(() => JSON.stringify(records, null, 2), [records]);

  const csvOutput = useMemo(() => {
    if (records.length === 0) return "";
    const keys = Object.keys(records[0]);
    const esc = (v: unknown) => {
      const s = String(v ?? "");
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return [keys.join(","), ...records.map((r) => keys.map((k) => esc(r[k])).join(","))].join("\n");
  }, [records]);

  const sqlOutput = useMemo(() => {
    if (records.length === 0) return "";
    const safeTable = (tableName.trim() || "mock_data").replace(/[^a-zA-Z0-9_]/g, "_");
    const keys = Object.keys(records[0]);
    const cols = keys.map((k) => `"${k}"`).join(", ");
    return records
      .map((r) => {
        const vals = keys
          .map((k) => {
            const v = r[k];
            if (typeof v === "number" || typeof v === "boolean") return String(v);
            return `'${String(v).replace(/'/g, "''")}'`;
          })
          .join(", ");
        return `INSERT INTO ${safeTable} (${cols}) VALUES (${vals});`;
      })
      .join("\n");
  }, [records, tableName]);

  const activeText = tab === "csv" ? csvOutput : tab === "sql" ? sqlOutput : jsonOutput;

  const addField = () => {
    const nextId = Math.max(0, ...fields.map((f) => f.id)) + 1;
    setFields((prev) => [...prev, { id: nextId, name: `field_${nextId}`, type: "company" }]);
  };

  const updateField = (id: number, patch: Partial<SchemaField>) => {
    setFields((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  };

  const removeField = (id: number) => {
    if (fields.length <= 1) return;
    setFields((prev) => prev.filter((f) => f.id !== id));
  };

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="Schema field builder"
            meta="Customize column names and data generators — deterministic & seeded"
            actions={
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSeed((s) => s + 17)}
                  className="btn btn-sm"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> New seed
                </button>
                <button type="button" onClick={addField} className="btn btn-primary btn-sm">
                  <Plus className="h-3.5 w-3.5" /> Add field
                </button>
              </div>
            }
            footer={
              <PreviewFooter>
                Seed #{seed} · {rowsCount} generated rows · Reproducible client-side dataset
              </PreviewFooter>
            }
          >
            <div className="space-y-2">
              {fields.map((field) => (
                <div
                  key={field.id}
                  className="grid grid-cols-1 gap-2 rounded-xl border border-line bg-panel-2 p-2.5 sm:grid-cols-[minmax(0,1fr)_200px_auto]"
                >
                  <input
                    type="text"
                    value={field.name}
                    onChange={(e) => updateField(field.id, { name: e.target.value })}
                    placeholder="field_name"
                    className="input font-mono text-xs font-bold"
                    aria-label="Field name"
                  />
                  <SelectField
                    value={field.type}
                    onChange={(v) => updateField(field.id, { type: v as FieldType })}
                    options={FIELD_TYPES}
                  />
                  <button
                    type="button"
                    disabled={fields.length <= 1}
                    onClick={() => removeField(field.id)}
                    aria-label="Remove field"
                    className="icon-btn h-9 w-9 hover:!border-red-400 hover:!text-red-500 disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </PreviewCard>

          <PreviewCard
            title="Generated dataset"
            meta="Switch between JSON, CSV, and SQL INSERT statements"
            actions={
              <div className="flex items-center gap-1.5">
                <CopyButton text={activeText} label={`Copy ${tab.toUpperCase()}`} variant="primary" />
                <button
                  type="button"
                  onClick={() => {
                    downloadText(activeText, `mock-dataset.${tab}`);
                    toast(`Downloaded mock-dataset.${tab}`);
                  }}
                  className="btn btn-sm"
                >
                  <Download className="h-3.5 w-3.5" /> .{tab}
                </button>
              </div>
            }
          >
            <Tabs<ExportTab>
              value={tab}
              onChange={setTab}
              className="mb-4"
              tabs={[
                { value: "json", label: "JSON", count: rowsCount },
                { value: "csv", label: "CSV" },
                { value: "sql", label: "SQL INSERT" },
              ]}
            />
            <CodeBlock
              code={activeText}
              label={tab.toUpperCase()}
              language={tab}
              maxHeight={420}
            />
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="Generator settings"
          subtitle="Row count, seed & SQL table"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setFields(INITIAL_FIELDS);
                setRowsCount(12);
                setSeed(2026);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Volume & seed">
            <Slider
              label="Row count"
              value={rowsCount}
              min={1}
              max={200}
              step={1}
              onChange={setRowsCount}
            />
            <div className="space-y-1.5">
              <label htmlFor="sql-table" className="field-label">
                SQL Table Name
              </label>
              <input
                id="sql-table"
                type="text"
                value={tableName}
                onChange={(e) => setTableName(e.target.value)}
                className="input font-mono text-xs"
              />
            </div>
          </ControlSection>

          <ControlSection title="Summary">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Fields" value={fields.length} />
              <MiniStat label="Rows" value={rowsCount} />
              <MiniStat label="Seed" value={`#${seed}`} />
              <MiniStat label="Format" value={tab.toUpperCase()} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
