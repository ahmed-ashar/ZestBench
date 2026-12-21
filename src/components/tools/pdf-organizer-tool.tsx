"use client";

import {
  ArrowLeft,
  ArrowRight,
  Download,
  RotateCcw,
  RotateCw,
  Trash2,
  Upload,
} from "lucide-react";
import { useState } from "react";
import { Notice, useToast } from "@/components/ui";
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

interface OrganizerPage {
  id: string;
  sourceIndex: number; // 0-based index in original PDF
  originalNumber: number; // 1-based display number
  thumbnail: string;
  addedRotation: number; // 0 | 90 | 180 | 270
}

export function PdfOrganizerTool() {
  const toast = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [originalPages, setOriginalPages] = useState<OrganizerPage[]>([]);
  const [pages, setPages] = useState<OrganizerPage[]>([]);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  const loadPdf = async (picked: File) => {
    setBusy(true);
    setError("");
    setFile(picked);
    setPages([]);
    setOriginalPages([]);
    try {
      const buf = await picked.arrayBuffer();
      const bytes = new Uint8Array(buf);
      setPdfBytes(bytes);

      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      const doc = await pdfjs.getDocument({ data: bytes.slice() }).promise;
      const total = Math.min(doc.numPages, 60);
      const rendered: OrganizerPage[] = [];

      for (let p = 1; p <= total; p++) {
        const page = await doc.getPage(p);
        const viewport = page.getViewport({ scale: 0.45 });
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(80, Math.round(viewport.width));
        canvas.height = Math.max(80, Math.round(viewport.height));
        const ctx = canvas.getContext("2d")!;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport, canvas }).promise;
        rendered.push({
          id: `page-${p}-${Date.now()}`,
          sourceIndex: p - 1,
          originalNumber: p,
          thumbnail: canvas.toDataURL("image/jpeg", 0.82),
          addedRotation: 0,
        });
      }

      setOriginalPages(rendered);
      setPages(rendered);
      toast(`Loaded ${rendered.length} page${rendered.length === 1 ? "" : "s"}`);
    } catch {
      setError("Could not read this PDF. Make sure it is a valid, unencrypted PDF file.");
    } finally {
      setBusy(false);
    }
  };

  const movePage = (idx: number, dir: -1 | 1) => {
    setPages((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const rotatePage = (id: string, delta: number) => {
    setPages((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, addedRotation: (p.addedRotation + delta + 360) % 360 } : p,
      ),
    );
  };

  const rotateAll = (delta: number) => {
    setPages((prev) =>
      prev.map((p) => ({ ...p, addedRotation: (p.addedRotation + delta + 360) % 360 })),
    );
  };

  const deletePage = (id: string) => {
    setPages((prev) => prev.filter((p) => p.id !== id));
  };

  const restoreAll = () => {
    setPages(originalPages.map((p) => ({ ...p, addedRotation: 0 })));
    toast("Restored original page order and rotation");
  };

  const reverseOrder = () => {
    setPages((prev) => [...prev].reverse());
  };

  const handleExport = async () => {
    if (!pdfBytes || pages.length === 0 || exporting) return;
    setExporting(true);
    try {
      const { PDFDocument, degrees } = await import("pdf-lib");
      const srcDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
      const outDoc = await PDFDocument.create();
      const indices = pages.map((p) => p.sourceIndex);
      const copied = await outDoc.copyPages(srcDoc, indices);

      copied.forEach((pdfPage, idx) => {
        const added = pages[idx].addedRotation;
        if (added !== 0) {
          const currentAngle = pdfPage.getRotation().angle;
          pdfPage.setRotation(degrees((currentAngle + added) % 360));
        }
        outDoc.addPage(pdfPage);
      });

      const outBytes = await outDoc.save();
      const blob = new Blob([outBytes.buffer as ArrayBuffer], { type: "application/pdf" });
      const base = (file?.name || "document").replace(/\.pdf$/i, "");
      await downloadBlob(blob, `${base}-organized.pdf`);
      toast(`Saved PDF with ${pages.length} page${pages.length === 1 ? "" : "s"}`);
    } catch {
      toast("Failed to rebuild PDF in browser.");
    } finally {
      setExporting(false);
    }
  };

  const deletedCount = Math.max(0, originalPages.length - pages.length);
  const rotatedCount = pages.filter((p) => p.addedRotation !== 0).length;

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="PDF page organizer"
          meta="Reorder, rotate (90°/180°/270°), or delete pages locally in your browser"
          actions={
            pages.length > 0 ? (
              <button
                type="button"
                disabled={exporting}
                onClick={handleExport}
                className="btn btn-primary btn-sm"
              >
                <Download className="h-3.5 w-3.5" />
                {exporting ? "Building PDF…" : "Download organized PDF"}
              </button>
            ) : null
          }
          footer={
            <PreviewFooter>
              Rendered with PDF.js & rebuilt via pdf-lib · Zero server uploads
            </PreviewFooter>
          }
        >
          <label className="uploader cursor-pointer">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-panel text-ink shadow-sm">
              <Upload className="h-5 w-5" />
            </span>
            <span className="space-y-1">
              <span className="block text-sm font-bold">
                {file ? file.name : "Drop or choose a PDF file"}
              </span>
              <span className="block text-[11px] text-muted">
                {busy
                  ? "Rendering page thumbnails…"
                  : file
                    ? `${formatBytes(file.size)} · Click to load a different PDF`
                    : "Supports multi-page PDFs (up to 60 pages) · 100% local"}
              </span>
            </span>
            <input
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => {
                const picked = e.target.files?.[0];
                if (picked) void loadPdf(picked);
                e.target.value = "";
              }}
            />
          </label>

          {error ? (
            <Notice tone="error" className="mt-4">
              {error}
            </Notice>
          ) : null}

          {pages.length > 0 ? (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {pages.map((page, idx) => (
                <div
                  key={page.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-line bg-panel-2 p-2.5"
                >
                  <div className="mb-2 flex items-center justify-between gap-1 text-[10.5px] font-bold">
                    <span className="rounded bg-panel px-1.5 py-0.5 font-mono text-ink">
                      #{idx + 1}
                    </span>
                    <span className="font-mono text-[10px] text-muted">
                      Orig p.{page.originalNumber}
                      {page.addedRotation ? ` · ${page.addedRotation}°` : ""}
                    </span>
                  </div>

                  <div className="flex h-40 items-center justify-center overflow-hidden rounded-lg border border-line bg-white p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={page.thumbnail}
                      alt={`Page ${page.originalNumber}`}
                      style={{ transform: `rotate(${page.addedRotation}deg)` }}
                      className="max-h-full max-w-full object-contain transition-transform duration-150"
                    />
                  </div>

                  <div className="mt-2.5 grid grid-cols-4 gap-1">
                    <button
                      type="button"
                      onClick={() => movePage(idx, -1)}
                      disabled={idx === 0}
                      title="Move left"
                      aria-label="Move page left"
                      className="icon-btn h-7 w-full disabled:opacity-40"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => movePage(idx, 1)}
                      disabled={idx === pages.length - 1}
                      title="Move right"
                      aria-label="Move page right"
                      className="icon-btn h-7 w-full disabled:opacity-40"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => rotatePage(page.id, 90)}
                      title="Rotate 90° clockwise"
                      aria-label="Rotate page 90 degrees"
                      className="icon-btn h-7 w-full"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePage(page.id)}
                      title="Delete page"
                      aria-label="Delete page"
                      className="icon-btn h-7 w-full hover:!border-red-400 hover:!text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </PreviewCard>
      }
      controls={
        <ControlCard
          title="Bulk page actions"
          subtitle="Apply changes across all pages"
          actions={
            originalPages.length > 0 ? (
              <button type="button" className="btn btn-ghost btn-sm" onClick={restoreAll}>
                <RotateCcw className="h-3.5 w-3.5" /> Restore
              </button>
            ) : null
          }
        >
          <ControlSection title="Quick actions">
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={pages.length === 0}
                onClick={() => rotateAll(90)}
                className="btn btn-sm w-full"
              >
                <RotateCw className="h-3.5 w-3.5" /> Rotate all +90°
              </button>
              <button
                type="button"
                disabled={pages.length === 0}
                onClick={() => rotateAll(-90)}
                className="btn btn-sm w-full"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Rotate all -90°
              </button>
            </div>
            <button
              type="button"
              disabled={pages.length < 2}
              onClick={reverseOrder}
              className="btn btn-sm w-full"
            >
              Reverse page order
            </button>
            <button
              type="button"
              disabled={pages.length === 0 || exporting}
              onClick={handleExport}
              className="btn btn-primary w-full"
            >
              <Download className="h-4 w-4" />
              {exporting ? "Rebuilding PDF…" : "Export Clean PDF"}
            </button>
          </ControlSection>

          <ControlSection title="Document summary">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Remaining" value={pages.length} />
              <MiniStat label="Original" value={originalPages.length} />
              <MiniStat label="Rotated" value={rotatedCount} />
              <MiniStat label="Deleted" value={deletedCount} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
