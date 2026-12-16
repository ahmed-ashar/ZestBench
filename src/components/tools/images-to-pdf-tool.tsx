"use client";

import { ArrowDown, ArrowUp, Download, FileImage, Trash2 } from "lucide-react";
import { useState } from "react";
import { Segmented, Slider, useToast } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  ImageUploader,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { createCanvas, loadImageFromFile } from "@/lib/image";
import { formatBytes } from "@/lib/utils";

type PageItem = {
  id: string;
  file: File;
  url: string;
  width: number;
  height: number;
};

type PageSize = "a4" | "letter" | "fit";
type Orientation = "portrait" | "landscape";

export function ImagesToPdfTool() {
  const toast = useToast();
  const [pages, setPages] = useState<PageItem[]>([]);
  const [pageSize, setPageSize] = useState<PageSize>("a4");
  const [orientation, setOrientation] = useState<Orientation>("portrait");
  const [marginMm, setMarginMm] = useState(12);
  const [busy, setBusy] = useState(false);

  const addFiles = async (files: File[]) => {
    const next: PageItem[] = [];
    for (const file of files) {
      try {
        const img = await loadImageFromFile(file);
        const url = URL.createObjectURL(file);
        next.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          file,
          url,
          width: img.naturalWidth,
          height: img.naturalHeight,
        });
      } catch {
        toast(`Could not read ${file.name}`);
      }
    }
    setPages((prev) => [...prev, ...next]);
  };

  const move = (idx: number, dir: -1 | 1) => {
    setPages((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const remove = (id: string) => {
    setPages((prev) => {
      const found = prev.find((p) => p.id === id);
      if (found) URL.revokeObjectURL(found.url);
      return prev.filter((p) => p.id !== id);
    });
  };

  const clearAll = () => {
    pages.forEach((p) => URL.revokeObjectURL(p.url));
    setPages([]);
  };

  const buildPdf = async () => {
    if (pages.length === 0 || busy) return;
    setBusy(true);
    try {
      const { jsPDF } = await import("jspdf");
      let pdf: InstanceType<typeof jsPDF> | null = null;

      for (let i = 0; i < pages.length; i++) {
        const item = pages[i];
        const img = await loadImageFromFile(item.file);
        const canvas = createCanvas(img.naturalWidth, img.naturalHeight);
        const ctx = canvas.getContext("2d")!;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.92);

        if (pageSize === "fit") {
          const wMm = Math.max(40, (img.naturalWidth / 96) * 25.4);
          const hMm = Math.max(40, (img.naturalHeight / 96) * 25.4);
          const orient = wMm >= hMm ? "landscape" : "portrait";
          if (!pdf) {
            pdf = new jsPDF({ orientation: orient, unit: "mm", format: [wMm, hMm] });
          } else {
            pdf.addPage([wMm, hMm], orient);
          }
          pdf.addImage(dataUrl, "JPEG", 0, 0, wMm, hMm);
        } else {
          if (!pdf) {
            pdf = new jsPDF({ orientation, unit: "mm", format: pageSize });
          } else {
            pdf.addPage(pageSize, orientation);
          }
          const pageW = pdf.internal.pageSize.getWidth();
          const pageH = pdf.internal.pageSize.getHeight();
          const maxW = Math.max(10, pageW - marginMm * 2);
          const maxH = Math.max(10, pageH - marginMm * 2);
          const ratio = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
          const drawW = img.naturalWidth * ratio;
          const drawH = img.naturalHeight * ratio;
          const x = (pageW - drawW) / 2;
          const y = (pageH - drawH) / 2;
          pdf.addImage(dataUrl, "JPEG", x, y, drawW, drawH);
        }
      }

      pdf?.save("zestbench-images.pdf");
      toast(`Created ${pages.length}-page PDF`);
    } catch {
      toast("Failed to generate PDF");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Image pages queue"
          meta="Add multiple images, reorder pages, and export a single PDF locally"
          actions={
            pages.length > 0 ? (
              <div className="flex items-center gap-1.5">
                <button type="button" className="btn btn-ghost btn-sm" onClick={clearAll}>
                  <Trash2 className="h-3.5 w-3.5" /> Clear
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={buildPdf}
                  className="btn btn-accent btn-sm"
                >
                  <Download className="h-3.5 w-3.5" />
                  {busy ? "Building…" : `Download PDF (${pages.length})`}
                </button>
              </div>
            ) : null
          }
          footer={<PreviewFooter>100% browser-based PDF creation · Zero file uploads</PreviewFooter>}
        >
          <ImageUploader
            multiple
            compact={pages.length > 0}
            title={pages.length > 0 ? "Add more images" : "Drop one or more images here"}
            hint="PNG, JPG, WebP · select multiple files at once"
            onFiles={addFiles}
          />

          {pages.length > 0 ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {pages.map((p, idx) => (
                <div
                  key={p.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-line bg-panel-2/60"
                >
                  <div className="relative flex h-40 items-center justify-center bg-stage p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.url}
                      alt={p.file.name}
                      className="max-h-full max-w-full rounded object-contain shadow-xs"
                    />
                    <span className="absolute left-2 top-2 rounded-md bg-ink/85 px-2 py-0.5 font-mono text-[10px] font-bold text-bg">
                      Page {idx + 1}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-line bg-panel px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold">{p.file.name}</p>
                      <p className="font-mono text-[10px] text-muted">
                        {p.width}×{p.height} · {formatBytes(p.file.size)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        className="icon-btn h-7 w-7"
                        disabled={idx === 0}
                        onClick={() => move(idx, -1)}
                        aria-label="Move page earlier"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        className="icon-btn h-7 w-7"
                        disabled={idx === pages.length - 1}
                        onClick={() => move(idx, 1)}
                        aria-label="Move page later"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        className="icon-btn h-7 w-7 hover:!text-red-500"
                        onClick={() => remove(p.id)}
                        aria-label="Remove page"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-5 flex items-center justify-center gap-2 text-xs text-muted">
              <FileImage className="h-4 w-4" /> Your selected images will appear here as PDF pages.
            </div>
          )}
        </PreviewCard>
      }
      controls={
        <ControlCard title="PDF layout" subtitle="Page size, orientation & margins">
          <ControlSection title="Page format">
            <Segmented
              value={pageSize}
              onChange={setPageSize}
              options={[
                { value: "a4", label: "A4" },
                { value: "letter", label: "Letter" },
                { value: "fit", label: "Fit Image" },
              ]}
            />
            {pageSize !== "fit" ? (
              <>
                <div className="space-y-1.5">
                  <span className="field-label">Orientation</span>
                  <Segmented
                    value={orientation}
                    onChange={setOrientation}
                    options={[
                      { value: "portrait", label: "Portrait" },
                      { value: "landscape", label: "Landscape" },
                    ]}
                  />
                </div>
                <Slider
                  label="Page margin"
                  value={marginMm}
                  min={0}
                  max={30}
                  unit="mm"
                  onChange={setMarginMm}
                />
              </>
            ) : null}
          </ControlSection>

          <ControlSection title="Export">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Pages" value={pages.length} />
              <MiniStat label="Format" value={pageSize.toUpperCase()} />
            </div>
            <button
              type="button"
              disabled={pages.length === 0 || busy}
              onClick={buildPdf}
              className="btn btn-accent w-full"
            >
              <Download className="h-4 w-4" />
              {busy ? "Generating PDF…" : "Download PDF"}
            </button>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
