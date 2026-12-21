"use client";

import { ArrowUpDown, Download, RotateCcw, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import {
  CodeBlock,
  CopyButton,
  Segmented,
  Tabs,
  Toggle,
  UploadZone,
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

type OutputTab = "table" | "json" | "sql" | "csv";
type DelimiterChoice = "auto" | "," | "\t" | ";" | "|";

const SAMPLE_CSV = `id,name,role,city,salary_usd
1,  Amina Tariq ,Frontend Engineer,Karachi,4200
2,Bilal Ahmed,Backend Engineer,Lahore,4600
3,Sara Khan,Product Designer,Islamabad,3900
2,Bilal Ahmed,Backend Engineer,Lahore,4600
,,,,
4,"Zainab, M.",Data Analyst,Dubai,5100
5,Usman Ali,DevOps Lead,London,6400`;

function detectDelimiter(text: string): string {
  const firstLine = text.split(/\r?\n/).find((l) => l.trim().length > 0) ?? "";
  const candidates = [",", "\t", ";", "|"];
  let best = ",";
  let bestCount = -1;
  for (const cand of candidates) {
    const count = firstLine.split(cand).length - 1;
    if (count > bestCount) {
      bestCount = count;
      best = cand;
    }
  }
  return bestCount > 0 ? best : ",";
}

function parseDelimited(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (ch === "\r") {
      // ignore CR
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

function escapeCsvCell(val: string, delim: string): string {
  if (val.includes('"') || val.includes("\n") || val.includes(delim)) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

function toSqlValue(val: string): string {
  if (val === "") return "NULL";
  if (/^-?\d+(\.\d+)?$/.test(val)) return val;
  return `'${val.replace(/'/g, "''")}'`;
}

export function CsvViewerTool() {
  const toast = useToast();
  const [rawInput, setRawInput] = useState(SAMPLE_CSV);
  const [delimiterChoice, setDelimiterChoice] = useState<DelimiterChoice>("auto");
  const [trimCells, setTrimCells] = useState(true);
  const [removeEmpty, setRemoveEmpty] = useState(true);
  const [deduplicate, setDeduplicate] = useState(false);
  const [tableName, setTableName] = useState("employees");
  const [search, setSearch] = useState("");
  const [sortCol, setSortCol] = useState<number | null>(null);
  const [sortAsc, setSortAsc] = useState(true);
  const [tab, setTab] = useState<OutputTab>("table");

  const activeDelimiter = useMemo(
    () => (delimiterChoice === "auto" ? detectDelimiter(rawInput) : delimiterChoice),
    [delimiterChoice, rawInput],
  );

  const parsed = useMemo(() => {
    const rawRows = parseDelimited(rawInput, activeDelimiter);
    if (rawRows.length === 0) return { headers: [] as string[], rows: [] as string[][], removedCount: 0 };

    const headers = rawRows[0].map((h, i) => {
      const cleaned = trimCells ? h.trim() : h;
      return cleaned || `column_${i + 1}`;
    });

    let body = rawRows.slice(1).map((r) =>
      headers.map((_, idx) => {
        const val = r[idx] ?? "";
        return trimCells ? val.trim() : val;
      }),
    );

    const beforeCount = body.length;
    if (removeEmpty) {
      body = body.filter((r) => r.some((c) => c.trim().length > 0));
    }
    if (deduplicate) {
      const seen = new Set<string>();
      body = body.filter((r) => {
        const key = JSON.stringify(r);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }

    return {
      headers,
      rows: body,
      removedCount: Math.max(0, beforeCount - body.length),
    };
  }, [activeDelimiter, deduplicate, rawInput, removeEmpty, trimCells]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = q
      ? parsed.rows.filter((r) => r.some((cell) => cell.toLowerCase().includes(q)))
      : [...parsed.rows];

    if (sortCol !== null && sortCol < parsed.headers.length) {
      list.sort((a, b) => {
        const av = a[sortCol] ?? "";
        const bv = b[sortCol] ?? "";
        const an = Number(av);
        const bn = Number(bv);
        const cmp =
          av !== "" && bv !== "" && Number.isFinite(an) && Number.isFinite(bn)
            ? an - bn
            : av.localeCompare(bv);
        return sortAsc ? cmp : -cmp;
      });
    }
    return list;
  }, [parsed.headers.length, parsed.rows, search, sortAsc, sortCol]);

  const jsonOutput = useMemo(() => {
    const records = filteredRows.map((row) => {
      const obj: Record<string, string | number | null> = {};
      parsed.headers.forEach((h, idx) => {
        const raw = row[idx] ?? "";
        if (raw === "") obj[h] = null;
        else if (/^-?\d+(\.\d+)?$/.test(raw)) obj[h] = Number(raw);
        else obj[h] = raw;
      });
      return obj;
    });
    return JSON.stringify(records, null, 2);
  }, [filteredRows, parsed.headers]);

  const sqlOutput = useMemo(() => {
    const safeTable = (tableName.trim() || "imported_rows").replace(/[^a-zA-Z0-9_]/g, "_");
    if (parsed.headers.length === 0 || filteredRows.length === 0) {
      return `-- No rows to export into ${safeTable}`;
    }
    const cols = parsed.headers.map((h) => `"${h.replace(/"/g, '""')}"`).join(", ");
    return filteredRows
      .map((r) => `INSERT INTO ${safeTable} (${cols}) VALUES (${r.map(toSqlValue).join(", ")});`)
      .join("\n");
  }, [filteredRows, parsed.headers, tableName]);

  const cleanedCsvOutput = useMemo(() => {
    if (parsed.headers.length === 0) return "";
    const delim = activeDelimiter;
    return [
      parsed.headers.map((h) => escapeCsvCell(h, delim)).join(delim),
      ...filteredRows.map((r) => r.map((c) => escapeCsvCell(c, delim)).join(delim)),
    ].join("\n");
  }, [activeDelimiter, filteredRows, parsed.headers]);

  const handleUpload = (files: File[]) => {
    const file = files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setRawInput(reader.result);
        setSortCol(null);
        toast(`Loaded ${file.name}`);
      }
    };
    reader.readAsText(file);
  };

  const toggleSort = (colIdx: number) => {
    if (sortCol === colIdx) {
      setSortAsc((prev) => !prev);
    } else {
      setSortCol(colIdx);
      setSortAsc(true);
    }
  };

  const activeExportText =
    tab === "json" ? jsonOutput : tab === "sql" ? sqlOutput : cleanedCsvOutput;
  const activeExportExt = tab === "json" ? "json" : tab === "sql" ? "sql" : "csv";

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="CSV / TSV data input"
            meta="Paste tabular data or drop a local .csv / .tsv file"
            actions={
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setRawInput("")}
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            }
            footer={
              <PreviewFooter>
                Detected delimiter: {activeDelimiter === "\t" ? "TAB" : `"${activeDelimiter}"`} · 100% client-side
              </PreviewFooter>
            }
          >
            <textarea
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              rows={6}
              spellCheck={false}
              aria-label="CSV input"
              placeholder="name,email,role&#10;Alice,alice@example.com,Engineer"
              className="input font-mono text-[12px] leading-relaxed"
            />
            <div className="mt-3">
              <UploadZone
                onFiles={handleUpload}
                accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values"
                maxSizeMB={10}
                compact
                title="Drop a .csv or .tsv file"
                hint="CSV, TSV, or delimited text up to 10 MB"
              />
            </div>
          </PreviewCard>

          <PreviewCard
            title="Interactive table & converted exports"
            meta="Search, click headers to sort, and copy or download JSON, SQL, or cleaned CSV"
            actions={
              <div className="flex items-center gap-1.5">
                <CopyButton text={activeExportText} label={`Copy ${activeExportExt.toUpperCase()}`} variant="primary" />
                <button
                  type="button"
                  disabled={!activeExportText}
                  onClick={() => {
                    downloadText(activeExportText, `zestbench-export.${activeExportExt}`);
                    toast(`Downloaded .${activeExportExt}`);
                  }}
                  className="btn btn-sm"
                >
                  <Download className="h-3.5 w-3.5" /> .{activeExportExt}
                </button>
              </div>
            }
          >
            <Tabs<OutputTab>
              value={tab}
              onChange={setTab}
              className="mb-4"
              tabs={[
                { value: "table", label: "Table View", count: filteredRows.length },
                { value: "json", label: "JSON" },
                { value: "sql", label: "SQL INSERT" },
                { value: "csv", label: "Cleaned CSV" },
              ]}
            />

            {tab === "table" ? (
              <div className="space-y-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter rows across all columns…"
                    className="input pl-8 text-xs"
                  />
                </div>

                {parsed.headers.length > 0 ? (
                  <div className="max-h-[380px] overflow-auto rounded-xl border border-line">
                    <table className="w-full text-left font-mono text-xs">
                      <thead className="sticky top-0 border-b border-line bg-panel-2 text-[10px] uppercase text-muted">
                        <tr>
                          <th className="px-3 py-2">#</th>
                          {parsed.headers.map((header, idx) => (
                            <th key={`${header}-${idx}`} className="px-3 py-2">
                              <button
                                type="button"
                                onClick={() => toggleSort(idx)}
                                className="inline-flex items-center gap-1 font-bold hover:text-ink"
                              >
                                {header}
                                <ArrowUpDown className="h-3 w-3 opacity-60" />
                              </button>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {filteredRows.slice(0, 200).map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-panel-2/60">
                            <td className="px-3 py-2 text-muted">{rIdx + 1}</td>
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="whitespace-nowrap px-3 py-2 text-ink">
                                {cell || <span className="text-muted">—</span>}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-xs text-muted">Paste or upload CSV data above to inspect rows.</p>
                )}
              </div>
            ) : null}

            {tab === "json" ? (
              <CodeBlock code={jsonOutput} label="JSON" language="json" maxHeight={400} />
            ) : null}

            {tab === "sql" ? (
              <CodeBlock code={sqlOutput} label="SQL INSERT" language="sql" maxHeight={400} />
            ) : null}

            {tab === "csv" ? (
              <CodeBlock code={cleanedCsvOutput || "// Empty"} label="CLEANED CSV" language="csv" maxHeight={400} />
            ) : null}
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="Cleaner & format"
          subtitle="Delimiter, cleanup rules & SQL table"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setRawInput(SAMPLE_CSV);
                setDelimiterChoice("auto");
                setTrimCells(true);
                setRemoveEmpty(true);
                setDeduplicate(false);
                setSearch("");
                setSortCol(null);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Delimiter">
            <Segmented<DelimiterChoice>
              ariaLabel="CSV delimiter"
              value={delimiterChoice}
              onChange={setDelimiterChoice}
              options={[
                { value: "auto", label: "Auto" },
                { value: ",", label: "," },
                { value: "\t", label: "Tab" },
                { value: ";", label: ";" },
                { value: "|", label: "|" },
              ]}
            />
          </ControlSection>

          <ControlSection title="One-click cleanup">
            <Toggle
              label="Trim whitespace"
              hint="Strips leading/trailing spaces in every cell"
              checked={trimCells}
              onChange={setTrimCells}
            />
            <Toggle
              label="Remove empty rows"
              hint="Drops blank lines and empty comma rows"
              checked={removeEmpty}
              onChange={setRemoveEmpty}
            />
            <Toggle
              label="Deduplicate rows"
              hint="Removes exact duplicate data rows"
              checked={deduplicate}
              onChange={setDeduplicate}
            />
          </ControlSection>

          <ControlSection title="SQL table name">
            <input
              type="text"
              value={tableName}
              onChange={(e) => setTableName(e.target.value)}
              placeholder="employees"
              className="input font-mono text-xs"
            />
          </ControlSection>

          <ControlSection title="Dataset stats">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Columns" value={parsed.headers.length} />
              <MiniStat label="Rows" value={filteredRows.length} />
              <MiniStat label="Cleaned out" value={parsed.removedCount} />
              <MiniStat
                label="Delimiter"
                value={activeDelimiter === "\t" ? "TAB" : activeDelimiter}
              />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
