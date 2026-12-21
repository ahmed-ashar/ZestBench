"use client";

import { AlignCenter, AlignLeft, AlignRight, Download, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { CodeBlock, CopyButton, Tabs, useToast } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { downloadText } from "@/lib/utils";

type Align = "left" | "center" | "right";
type OutTab = "markdown" | "html" | "ascii" | "latex";

const INITIAL_GRID: string[][] = [
  ["Tool", "Category", "Runtime", "Price"],
  ["Python Compiler", "Compilers", "Python 3.12", "Free"],
  ["Invoice Generator", "Utility", "Client PDF", "Free"],
  ["Mermaid Studio", "Developer", "Browser SVG", "Free"],
];

const INITIAL_ALIGN: Align[] = ["left", "left", "center", "right"];

function buildMarkdown(rows: string[][], aligns: Align[]): string {
  if (rows.length === 0) return "";
  const cols = rows[0].length;
  const widths = Array.from({ length: cols }, (_, c) =>
    Math.max(3, ...rows.map((r) => (r[c] ?? "").length)),
  );
  const padCell = (text: string, w: number, align: Align) => {
    const clean = text.replace(/\|/g, "\\|");
    const diff = Math.max(0, w - clean.length);
    if (align === "right") return " ".repeat(diff) + clean;
    if (align === "center") {
      const left = Math.floor(diff / 2);
      return " ".repeat(left) + clean + " ".repeat(diff - left);
    }
    return clean + " ".repeat(diff);
  };

  const sep = widths.map((w, i) => {
    const a = aligns[i] ?? "left";
    if (a === "center") return `:${"-".repeat(Math.max(1, w - 2))}:`;
    if (a === "right") return `${"-".repeat(Math.max(2, w - 1))}:`;
    return `:${"-".repeat(Math.max(2, w - 1))}`;
  });

  const formatRow = (row: string[]) =>
    `| ${row.map((cell, c) => padCell(cell ?? "", widths[c], aligns[c] ?? "left")).join(" | ")} |`;

  return [formatRow(rows[0]), `| ${sep.join(" | ")} |`, ...rows.slice(1).map(formatRow)].join("\n");
}

function buildHtmlTable(rows: string[][], aligns: Align[]): string {
  if (rows.length === 0) return "";
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const ths = rows[0]
    .map((c, i) => `      <th style="text-align:${aligns[i] ?? "left"}">${esc(c)}</th>`)
    .join("\n");
  const trs = rows
    .slice(1)
    .map(
      (r) =>
        `    <tr>\n${r.map((c, i) => `      <td style="text-align:${aligns[i] ?? "left"}">${esc(c)}</td>`).join("\n")}\n    </tr>`,
    )
    .join("\n");
  return `<table>\n  <thead>\n    <tr>\n${ths}\n    </tr>\n  </thead>\n  <tbody>\n${trs}\n  </tbody>\n</table>`;
}

function buildAsciiTable(rows: string[][], aligns: Align[]): string {
  if (rows.length === 0) return "";
  const cols = rows[0].length;
  const widths = Array.from({ length: cols }, (_, c) =>
    Math.max(3, ...rows.map((r) => (r[c] ?? "").length)),
  );
  const border = `+${widths.map((w) => "-".repeat(w + 2)).join("+")}+`;
  const pad = (val: string, w: number, align: Align) => {
    const diff = Math.max(0, w - val.length);
    if (align === "right") return " ".repeat(diff) + val;
    if (align === "center") {
      const l = Math.floor(diff / 2);
      return " ".repeat(l) + val + " ".repeat(diff - l);
    }
    return val + " ".repeat(diff);
  };
  const renderRow = (r: string[]) =>
    `| ${r.map((c, i) => pad(c ?? "", widths[i], aligns[i] ?? "left")).join(" | ")} |`;

  return [border, renderRow(rows[0]), border, ...rows.slice(1).map(renderRow), border].join("\n");
}

function buildLatexTable(rows: string[][], aligns: Align[]): string {
  if (rows.length === 0) return "";
  const spec = aligns.map((a) => (a === "center" ? "c" : a === "right" ? "r" : "l")).join(" | ");
  const esc = (s: string) => s.replace(/([&%$#_{}])/g, "\\$1");
  const header = rows[0].map((c) => `\\textbf{${esc(c)}}`).join(" & ") + " \\\\";
  const body = rows
    .slice(1)
    .map((r) => `  ${r.map(esc).join(" & ")} \\\\`)
    .join("\n");
  return `\\begin{tabular}{| ${spec} |}\n  \\hline\n  ${header}\n  \\hline\n${body}\n  \\hline\n\\end{tabular}`;
}

export function MarkdownTableTool() {
  const toast = useToast();
  const [rows, setRows] = useState<string[][]>(INITIAL_GRID);
  const [aligns, setAligns] = useState<Align[]>(INITIAL_ALIGN);
  const [tab, setTab] = useState<OutTab>("markdown");
  const [pasteBox, setPasteBox] = useState("");

  const colCount = rows[0]?.length ?? 0;

  const updateCell = (r: number, c: number, val: string) => {
    setRows((prev) => prev.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? val : cell)) : row)));
  };

  const addRow = () => {
    setRows((prev) => [...prev, Array.from({ length: colCount }, () => "")]);
  };

  const removeRow = (rIdx: number) => {
    if (rows.length <= 2) return;
    setRows((prev) => prev.filter((_, idx) => idx !== rIdx));
  };

  const addCol = () => {
    if (colCount >= 8) return;
    setRows((prev) => prev.map((r, ri) => [...r, ri === 0 ? `Col ${colCount + 1}` : ""]));
    setAligns((prev) => [...prev, "left"]);
  };

  const removeCol = (cIdx: number) => {
    if (colCount <= 2) return;
    setRows((prev) => prev.map((r) => r.filter((_, idx) => idx !== cIdx)));
    setAligns((prev) => prev.filter((_, idx) => idx !== cIdx));
  };

  const cycleAlign = (cIdx: number) => {
    const order: Align[] = ["left", "center", "right"];
    setAligns((prev) =>
      prev.map((a, i) => (i === cIdx ? order[(order.indexOf(a) + 1) % order.length] : a)),
    );
  };

  const importPasted = () => {
    const lines = pasteBox
      .trim()
      .split(/\r?\n/)
      .filter((l) => l.trim().length > 0);
    if (lines.length < 1) return;
    const delim = lines[0].includes("\t") ? "\t" : ",";
    const parsed = lines.map((l) => l.split(delim).map((s) => s.trim()));
    const maxCols = Math.min(8, Math.max(2, ...parsed.map((r) => r.length)));
    const normalized = parsed.map((r) =>
      Array.from({ length: maxCols }, (_, i) => r[i] ?? ""),
    );
    if (normalized.length === 1) normalized.push(Array.from({ length: maxCols }, () => ""));
    setRows(normalized);
    setAligns(Array.from({ length: maxCols }, () => "left"));
    setPasteBox("");
    toast(`Imported ${normalized.length - 1} rows × ${maxCols} columns`);
  };

  const output = useMemo(() => {
    if (tab === "html") return buildHtmlTable(rows, aligns);
    if (tab === "ascii") return buildAsciiTable(rows, aligns);
    if (tab === "latex") return buildLatexTable(rows, aligns);
    return buildMarkdown(rows, aligns);
  }, [aligns, rows, tab]);

  const ext = tab === "html" ? "html" : tab === "latex" ? "tex" : tab === "ascii" ? "txt" : "md";

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="Visual table spreadsheet editor"
            meta="Edit cells inline, toggle column alignments, or paste straight from Excel / Google Sheets"
            actions={
              <div className="flex flex-wrap items-center gap-1.5">
                <button type="button" onClick={addRow} className="btn btn-sm">
                  <Plus className="h-3.5 w-3.5" /> Row
                </button>
                <button type="button" onClick={addCol} disabled={colCount >= 8} className="btn btn-sm">
                  <Plus className="h-3.5 w-3.5" /> Column
                </button>
              </div>
            }
            footer={
              <PreviewFooter>
                {rows.length - 1} data rows × {colCount} columns · Instant Markdown, HTML, ASCII & LaTeX
              </PreviewFooter>
            }
          >
            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full border-collapse text-xs">
                <thead className="border-b border-line bg-panel-2">
                  <tr>
                    <th className="w-8 px-2 py-2 text-center font-mono text-[10px] text-muted">#</th>
                    {rows[0].map((_, cIdx) => {
                      const a = aligns[cIdx] ?? "left";
                      return (
                        <th key={cIdx} className="px-2 py-1.5">
                          <div className="flex items-center justify-between gap-1">
                            <button
                              type="button"
                              onClick={() => cycleAlign(cIdx)}
                              title={`Alignment: ${a} (click to cycle)`}
                              className="inline-flex items-center gap-1 rounded border border-line bg-panel px-1.5 py-0.5 font-mono text-[10px] text-muted hover:text-accent"
                            >
                              {a === "center" ? (
                                <AlignCenter className="h-3 w-3" />
                              ) : a === "right" ? (
                                <AlignRight className="h-3 w-3" />
                              ) : (
                                <AlignLeft className="h-3 w-3" />
                              )}
                              {a}
                            </button>
                            <button
                              type="button"
                              disabled={colCount <= 2}
                              onClick={() => removeCol(cIdx)}
                              aria-label="Remove column"
                              className="rounded p-0.5 text-muted hover:text-red-500 disabled:opacity-30"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </th>
                      );
                    })}
                    <th className="w-8" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((row, rIdx) => (
                    <tr key={rIdx} className={rIdx === 0 ? "bg-brand-50/40 dark:bg-brand-500/10" : ""}>
                      <td className="px-2 py-1.5 text-center font-mono text-[10px] font-bold text-muted">
                        {rIdx === 0 ? "H" : rIdx}
                      </td>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="p-1.5">
                          <input
                            type="text"
                            value={cell}
                            onChange={(e) => updateCell(rIdx, cIdx, e.target.value)}
                            placeholder={rIdx === 0 ? `Header ${cIdx + 1}` : "Value"}
                            className={`input !h-8 !px-2 text-xs ${rIdx === 0 ? "font-bold" : ""}`}
                          />
                        </td>
                      ))}
                      <td className="px-1.5 text-center">
                        {rIdx > 0 ? (
                          <button
                            type="button"
                            disabled={rows.length <= 2}
                            onClick={() => removeRow(rIdx)}
                            aria-label="Remove row"
                            className="rounded p-1 text-muted hover:text-red-500 disabled:opacity-30"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </PreviewCard>

          <PreviewCard
            title="Generated table output"
            meta="Copy clean GFM Markdown, HTML, ASCII box diagram, or LaTeX"
            actions={
              <div className="flex items-center gap-1.5">
                <CopyButton text={output} label="Copy" variant="primary" />
                <button
                  type="button"
                  onClick={() => {
                    downloadText(output, `zestbench-table.${ext}`);
                    toast(`Downloaded zestbench-table.${ext}`);
                  }}
                  className="btn btn-sm"
                >
                  <Download className="h-3.5 w-3.5" /> .{ext}
                </button>
              </div>
            }
          >
            <Tabs<OutTab>
              value={tab}
              onChange={setTab}
              className="mb-3"
              tabs={[
                { value: "markdown", label: "Markdown" },
                { value: "html", label: "HTML" },
                { value: "ascii", label: "ASCII Box" },
                { value: "latex", label: "LaTeX" },
              ]}
            />
            <CodeBlock code={output} label={tab.toUpperCase()} language={tab} maxHeight={340} />
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="Table tools"
          subtitle="Import from Sheets & stats"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setRows(INITIAL_GRID);
                setAligns(INITIAL_ALIGN);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Paste from Excel / CSV">
            <textarea
              rows={4}
              value={pasteBox}
              onChange={(e) => setPasteBox(e.target.value)}
              placeholder={"Name\tRole\tCity\nAli\tDev\tKarachi"}
              className="input font-mono text-[11px]"
            />
            <button
              type="button"
              disabled={!pasteBox.trim()}
              onClick={importPasted}
              className="btn btn-primary btn-sm w-full"
            >
              Import into Grid
            </button>
          </ControlSection>

          <ControlSection title="Dimensions">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Rows" value={rows.length - 1} />
              <MiniStat label="Columns" value={colCount} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
