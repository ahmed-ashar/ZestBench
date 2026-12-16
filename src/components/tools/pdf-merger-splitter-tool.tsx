"use client";

import { ArrowDown, ArrowUp, Download, FileText, Trash2, Upload } from "lucide-react";
import { useState } from "react";
import { Segmented, useToast } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { downloadBlob } from "@/lib/image";
import { formatBytes } from "@/lib/utils";

type PdfEntry = {
  id: string;
  file: File;
  bytes: Uint8Array;
  pageCount: number;
};

function parsePageRanges(spec: string, totalPages: number): number[] {
  const result = new Set<number>();
  const parts = spec
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  for (const part of parts) {
    const range = part.split("-").map((n) => Number(n.trim()));
    if (range.length === 1 && Number.isInteger(range[0])) {
      if (range[0] >= 1 && range[0] <= totalPages) result.add(range[0] - 1);
    } else if (range.length === 2 && Number.isInteger(range[0]) && Number.isInteger(range[1])) {
      const start = Math.max(1, Math.min(range[0], range[1]));
      const end = Math.min(totalPages, Math.max(range[0], range[1]));
      for (let p = start; p <= end; p++) result.add(p - 1);
    }
  }
  return Array.from(result).sort((a, b) => a - b);
}

export function PdfMergerSplitterTool() {
  const toast = useToast();
  const [mode, setMode] = useState<"merge" | "split">("merge");
  const [entries, setEntries] = useState<PdfEntry[]>([]);
  const [splitEntry, setSplitEntry] = useState<PdfEntry | null>(null);
  const [rangeSpec, setRangeSpec] = useState("1-2");
  const [busy, setBusy] = useState(false);

  const loadPdfEntry = async (file: File): Promise<PdfEntry | null> => {
    try {
      const { PDFDocument } = await import("pdf-lib");
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      return {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        bytes,
        pageCount: doc.getPageCount(),
      };
    } catch {
      toast(`Could not read ${file.name}`);
      return null;
    }
  };

  const handleMergeFiles = async (fileList: FileList | null) => {
    if (!fileList) return;
    const loaded: PdfEntry[] = [];
    for (const file of Array.from(fileList)) {
      const item = await loadPdfEntry(file);
      if (item) loaded.push(item);
    }
    setEntries((prev) => [...prev, ...loaded]);
  };

  const handleSplitFile = async (fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;
    const item = await loadPdfEntry(file);
    if (item) {
      setSplitEntry(item);
      setRangeSpec(item.pageCount > 1 ? `1-${Math.min(2, item.pageCount)}` : "1");
    }
  };

  const move = (idx: number, dir: -1 | 1) => {
    setEntries((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleMergeExport = async () => {
    if (entries.length < 2 || busy) return;
    setBusy(true);
    try {
      const { PDFDocument } = await import("pdf-lib");
      const merged = await PDFDocument.create();
      for (const entry of entries) {
        const src = await PDFDocument.load(entry.bytes, { ignoreEncryption: true });
        const indices = src.getPageIndices();
        const copied = await merged.copyPages(src, indices);
        copied.forEach((p) => merged.addPage(p));
      }
      const outBytes = await merged.save();
      const blob = new Blob([outBytes.buffer as ArrayBuffer], { type: "application/pdf" });
      await downloadBlob(blob, "zestbench-merged.pdf");
      toast(`Merged ${entries.length} PDFs (${merged.getPageCount()} pages)`);
    } catch {
      toast("Failed to merge PDFs");
    } finally {
      setBusy(false);
    }
  };

  const handleSplitExtract = async () => {
    if (!splitEntry || busy) return;
    const indices = parsePageRanges(rangeSpec, splitEntry.pageCount);
    if (indices.length === 0) {
      toast("Enter a valid page range (e.g. 1-3, 5)");
      return;
    }
    setBusy(true);
    try {
      const { PDFDocument } = await import("pdf-lib");
      const src = await PDFDocument.load(splitEntry.bytes, { ignoreEncryption: true });
      const out = await PDFDocument.create();
      const copied = await out.copyPages(src, indices);
      copied.forEach((p) => out.addPage(p));
      const outBytes = await out.save();
      const blob = new Blob([outBytes.buffer as ArrayBuffer], { type: "application/pdf" });
      await downloadBlob(blob, `extracted-pages-${rangeSpec.replace(/[^0-9,-]/g, "")}.pdf`);
      toast(`Extracted ${indices.length} page${indices.length === 1 ? "" : "s"}`);
    } catch {
      toast("Failed to extract pages");
    } finally {
      setBusy(false);
    }
  };

  const handleSplitAllZip = async () => {
    if (!splitEntry || busy) return;
    setBusy(true);
    try {
      const [{ PDFDocument }, JSZipMod] = await Promise.all([
        import("pdf-lib"),
        import("jszip"),
      ]);
      const JSZip = JSZipMod.default;
      const src = await PDFDocument.load(splitEntry.bytes, { ignoreEncryption: true });
      const zip = new JSZip();
      for (let i = 0; i < src.getPageCount(); i++) {
        const single = await PDFDocument.create();
        const [page] = await single.copyPages(src, [i]);
        single.addPage(page);
        const bytes = await single.save();
        zip.file(`page-${String(i + 1).padStart(2, "0")}.pdf`, bytes);
      }
      const zipBlob = await zip.generateAsync({ type: "blob" });
      await downloadBlob(zipBlob, "split-pdf-pages.zip");
      toast(`Exported ${src.getPageCount()} individual PDFs in ZIP`);
    } catch {
      toast("Failed to split PDF");
    } finally {
      setBusy(false);
    }
  };

  const totalMergePages = entries.reduce((sum, e) => sum + e.pageCount, 0);

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title={mode === "merge" ? "Merge PDFs" : "Split / Extract PDF pages"}
          meta={
            mode === "merge"
              ? "Add 2 or more PDF files, set the order, and combine locally"
              : "Upload a PDF and extract exact pages or burst every page into a ZIP"
          }
          footer={<PreviewFooter>Powered locally by pdf-lib · Documents stay on your device</PreviewFooter>}
        >
          {mode === "merge" ? (
            <>
              <label className="uploader cursor-pointer">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-panel text-ink shadow-sm">
                  <Upload className="h-5 w-5" />
                </span>
                <span className="space-y-1">
                  <span className="block text-sm font-bold">Choose PDF files to merge</span>
                  <span className="block text-[11px] text-muted">
                    Select 2 or more .pdf files · processed locally
                  </span>
                </span>
                <input
                  type="file"
                  accept="application/pdf"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    handleMergeFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>

              {entries.length > 0 ? (
                <div className="mt-4 space-y-2">
                  {entries.map((entry, idx) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-line bg-panel-2/70 px-3.5 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                          <FileText className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold">{entry.file.name}</p>
                          <p className="font-mono text-[10px] text-muted">
                            {entry.pageCount} page{entry.pageCount === 1 ? "" : "s"} ·{" "}
                            {formatBytes(entry.file.size)}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          className="icon-btn h-7 w-7"
                          disabled={idx === 0}
                          onClick={() => move(idx, -1)}
                          aria-label="Move up"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn h-7 w-7"
                          disabled={idx === entries.length - 1}
                          onClick={() => move(idx, 1)}
                          aria-label="Move down"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn h-7 w-7 hover:!text-red-500"
                          onClick={() => setEntries((prev) => prev.filter((x) => x.id !== entry.id))}
                          aria-label="Remove PDF"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </>
          ) : (
            <>
              <label className="uploader cursor-pointer">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-panel text-ink shadow-sm">
                  <Upload className="h-5 w-5" />
                </span>
                <span className="space-y-1">
                  <span className="block text-sm font-bold">
                    {splitEntry ? `Loaded: ${splitEntry.file.name}` : "Choose a PDF to split"}
                  </span>
                  <span className="block text-[11px] text-muted">
                    {splitEntry
                      ? `${splitEntry.pageCount} pages · ${formatBytes(splitEntry.file.size)}`
                      : "Single .pdf file · extract ranges or individual pages"}
                  </span>
                </span>
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    handleSplitFile(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>

              {splitEntry ? (
                <div className="mt-4 space-y-3 rounded-xl border border-line bg-panel-2/60 p-4">
                  <div>
                    <label className="field-label">
                      Page ranges to extract (1–{splitEntry.pageCount})
                    </label>
                    <input
                      className="input font-mono text-xs"
                      value={rangeSpec}
                      onChange={(e) => setRangeSpec(e.target.value)}
                      placeholder="1-3, 5, 8-10"
                    />
                    <p className="mt-1 text-[11px] text-muted">
                      Selected pages:{" "}
                      {parsePageRanges(rangeSpec, splitEntry.pageCount)
                        .map((i) => i + 1)
                        .join(", ") || "none"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSplitExtract}
                      className="btn btn-accent btn-sm"
                    >
                      <Download className="h-3.5 w-3.5" /> Extract selected as PDF
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSplitAllZip}
                      className="btn btn-sm"
                    >
                      <Download className="h-3.5 w-3.5" /> Split every page (.ZIP)
                    </button>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </PreviewCard>
      }
      controls={
        <ControlCard title="PDF studio" subtitle="Merge or split locally">
          <ControlSection title="Operation">
            <Segmented
              value={mode}
              onChange={setMode}
              options={[
                { value: "merge", label: "Merge PDFs" },
                { value: "split", label: "Split PDF" },
              ]}
            />
          </ControlSection>

          <ControlSection title="Summary & export">
            {mode === "merge" ? (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <MiniStat label="Files" value={entries.length} />
                  <MiniStat label="Total pages" value={totalMergePages} />
                </div>
                <button
                  type="button"
                  disabled={entries.length < 2 || busy}
                  onClick={handleMergeExport}
                  className="btn btn-accent w-full"
                >
                  <Download className="h-4 w-4" />
                  {busy ? "Merging…" : "Download merged PDF"}
                </button>
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <MiniStat label="Source pages" value={splitEntry?.pageCount ?? 0} />
                  <MiniStat
                    label="Extracting"
                    value={
                      splitEntry ? parsePageRanges(rangeSpec, splitEntry.pageCount).length : 0
                    }
                  />
                </div>
                <button
                  type="button"
                  disabled={!splitEntry || busy}
                  onClick={handleSplitExtract}
                  className="btn btn-accent w-full"
                >
                  <Download className="h-4 w-4" />
                  {busy ? "Extracting…" : "Extract pages PDF"}
                </button>
              </>
            )}
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
