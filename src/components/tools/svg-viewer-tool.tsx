"use client";

import { Download, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import {
  CodeBlock,
  ColorField,
  CopyButton,
  Notice,
  Segmented,
  Slider,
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
import { canvasToBlob, downloadBlob } from "@/lib/image";
import { downloadText, formatBytes } from "@/lib/utils";

type RasterFormat = "png" | "webp";
type ExportScale = "1" | "2" | "3" | "4";

const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240" fill="none">
  <!-- ZestBench geometric badge sample -->
  <rect x="20" y="20" width="200" height="200" rx="44" fill="#ea580c" fill-opacity="0.14" stroke="#ea580c" stroke-width="8" />
  <path d="M132 56L72 132H120L108 184L168 108H120L132 56Z" fill="#ea580c" stroke="#111215" stroke-width="6" stroke-linejoin="round" />
</svg>`;

function sanitizeSvgMarkup(raw: string): string {
  return raw
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}

function minifySvgMarkup(raw: string): string {
  return raw
    .replace(/<\?xml[\s\S]*?\?>/gi, "")
    .replace(/<!DOCTYPE[\s\S]*?>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<metadata[\s\S]*?<\/metadata>/gi, "")
    .replace(/\s(xmlns:(?:inkscape|sodipodi|sketch|xlink)|inkscape:[a-z-]+|sodipodi:[a-z-]+)="[^"]*"/gi, "")
    .replace(/>\s+</g, "><")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function recolorSvg(svg: string, overrideFill: boolean, fillHex: string, overrideStroke: boolean, strokeHex: string): string {
  let out = svg;
  if (overrideFill) {
    out = out.replace(/fill="(?!none|transparent|url\()[^"]*"/gi, `fill="${fillHex}"`);
  }
  if (overrideStroke) {
    out = out.replace(/stroke="(?!none|transparent|url\()[^"]*"/gi, `stroke="${strokeHex}"`);
  }
  return out;
}

function parseSvgDimensions(svg: string): { width: number; height: number } {
  const vbMatch = svg.match(/viewBox\s*=\s*["']([^"']+)["']/i);
  if (vbMatch) {
    const parts = vbMatch[1].trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      return { width: Math.round(parts[2]), height: Math.round(parts[3]) };
    }
  }
  const wMatch = svg.match(/\bwidth\s*=\s*["'](\d+(?:\.\d+)?)/i);
  const hMatch = svg.match(/\bheight\s*=\s*["'](\d+(?:\.\d+)?)/i);
  return {
    width: wMatch ? Math.max(16, Math.round(Number(wMatch[1]))) : 512,
    height: hMatch ? Math.max(16, Math.round(Number(hMatch[1]))) : 512,
  };
}

function svgToDataUri(svg: string): string {
  const encoded = encodeURIComponent(svg)
    .replace(/'/g, "%27")
    .replace(/"/g, "%22");
  return `data:image/svg+xml;charset=utf-8,${encoded}`;
}

export function SvgViewerTool() {
  const toast = useToast();
  const [svgCode, setSvgCode] = useState(SAMPLE_SVG);
  const [fileName, setFileName] = useState("zestbench-icon");
  const [zoom, setZoom] = useState(100);
  const [minify, setMinify] = useState(true);
  const [overrideFill, setOverrideFill] = useState(false);
  const [fillColor, setFillColor] = useState("#ea580c");
  const [overrideStroke, setOverrideStroke] = useState(false);
  const [strokeColor, setStrokeColor] = useState("#111215");
  const [rasterFormat, setRasterFormat] = useState<RasterFormat>("png");
  const [scale, setScale] = useState<ExportScale>("2");
  const [exporting, setExporting] = useState(false);

  const parsed = useMemo(() => {
    const trimmed = svgCode.trim();
    if (!trimmed) return { ok: false as const, error: "Paste SVG markup or drop an .svg file." };
    if (!/<svg[\s>]/i.test(trimmed)) {
      return { ok: false as const, error: "Input does not appear to contain a valid <svg> root element." };
    }
    const sanitized = sanitizeSvgMarkup(trimmed);
    const recolored = recolorSvg(sanitized, overrideFill, fillColor, overrideStroke, strokeColor);
    const processed = minify ? minifySvgMarkup(recolored) : recolored;
    const dims = parseSvgDimensions(processed);
    const originalBytes = new TextEncoder().encode(trimmed).length;
    const processedBytes = new TextEncoder().encode(processed).length;
    const savedBytes = Math.max(0, originalBytes - processedBytes);
    const savedPct = originalBytes > 0 ? Math.round((savedBytes / originalBytes) * 100) : 0;
    const dataUri = svgToDataUri(processed);
    return {
      ok: true as const,
      processed,
      dims,
      originalBytes,
      processedBytes,
      savedBytes,
      savedPct,
      dataUri,
    };
  }, [fillColor, minify, overrideFill, overrideStroke, strokeColor, svgCode]);

  const handleUpload = (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setFileName(file.name.replace(/\.svg$/i, ""));
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSvgCode(reader.result);
        toast(`Loaded ${file.name}`);
      }
    };
    reader.readAsText(file);
  };

  const handleRasterExport = async () => {
    if (!parsed.ok || exporting) return;
    setExporting(true);
    try {
      const factor = Number(scale);
      const outW = Math.min(4096, Math.max(16, Math.round(parsed.dims.width * factor)));
      const outH = Math.min(4096, Math.max(16, Math.round(parsed.dims.height * factor)));
      let svgForCanvas = parsed.processed;
      if (!/\bxmlns=/.test(svgForCanvas)) {
        svgForCanvas = svgForCanvas.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
      }
      const img = new Image();
      const loaded = new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Could not render SVG onto canvas"));
      });
      img.src = svgToDataUri(svgForCanvas);
      await loaded;

      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext("2d")!;
      ctx.clearRect(0, 0, outW, outH);
      ctx.drawImage(img, 0, 0, outW, outH);
      const mime = rasterFormat === "webp" ? "image/webp" : "image/png";
      const blob = await canvasToBlob(canvas, mime, 0.95);
      await downloadBlob(blob, `${fileName || "vector"}-${factor}x.${rasterFormat}`);
      toast(`Exported ${outW}×${outH} ${rasterFormat.toUpperCase()}`);
    } catch {
      toast("Could not rasterize this SVG. Ensure it has valid XML syntax.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="Live SVG checkerboard preview"
            meta="Zoomable transparent canvas with instant fill/stroke recoloring"
            actions={
              parsed.ok ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <CopyButton text={parsed.processed} label="Copy SVG" />
                  <CopyButton text={parsed.dataUri} label="Data URI" />
                  <button
                    type="button"
                    disabled={exporting}
                    className="btn btn-primary btn-sm"
                    onClick={handleRasterExport}
                  >
                    <Download className="h-3.5 w-3.5" />
                    {exporting ? "Exporting…" : `Export ${scale}× ${rasterFormat.toUpperCase()}`}
                  </button>
                </div>
              ) : null
            }
            footer={
              <PreviewFooter>
                {parsed.ok
                  ? `${parsed.dims.width} × ${parsed.dims.height} viewBox · ${formatBytes(parsed.processedBytes)} (${parsed.savedPct}% smaller)`
                  : "Paste SVG markup or drop a local .svg file"}
              </PreviewFooter>
            }
          >
            <div className="checker flex min-h-[280px] items-center justify-center overflow-auto rounded-xl border border-line p-6">
              {parsed.ok ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={parsed.dataUri}
                  alt="SVG preview"
                  style={{
                    width: `${Math.round((parsed.dims.width * zoom) / 100)}px`,
                    maxWidth: "none",
                    height: "auto",
                  }}
                  className="transition-all duration-150"
                />
              ) : (
                <p className="text-xs font-semibold text-muted">{parsed.error}</p>
              )}
            </div>

            <div className="mt-4">
              <UploadZone
                onFiles={handleUpload}
                accept=".svg,image/svg+xml"
                maxSizeMB={5}
                compact
                title="Drop an .svg file or click to upload"
                hint="SVG files up to 5 MB · Processed 100% locally"
              />
            </div>
          </PreviewCard>

          <PreviewCard
            title="SVG markup editor & optimized output"
            meta="Edit raw SVG XML directly and copy cleaned output"
            actions={
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setSvgCode(SAMPLE_SVG)}
                >
                  <Sparkles className="h-3.5 w-3.5" /> Sample
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setSvgCode("")}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear
                </button>
              </div>
            }
          >
            <div className="space-y-4">
              <textarea
                value={svgCode}
                onChange={(e) => setSvgCode(e.target.value)}
                rows={7}
                spellCheck={false}
                aria-label="SVG markup source"
                placeholder="<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'>...</svg>"
                className="input font-mono text-[12px] leading-relaxed"
              />

              {!parsed.ok && svgCode.trim() ? <Notice tone="error">{parsed.error}</Notice> : null}

              {parsed.ok ? (
                <CodeBlock
                  code={parsed.processed}
                  label={minify ? "OPTIMIZED SVG" : "PROCESSED SVG"}
                  language="xml"
                  maxHeight={200}
                />
              ) : null}
            </div>
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="SVG controls"
          subtitle="Zoom, cleanup, recolor & raster export"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setSvgCode(SAMPLE_SVG);
                setZoom(100);
                setMinify(true);
                setOverrideFill(false);
                setOverrideStroke(false);
                setScale("2");
                setRasterFormat("png");
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Preview & cleanup">
            <Slider
              label="Preview zoom"
              value={zoom}
              min={25}
              max={250}
              step={25}
              unit="%"
              onChange={setZoom}
            />
            <Toggle
              label="Minify & clean SVG"
              hint="Strips comments, XML headers, metadata & extra spaces"
              checked={minify}
              onChange={setMinify}
            />
          </ControlSection>

          <ControlSection title="Quick recolor override">
            <Toggle
              label="Override fill color"
              checked={overrideFill}
              onChange={setOverrideFill}
            />
            {overrideFill ? (
              <ColorField label="Fill color" value={fillColor} onChange={setFillColor} />
            ) : null}
            <Toggle
              label="Override stroke color"
              checked={overrideStroke}
              onChange={setOverrideStroke}
            />
            {overrideStroke ? (
              <ColorField label="Stroke color" value={strokeColor} onChange={setStrokeColor} />
            ) : null}
          </ControlSection>

          <ControlSection title="Raster & vector export">
            <Segmented<RasterFormat>
              ariaLabel="Raster export format"
              value={rasterFormat}
              onChange={setRasterFormat}
              options={[
                { value: "png", label: "PNG" },
                { value: "webp", label: "WebP" },
              ]}
            />
            <Segmented<ExportScale>
              ariaLabel="Export resolution scale"
              value={scale}
              onChange={setScale}
              options={[
                { value: "1", label: "1×" },
                { value: "2", label: "2×" },
                { value: "3", label: "3×" },
                { value: "4", label: "4×" },
              ]}
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!parsed.ok}
                className="btn btn-sm w-full"
                onClick={() => {
                  if (!parsed.ok) return;
                  downloadText(parsed.processed, `${fileName || "vector"}.min.svg`, "image/svg+xml");
                  toast("Downloaded optimized .svg");
                }}
              >
                <Download className="h-3.5 w-3.5" /> .SVG
              </button>
              <button
                type="button"
                disabled={!parsed.ok || exporting}
                className="btn btn-primary btn-sm w-full"
                onClick={handleRasterExport}
              >
                <Download className="h-3.5 w-3.5" /> .{rasterFormat.toUpperCase()}
              </button>
            </div>
          </ControlSection>

          <ControlSection title="Optimization stats">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat
                label="Original"
                value={parsed.ok ? formatBytes(parsed.originalBytes) : "—"}
              />
              <MiniStat
                label="Optimized"
                value={parsed.ok ? formatBytes(parsed.processedBytes) : "—"}
              />
              <MiniStat
                label="Saved"
                value={parsed.ok ? `${parsed.savedPct}%` : "—"}
              />
              <MiniStat
                label="Export px"
                value={
                  parsed.ok
                    ? `${Math.round(parsed.dims.width * Number(scale))}×${Math.round(parsed.dims.height * Number(scale))}`
                    : "—"
                }
              />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
