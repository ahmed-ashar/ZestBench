"use client";

import { Download, Search, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import { CopyButton, Notice, SelectField, Toggle, useToast } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { downloadText, formatBytes } from "@/lib/utils";

interface ExtractedPage {
  page: number;
  text: string;
}

export function PdfTextExtractorTool() {
  const toast = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<ExtractedPage[]>([]);
  const [selectedPage, setSelectedPage] = useState("all");
  const [includeHeaders, setIncludeHeaders] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleLoadPdf = async (picked: File) => {
    setBusy(true);
    setError("");
    setFile(picked);
    setPages([]);
    setSelectedPage("all");
    try {
      const bytes = new Uint8Array(await picked.arrayBuffer());
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      const doc = await pdfjs.getDocument({ data: bytes }).promise;
      const total = Math.min(doc.numPages, 100);
      const out: ExtractedPage[] = [];

      for (let p = 1; p <= total; p++) {
        const page = await doc.getPage(p);
        const content = await page.getTextContent();
        const strings: string[] = [];
        let lastY: number | null = null;
        for (const rawItem of content.items) {
          if (!("str" in rawItem)) continue;
          const item = rawItem as { str: string; transform?: number[] };
          const y = item.transform?.[5] ?? null;
          if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
            strings.push("\n");
          } else if (strings.length > 0 && !strings[strings.length - 1].endsWith("\n")) {
            strings.push(" ");
          }
          strings.push(item.str);
          lastY = y;
        }
        const cleaned = strings
          .join("")
          .replace(/[ \t]+\n/g, "\n")
          .replace(/\n{3,}/g, "\n\n")
          .trim();
        out.push({ page: p, text: cleaned });
      }

      setPages(out);
      toast(`Extracted text from ${out.length} page${out.length === 1 ? "" : "s"}`);
    } catch {
      setError("Could not extract text from this PDF. Scanned image-only PDFs contain no text layer.");
    } finally {
      setBusy(false);
    }
  };

  const activeText = useMemo(() => {
    if (pages.length === 0) return "";
    if (selectedPage !== "all") {
      const found = pages.find((p) => String(p.page) === selectedPage);
      return found?.text ?? "";
    }
    return pages
      .map((p) => (includeHeaders ? `--- Page ${p.page} ---\n${p.text}` : p.text))
      .join("\n\n");
  }, [includeHeaders, pages, selectedPage]);

  const stats = useMemo(() => {
    const trimmed = activeText.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = activeText.length;
    const readMin = words > 0 ? Math.max(1, Math.ceil(words / 200)) : 0;
    const q = searchTerm.trim();
    let matches = 0;
    if (q && activeText) {
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      matches = (activeText.match(new RegExp(escaped, "gi")) ?? []).length;
    }
    return { words, chars, readMin, matches };
  }, [activeText, searchTerm]);

  const baseName = (file?.name || "extracted").replace(/\.pdf$/i, "");

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="PDF text extractor & word counter"
          meta="Extract clean selectable text page-by-page locally via PDF.js — zero cloud uploads"
          actions={
            activeText ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <CopyButton text={activeText} label="Copy text" variant="primary" />
                <button
                  type="button"
                  onClick={() => {
                    downloadText(activeText, `${baseName}.txt`, "text/plain");
                    toast(`Downloaded ${baseName}.txt`);
                  }}
                  className="btn btn-sm"
                >
                  <Download className="h-3.5 w-3.5" /> .txt
                </button>
                <button
                  type="button"
                  onClick={() => {
                    downloadText(activeText, `${baseName}.md`, "text/markdown");
                    toast(`Downloaded ${baseName}.md`);
                  }}
                  className="btn btn-sm"
                >
                  <Download className="h-3.5 w-3.5" /> .md
                </button>
              </div>
            ) : null
          }
          footer={
            <PreviewFooter>
              {pages.length > 0
                ? `${pages.length} pages · ${stats.words.toLocaleString()} words · ~${stats.readMin} min read`
                : "100% browser-side PDF.js text extraction"}
            </PreviewFooter>
          }
        >
          <label className="uploader mb-4 cursor-pointer !py-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-panel text-ink shadow-sm">
              <Upload className="h-4 w-4" />
            </span>
            <span className="space-y-0.5">
              <span className="block text-sm font-bold">
                {file ? file.name : "Drop or choose a PDF to extract its text"}
              </span>
              <span className="block text-[11px] text-muted">
                {busy
                  ? "Extracting text layers locally…"
                  : file
                    ? `${formatBytes(file.size)} · ${pages.length} pages extracted`
                    : "Supports multi-page PDFs (up to 100 pages) · Zero server uploads"}
              </span>
            </span>
            <input
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => {
                const picked = e.target.files?.[0];
                if (picked) void handleLoadPdf(picked);
                e.target.value = "";
              }}
            />
          </label>

          {error ? (
            <Notice tone="error" className="mb-4">
              {error}
            </Notice>
          ) : null}

          <div className="mb-3 flex flex-wrap items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search inside extracted text..."
                className="input pl-8 text-xs"
              />
            </div>
            {searchTerm.trim() ? (
              <span className="rounded-lg border border-line bg-panel-2 px-2.5 py-2 font-mono text-xs font-bold text-accent">
                {stats.matches} hit{stats.matches === 1 ? "" : "s"}
              </span>
            ) : null}
          </div>

          <textarea
            value={activeText}
            readOnly
            rows={14}
            placeholder="Upload a PDF above — extracted plain text will appear here ready to copy or download..."
            className="input min-h-[300px] font-mono text-[12px] leading-relaxed"
          />
        </PreviewCard>
      }
      controls={
        <ControlCard title="Extraction options" subtitle="Page filter & document stats">
          <ControlSection title="Page filter">
            <SelectField
              label="Show pages"
              value={selectedPage}
              onChange={setSelectedPage}
              options={[
                { value: "all", label: `All pages (${pages.length})` },
                ...pages.map((p) => ({ value: String(p.page), label: `Page ${p.page}` })),
              ]}
            />
            {selectedPage === "all" ? (
              <Toggle
                label="Include page headers"
                hint="Adds --- Page N --- dividers between pages"
                checked={includeHeaders}
                onChange={setIncludeHeaders}
              />
            ) : null}
          </ControlSection>

          <ControlSection title="Text statistics">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Pages" value={pages.length} />
              <MiniStat label="Words" value={stats.words.toLocaleString()} />
              <MiniStat label="Characters" value={stats.chars.toLocaleString()} />
              <MiniStat label="Read time" value={stats.readMin ? `${stats.readMin}m` : "—"} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
