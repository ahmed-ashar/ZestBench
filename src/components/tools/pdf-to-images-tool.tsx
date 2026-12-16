"use client";

import { Archive, Download, Upload } from "lucide-react";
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
import { canvasToBlob, downloadBlob } from "@/lib/image";
import { formatBytes } from "@/lib/utils";

type RenderedPage = {
  pageNumber: number;
  width: number;
  height: number;
  dataUrl: string;
  blob: Blob;
};

type ImgFmt = "png" | "jpg" | "webp";

export function PdfToImagesTool() {
  const toast = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<ImgFmt>("png");
  const [scale, setScale] = useState<"1" | "1.5" | "2">("1.5");
  const [pages, setPages] = useState<RenderedPage[]>([]);
  const [busy, setBusy] = useState(false);

  const renderPdf = async (targetFile: File, fmt: ImgFmt, sc: number) => {
    setBusy(true);
    setPages([]);
    try {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

      const buf = await targetFile.arrayBuffer();
      const doc = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
      const mime = fmt === "jpg" ? "image/jpeg" : fmt === "webp" ? "image/webp" : "image/png";
      const out: RenderedPage[] = [];

      const maxPages = Math.min(doc.numPages, 40);
      for (let p = 1; p <= maxPages; p++) {
        const page = await doc.getPage(p);
        const viewport = page.getViewport({ scale: sc });
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext("2d")!;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport, canvas }).promise;
        const blob = await canvasToBlob(canvas, mime, 0.92);
        const dataUrl = canvas.toDataURL(mime, 0.92);
        out.push({
          pageNumber: p,
          width: canvas.width,
          height: canvas.height,
          dataUrl,
          blob,
        });
      }
      setPages(out);
      toast(`Rendered ${out.length} page${out.length === 1 ? "" : "s"}`);
    } catch {
      toast("Could not render this PDF in browser");
    } finally {
      setBusy(false);
    }
  };

  const handleFile = async (list: FileList | null) => {
    const picked = list?.[0];
    if (!picked) return;
    setFile(picked);
    await renderPdf(picked, format, Number(scale));
  };

  const downloadAllZip = async () => {
    if (pages.length === 0) return;
    const JSZip = (await import("jszip")).default;
    const zip = new JSZip();
    pages.forEach((p) => {
      zip.file(`page-${String(p.pageNumber).padStart(2, "0")}.${format}`, p.blob);
    });
    const zipBlob = await zip.generateAsync({ type: "blob" });
    await downloadBlob(zipBlob, `pdf-images-${format}.zip`);
    toast("Downloaded ZIP archive");
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Rendered PDF pages"
          meta="Upload any PDF to convert its pages into crisp PNG, JPG, or WebP images"
          actions={
            pages.length > 0 ? (
              <button type="button" onClick={downloadAllZip} className="btn btn-accent btn-sm">
                <Archive className="h-3.5 w-3.5" /> Download all (.ZIP)
              </button>
            ) : null
          }
          footer={<PreviewFooter>Rendered locally with PDF.js · Zero server uploads</PreviewFooter>}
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
                  ? "Rendering pages locally…"
                  : file
                    ? `${formatBytes(file.size)} · click to replace`
                    : "Supports multi-page PDFs (up to 40 pages per batch)"}
              </span>
            </span>
            <input
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => {
                handleFile(e.target.files);
                e.target.value = "";
              }}
            />
          </label>

          {pages.length > 0 ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {pages.map((p) => (
                <div
                  key={p.pageNumber}
                  className="overflow-hidden rounded-xl border border-line bg-panel"
                >
                  <div className="flex h-48 items-center justify-center bg-stage p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.dataUrl}
                      alt={`Page ${p.pageNumber}`}
                      className="max-h-full max-w-full rounded shadow-xs"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-2">
                    <div>
                      <p className="text-xs font-bold">Page {p.pageNumber}</p>
                      <p className="font-mono text-[10px] text-muted">
                        {p.width}×{p.height} · {formatBytes(p.blob.size)}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() =>
                        downloadBlob(
                          p.blob,
                          `page-${String(p.pageNumber).padStart(2, "0")}.${format}`,
                        )
                      }
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </PreviewCard>
      }
      controls={
        <ControlCard title="Render settings" subtitle="Output format & DPI scale">
          <ControlSection title="Image format">
            <Segmented
              value={format}
              onChange={(next) => {
                setFormat(next);
                if (file) renderPdf(file, next, Number(scale));
              }}
              options={[
                { value: "png", label: "PNG" },
                { value: "jpg", label: "JPG" },
                { value: "webp", label: "WebP" },
              ]}
            />
            <div className="space-y-1.5">
              <span className="field-label">Resolution scale</span>
              <Segmented
                value={scale}
                onChange={(next) => {
                  setScale(next);
                  if (file) renderPdf(file, format, Number(next));
                }}
                options={[
                  { value: "1", label: "1×" },
                  { value: "1.5", label: "1.5×" },
                  { value: "2", label: "2× HD" },
                ]}
              />
            </div>
          </ControlSection>

          <ControlSection title="Export batch">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Pages" value={pages.length} />
              <MiniStat label="Format" value={format.toUpperCase()} />
            </div>
            <button
              type="button"
              disabled={pages.length === 0 || busy}
              onClick={downloadAllZip}
              className="btn btn-accent w-full"
            >
              <Archive className="h-4 w-4" /> Download all as ZIP
            </button>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
