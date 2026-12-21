"use client";

import { Download, RotateCcw, Upload } from "lucide-react";
import { useState } from "react";
import {
  ColorField,
  Notice,
  Segmented,
  SelectField,
  Slider,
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
import { downloadBlob } from "@/lib/image";
import { formatBytes, hexToRgb } from "@/lib/utils";

type WatermarkStyle = "diagonal" | "center" | "tiled";
type PageNumFormat = "slash" | "page_of" | "plain";
type PageNumPosition = "bottom-center" | "bottom-right" | "top-right";

function formatPageLabel(pageNum: number, total: number, fmt: PageNumFormat): string {
  if (fmt === "page_of") return `Page ${pageNum} of ${total}`;
  if (fmt === "plain") return String(pageNum);
  return `${pageNum} / ${total}`;
}

export function PdfWatermarkTool() {
  const toast = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [previewImg, setPreviewImg] = useState<string | null>(null);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  // Watermark settings
  const [enableWatermark, setEnableWatermark] = useState(true);
  const [watermarkText, setWatermarkText] = useState("CONFIDENTIAL");
  const [watermarkStyle, setWatermarkStyle] = useState<WatermarkStyle>("diagonal");
  const [fontSize, setFontSize] = useState(44);
  const [opacity, setOpacity] = useState(24);
  const [angle, setAngle] = useState(-35);
  const [color, setColor] = useState("#ea580c");

  // Page number settings
  const [enableNumbers, setEnableNumbers] = useState(true);
  const [numFormat, setNumFormat] = useState<PageNumFormat>("page_of");
  const [numPosition, setNumPosition] = useState<PageNumPosition>("bottom-center");
  const [numFontSize, setNumFontSize] = useState(11);

  const handleLoadPdf = async (picked: File) => {
    setLoadingPdf(true);
    setError("");
    setFile(picked);
    try {
      const buf = await picked.arrayBuffer();
      const bytes = new Uint8Array(buf);
      setPdfBytes(bytes);

      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      const doc = await pdfjs.getDocument({ data: bytes.slice() }).promise;
      setPageCount(doc.numPages);

      const page1 = await doc.getPage(1);
      const viewport = page1.getViewport({ scale: 1.1 });
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page1.render({ canvasContext: ctx, viewport, canvas }).promise;
      setPreviewImg(canvas.toDataURL("image/jpeg", 0.9));
      toast(`Loaded ${picked.name} (${doc.numPages} pages)`);
    } catch {
      setError("Could not read this PDF file. Please try an unencrypted PDF.");
      setPdfBytes(null);
      setPageCount(0);
      setPreviewImg(null);
    } finally {
      setLoadingPdf(false);
    }
  };

  const handleApplyAndDownload = async () => {
    if (!pdfBytes || exporting) return;
    if (!enableWatermark && !enableNumbers) {
      toast("Enable a watermark or page numbers before exporting.");
      return;
    }
    setExporting(true);
    try {
      const { PDFDocument, StandardFonts, degrees, rgb } = await import("pdf-lib");
      const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
      const boldFont = await doc.embedFont(StandardFonts.HelveticaBold);
      const regularFont = await doc.embedFont(StandardFonts.Helvetica);
      const pages = doc.getPages();
      const total = pages.length;
      const { r, g, b } = hexToRgb(color);
      const wmColor = rgb(r / 255, g / 255, b / 255);
      const wmAlpha = Math.max(0.05, Math.min(1, opacity / 100));
      const wmText = watermarkText.trim();

      pages.forEach((page, idx) => {
        const { width, height } = page.getSize();

        if (enableWatermark && wmText) {
          const textWidth = boldFont.widthOfTextAtSize(wmText, fontSize);
          const rotDeg = watermarkStyle === "center" ? 0 : -angle;

          if (watermarkStyle === "tiled") {
            const stepX = Math.max(180, textWidth + 90);
            const stepY = Math.max(140, fontSize * 3.2);
            for (let y = 40; y < height + stepY; y += stepY) {
              for (let x = -40; x < width + stepX; x += stepX) {
                page.drawText(wmText, {
                  x,
                  y,
                  size: Math.max(14, Math.round(fontSize * 0.65)),
                  font: boldFont,
                  color: wmColor,
                  opacity: wmAlpha,
                  rotate: degrees(rotDeg),
                });
              }
            }
          } else {
            const rad = (rotDeg * Math.PI) / 180;
            const cx = width / 2;
            const cy = height / 2;
            const x = cx - (textWidth / 2) * Math.cos(rad);
            const y = cy - (textWidth / 2) * Math.sin(rad) - fontSize / 3;
            page.drawText(wmText, {
              x,
              y,
              size: fontSize,
              font: boldFont,
              color: wmColor,
              opacity: wmAlpha,
              rotate: degrees(rotDeg),
            });
          }
        }

        if (enableNumbers) {
          const label = formatPageLabel(idx + 1, total, numFormat);
          const labelWidth = regularFont.widthOfTextAtSize(label, numFontSize);
          const margin = 28;
          let x = (width - labelWidth) / 2;
          let y = margin;
          if (numPosition === "bottom-right") {
            x = width - labelWidth - margin;
            y = margin;
          } else if (numPosition === "top-right") {
            x = width - labelWidth - margin;
            y = height - margin - numFontSize;
          }
          page.drawText(label, {
            x,
            y,
            size: numFontSize,
            font: regularFont,
            color: rgb(0.25, 0.27, 0.32),
            opacity: 0.9,
          });
        }
      });

      const outBytes = await doc.save();
      const blob = new Blob([outBytes.buffer as ArrayBuffer], { type: "application/pdf" });
      const base = (file?.name || "document").replace(/\.pdf$/i, "");
      await downloadBlob(blob, `${base}-watermarked.pdf`);
      toast(`Applied to all ${total} page${total === 1 ? "" : "s"}`);
    } catch {
      toast("Could not process this PDF locally.");
    } finally {
      setExporting(false);
    }
  };

  const samplePageLabel = formatPageLabel(1, Math.max(1, pageCount || 5), numFormat);

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Live page preview"
          meta="Page 1 overlay preview — applied to every page when exported via pdf-lib"
          actions={
            pdfBytes ? (
              <button
                type="button"
                disabled={exporting}
                onClick={handleApplyAndDownload}
                className="btn btn-primary btn-sm"
              >
                <Download className="h-3.5 w-3.5" />
                {exporting ? "Applying…" : "Download PDF"}
              </button>
            ) : null
          }
          footer={
            <PreviewFooter>
              100% browser-side pdf-lib stamping · Zero cloud uploads
            </PreviewFooter>
          }
        >
          <label className="uploader mb-4 cursor-pointer !py-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-panel text-ink shadow-sm">
              <Upload className="h-4 w-4" />
            </span>
            <span className="space-y-0.5">
              <span className="block text-sm font-bold">
                {file ? file.name : "Upload a PDF to stamp watermarks or page numbers"}
              </span>
              <span className="block text-[11px] text-muted">
                {loadingPdf
                  ? "Rendering Page 1 preview…"
                  : file
                    ? `${pageCount} pages · ${formatBytes(file.size)}`
                    : "Preview works live even before uploading a PDF"}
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

          {/* Page 1 live visual stage */}
          <div className="dot-grid flex justify-center rounded-xl border border-line bg-bg p-4 sm:p-6">
            <div className="relative aspect-[1/1.414] w-full max-w-[440px] overflow-hidden rounded-lg border border-line-strong bg-white shadow-soft">
              {previewImg ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewImg}
                  alt="PDF page 1 preview"
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex h-full flex-col justify-between p-8 text-neutral-300">
                  <div className="space-y-3">
                    <div className="h-5 w-1/2 rounded bg-neutral-200" />
                    <div className="h-2.5 w-full rounded bg-neutral-100" />
                    <div className="h-2.5 w-11/12 rounded bg-neutral-100" />
                    <div className="h-2.5 w-4/5 rounded bg-neutral-100" />
                    <div className="mt-6 h-24 w-full rounded-lg bg-neutral-100" />
                    <div className="h-2.5 w-full rounded bg-neutral-100" />
                    <div className="h-2.5 w-5/6 rounded bg-neutral-100" />
                  </div>
                  <div className="h-2 w-1/3 rounded bg-neutral-100" />
                </div>
              )}

              {/* Watermark overlay */}
              {enableWatermark && watermarkText.trim() ? (
                watermarkStyle === "tiled" ? (
                  <div className="pointer-events-none absolute inset-0 grid grid-cols-2 grid-rows-3 place-items-center overflow-hidden p-4">
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <span
                        key={idx}
                        style={{
                          color,
                          opacity: opacity / 100,
                          fontSize: `${Math.max(12, Math.round(fontSize * 0.42))}px`,
                          transform: `rotate(${angle}deg)`,
                        }}
                        className="select-none whitespace-nowrap font-heading font-extrabold tracking-wider"
                      >
                        {watermarkText}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
                    <span
                      style={{
                        color,
                        opacity: opacity / 100,
                        fontSize: `${Math.max(14, Math.round(fontSize * 0.68))}px`,
                        transform: `rotate(${watermarkStyle === "center" ? 0 : angle}deg)`,
                      }}
                      className="select-none whitespace-nowrap font-heading font-extrabold tracking-wider"
                    >
                      {watermarkText}
                    </span>
                  </div>
                )
              ) : null}

              {/* Page number overlay */}
              {enableNumbers ? (
                <span
                  style={{ fontSize: `${Math.max(10, numFontSize)}px` }}
                  className={
                    numPosition === "top-right"
                      ? "pointer-events-none absolute right-5 top-4 font-mono font-semibold text-neutral-600"
                      : numPosition === "bottom-right"
                        ? "pointer-events-none absolute bottom-4 right-5 font-mono font-semibold text-neutral-600"
                        : "pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 font-mono font-semibold text-neutral-600"
                  }
                >
                  {samplePageLabel}
                </span>
              ) : null}
            </div>
          </div>
        </PreviewCard>
      }
      controls={
        <ControlCard
          title="Stamp settings"
          subtitle="Watermark & page number controls"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setEnableWatermark(true);
                setWatermarkText("CONFIDENTIAL");
                setWatermarkStyle("diagonal");
                setFontSize(44);
                setOpacity(24);
                setAngle(-35);
                setColor("#ea580c");
                setEnableNumbers(true);
                setNumFormat("page_of");
                setNumPosition("bottom-center");
                setNumFontSize(11);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Text watermark">
            <Toggle
              label="Enable watermark"
              checked={enableWatermark}
              onChange={setEnableWatermark}
            />
            {enableWatermark ? (
              <>
                <input
                  type="text"
                  value={watermarkText}
                  onChange={(e) => setWatermarkText(e.target.value)}
                  placeholder="CONFIDENTIAL / DRAFT"
                  className="input text-xs font-bold"
                />
                <Segmented<WatermarkStyle>
                  ariaLabel="Watermark layout"
                  value={watermarkStyle}
                  onChange={setWatermarkStyle}
                  options={[
                    { value: "diagonal", label: "Diagonal" },
                    { value: "center", label: "Centered" },
                    { value: "tiled", label: "Tiled" },
                  ]}
                />
                <Slider label="Font size" value={fontSize} min={16} max={84} unit="pt" onChange={setFontSize} />
                <Slider label="Opacity" value={opacity} min={5} max={80} unit="%" onChange={setOpacity} />
                {watermarkStyle !== "center" ? (
                  <Slider label="Angle" value={angle} min={-60} max={60} unit="°" onChange={setAngle} />
                ) : null}
                <ColorField label="Watermark color" value={color} onChange={setColor} />
              </>
            ) : null}
          </ControlSection>

          <ControlSection title="Page numbers">
            <Toggle
              label="Add page numbers"
              checked={enableNumbers}
              onChange={setEnableNumbers}
            />
            {enableNumbers ? (
              <>
                <SelectField
                  label="Number format"
                  value={numFormat}
                  onChange={(v) => setNumFormat(v as PageNumFormat)}
                  options={[
                    { value: "page_of", label: "Page 1 of N" },
                    { value: "slash", label: "1 / N" },
                    { value: "plain", label: "1, 2, 3…" },
                  ]}
                />
                <SelectField
                  label="Position"
                  value={numPosition}
                  onChange={(v) => setNumPosition(v as PageNumPosition)}
                  options={[
                    { value: "bottom-center", label: "Bottom Center" },
                    { value: "bottom-right", label: "Bottom Right" },
                    { value: "top-right", label: "Top Right" },
                  ]}
                />
                <Slider
                  label="Label size"
                  value={numFontSize}
                  min={8}
                  max={18}
                  unit="pt"
                  onChange={setNumFontSize}
                />
              </>
            ) : null}
          </ControlSection>

          <ControlSection title="Export">
            <button
              type="button"
              disabled={!pdfBytes || exporting}
              onClick={handleApplyAndDownload}
              className="btn btn-primary w-full"
            >
              <Download className="h-4 w-4" />
              {exporting ? "Stamping PDF…" : "Apply & Download PDF"}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Pages" value={pageCount || "Demo"} />
              <MiniStat label="File size" value={file ? formatBytes(file.size) : "—"} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
