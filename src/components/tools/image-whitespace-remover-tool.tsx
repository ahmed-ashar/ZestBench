"use client";

import { Download, RotateCcw, ScanLine, Scissors } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { SelectField, Slider, useToast } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  EmptyCanvas,
  ImageUploader,
  PreviewCard,
  PreviewFooter,
  SelectedFile,
  ToolLayout,
  useImageFile,
} from "@/components/tools/shared";
import { canvasToBlob, createCanvas, downloadBlob, extFor, mimeFor, type ImageFormat } from "@/lib/image";
import { formatBytes, rgbToHex } from "@/lib/utils";

type Bounds = { x: number; y: number; w: number; h: number };

function detectBounds(image: HTMLImageElement, tolerance: number): { bounds: Bounds; color: string; transparent: boolean } {
  const max = 600;
  const scale = Math.min(1, max / Math.max(image.naturalWidth, image.naturalHeight));
  const w = Math.max(1, Math.round(image.naturalWidth * scale));
  const h = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = createCanvas(w, h);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    return { bounds: { x: 0, y: 0, w: image.naturalWidth, h: image.naturalHeight }, color: "#ffffff", transparent: false };
  }
  context.drawImage(image, 0, 0, w, h);
  const { data } = context.getImageData(0, 0, w, h);
  const corners = [
    0,
    (w - 1) * 4,
    (h - 1) * w * 4,
    ((h - 1) * w + (w - 1)) * 4,
  ];
  let transparent = true;
  let cr = 0;
  let cg = 0;
  let cb = 0;
  let sampled = 0;
  for (const index of corners) {
    if (data[index + 3] > 24) {
      transparent = false;
      cr += data[index];
      cg += data[index + 1];
      cb += data[index + 2];
      sampled += 1;
    }
  }
  if (sampled > 0) {
    cr = Math.round(cr / sampled);
    cg = Math.round(cg / sampled);
    cb = Math.round(cb / sampled);
  }
  const threshold = 4 + (tolerance / 100) * 90;
  let left = w;
  let top = h;
  let right = -1;
  let bottom = -1;
  const factor = image.naturalWidth / w;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const index = (y * w + x) * 4;
      const alpha = data[index + 3];
      let content = false;
      if (transparent) {
        content = alpha > 16;
      } else {
        const diff = Math.max(
          Math.abs(data[index] - cr),
          Math.abs(data[index + 1] - cg),
          Math.abs(data[index + 2] - cb),
        );
        content = alpha > 16 && diff > threshold;
      }
      if (content) {
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x);
        bottom = Math.max(bottom, y);
      }
    }
  }
  if (right < 0 || bottom < 0) {
    return {
      bounds: { x: 0, y: 0, w: image.naturalWidth, h: image.naturalHeight },
      color: rgbToHex(cr, cg, cb),
      transparent,
    };
  }
  return {
    bounds: {
      x: Math.max(0, Math.floor(left * factor) - 2),
      y: Math.max(0, Math.floor(top * factor) - 2),
      w: Math.min(image.naturalWidth, Math.ceil((right - left + 1) * factor) + 4),
      h: Math.min(image.naturalHeight, Math.ceil((bottom - top + 1) * factor) + 4),
    },
    color: rgbToHex(cr, cg, cb),
    transparent,
  };
}

export function ImageWhitespaceRemoverTool() {
  const toast = useToast();
  const source = useImageFile();
  const [tolerance, setTolerance] = useState(12);
  const [padding, setPadding] = useState(0);
  const [bounds, setBounds] = useState<Bounds | null>(null);
  const [detectedColor, setDetectedColor] = useState("#ffffff");
  const [transparentBg, setTransparentBg] = useState(false);
  const [fill, setFill] = useState<"auto" | "transparent" | "white">("auto");
  const [format, setFormat] = useState<ImageFormat>("png");
  const [quality, setQuality] = useState(92);
  const [working, setWorking] = useState(false);
  const [fullImage, setFullImage] = useState(false);
  const [busy, setBusy] = useState(false);
  const [scanKey, setScanKey] = useState(0);

  useEffect(() => {
    if (!source.image) {
      setBounds(null);
      return;
    }
    let cancelled = false;
    setWorking(true);
    const timer = setTimeout(() => {
      if (cancelled) return;
      const result = detectBounds(source.image as HTMLImageElement, tolerance);
      setBounds(result.bounds);
      setDetectedColor(result.color);
      setTransparentBg(result.transparent);
      setWorking(false);
      setFullImage(false);
    }, 120);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [source.image, tolerance, scanKey]);

  const output = bounds
    ? {
        x: Math.max(0, bounds.x - padding),
        y: Math.max(0, bounds.y - padding),
        w: Math.max(1, Math.min((source.image?.naturalWidth ?? bounds.x + bounds.w) - Math.max(0, bounds.x - padding), bounds.w + padding * 2)),
        h: Math.max(1, Math.min((source.image?.naturalHeight ?? bounds.y + bounds.h) - Math.max(0, bounds.y - padding), bounds.h + padding * 2)),
      }
    : null;

  const paint = useCallback(
    (canvas: HTMLCanvasElement, scale: number, exportMode: boolean) => {
      if (!source.image || !output) return;
      const context = canvas.getContext("2d");
      if (!context) return;
      const width = Math.max(1, Math.round(output.w * scale));
      const height = Math.max(1, Math.round(output.h * scale));
      canvas.width = width;
      canvas.height = height;
      const targetFormat = exportMode ? format : "png";
      const useTransparent = targetFormat !== "jpg" && (fill === "transparent" || (fill === "auto" && transparentBg));
      if (!useTransparent) {
        context.fillStyle = fill === "white" ? "#ffffff" : detectedColor;
        context.fillRect(0, 0, width, height);
      }
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      context.drawImage(
        source.image,
        output.x,
        output.y,
        output.w,
        output.h,
        0,
        0,
        width,
        height,
      );
    },
    [detectedColor, fill, format, output, source.image, transparentBg],
  );

  useEffect(() => {
    const canvas = document.getElementById("trim-preview") as HTMLCanvasElement | null;
    if (!canvas || !output) return;
    const max = 1400;
    const scale = Math.min(1, max / Math.max(output.w, output.h));
    paint(canvas, scale, false);
  }, [paint, output]);

  const download = async () => {
    if (!source.image || !output || busy) return;
    setBusy(true);
    try {
      const canvas = createCanvas(output.w, output.h);
      const context = canvas.getContext("2d");
      if (!context) return;
      if (format === "jpg") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
      } else if (fill !== "transparent" && !(fill === "auto" && transparentBg)) {
        context.fillStyle = fill === "white" ? "#ffffff" : detectedColor;
        context.fillRect(0, 0, canvas.width, canvas.height);
      }
      context.drawImage(source.image, output.x, output.y, output.w, output.h, 0, 0, canvas.width, canvas.height);
      const blob = await canvasToBlob(canvas, mimeFor(format), quality / 100);
      await downloadBlob(blob, `trimmed-${canvas.width}x${canvas.height}.${extFor(format)}`);
      toast("Trimmed image downloaded");
    } finally {
      setBusy(false);
    }
  };

  const trimPercent =
    source.image && bounds && !fullImage
      ? Math.max(0, 100 - ((bounds.w * bounds.h) / (source.image.naturalWidth * source.image.naturalHeight)) * 100)
      : 0;

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Trim preview"
          meta={output ? `${output.w} × ${output.h}px · ${Math.round(trimPercent)}% area removed` : "Upload an image"}
          actions={
            output ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => void download()} disabled={busy}>
                <Download className="h-3.5 w-3.5" /> {busy ? "Rendering…" : "Download"}
              </button>
            ) : null
          }
          footer={<PreviewFooter>Detects a plain or transparent border and crops to the content.</PreviewFooter>}
        >
          {source.image && output ? (
            <>
              <div className={`flex min-h-[320px] items-center justify-center overflow-hidden rounded-xl border border-line p-4 ${transparentBg || fill === "transparent" ? "checker" : "bg-panel-2"}`}>
                <canvas
                  id="trim-preview"
                  className="h-auto max-h-[470px] w-auto max-w-full rounded-md shadow-sm"
                  aria-label="Trimmed preview"
                />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  ["Original", `${source.image.naturalWidth} × ${source.image.naturalHeight}`],
                  ["Output", `${output.w} × ${output.h}`],
                  ["Detected", transparentBg ? "transparent" : detectedColor],
                  ["Trimmed", `${Math.round(trimPercent)}%`],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg border border-line bg-panel px-2.5 py-2">
                    <p className="text-[8.5px] font-bold uppercase tracking-wider text-muted">{label}</p>
                    <p className="mt-0.5 font-mono text-[10.5px] font-bold">{value}</p>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <button type="button" className="chip hover:border-line-strong hover:text-ink" onClick={() => setTolerance(4)}>
                  Tight trim
                </button>
                <button type="button" className="chip hover:border-line-strong hover:text-ink" onClick={() => setTolerance(20)}>
                  Balanced
                </button>
                <button type="button" className="chip hover:border-line-strong hover:text-ink" onClick={() => setTolerance(40)}>
                  Aggressive
                </button>
                <button
                  type="button"
                  className="chip hover:border-line-strong hover:text-ink"
                  onClick={() => {
                    setFullImage(true);
                    if (source.image) {
                      setBounds({ x: 0, y: 0, w: source.image.naturalWidth, h: source.image.naturalHeight });
                    }
                  }}
                >
                  Full image
                </button>
              </div>
            </>
          ) : (
            <EmptyCanvas title="Drop an image to trim" hint="Remove solid borders, scanner margins, or empty transparent space in one pass." />
          )}
        </PreviewCard>
      }
      controls={
        <ControlCard subtitle="Find the content. Lose the border.">
          <ControlSection title="Image">
            {source.file && source.image ? (
              <SelectedFile
                file={source.file}
                image={source.image}
                onReplace={(files) => {
                  source.load(files);
                  setBounds(null);
                }}
                onRemove={source.reset}
              />
            ) : (
              <ImageUploader onFiles={source.load} maxSizeMB={15} />
            )}
            {source.error ? <p className="text-[10.5px] text-red-500">{source.error}</p> : null}
          </ControlSection>

          <ControlSection title="Detection">
            <Slider label="Tolerance" value={tolerance} min={0} max={100} unit="%" onChange={setTolerance} hint="Higher values trim more shades close to the border color." />
            <Slider label="Padding" value={padding} min={0} max={300} unit="px" onChange={setPadding} />
            <div className="flex items-center gap-2 rounded-lg border border-line bg-panel-2 p-2.5">
              <span className="h-6 w-6 shrink-0 rounded border border-black/10" style={{ background: transparentBg ? "transparent" : detectedColor }} />
              <div className="min-w-0">
                <p className="text-[10px] font-bold">{transparentBg ? "Transparent border" : `Border color ${detectedColor}`}</p>
                <p className="text-[9.5px] text-muted">{working ? "Scanning pixels…" : "Detected from the four corners"}</p>
              </div>
            </div>
            <button type="button" className="btn btn-sm w-full" onClick={() => setScanKey((key) => key + 1)}>
              <ScanLine className="h-3.5 w-3.5" /> Re-scan border
            </button>
          </ControlSection>

          <ControlSection title="Background">
            <SelectField
              label="Fill"
              value={fill}
              onChange={(value) => setFill(value as typeof fill)}
              options={[
                { value: "auto", label: "Auto — detected border color" },
                { value: "transparent", label: "Transparent" },
                { value: "white", label: "White" },
              ]}
            />
            <SelectField
              label="Format"
              value={format}
              onChange={(value) => setFormat(value as ImageFormat)}
              options={[
                { value: "png", label: "PNG — supports transparency" },
                { value: "jpg", label: "JPG — white background" },
                { value: "webp", label: "WebP" },
              ]}
            />
            {format !== "png" ? <Slider label="Quality" value={quality} min={20} max={100} unit="%" onChange={setQuality} /> : null}
            <p className="text-[10px] leading-relaxed text-muted">
              JPG always uses white behind transparent pixels. Choose PNG or WebP to keep real transparency.
            </p>
          </ControlSection>

          <ControlSection title="Result">
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn btn-sm" onClick={() => source.image && setBounds({ x: 0, y: 0, w: source.image.naturalWidth, h: source.image.naturalHeight })}>
                <Scissors className="h-3.5 w-3.5" /> No trim
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setTolerance(12);
                  setPadding(0);
                  setFill("auto");
                  setFormat("png");
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            </div>
            <button type="button" className="btn btn-primary w-full" onClick={() => void download()} disabled={!source.image || busy}>
              <Download className="h-4 w-4" /> Download trimmed image
            </button>
            <p className="text-[10px] text-muted">
              {source.file ? `Source: ${formatBytes(source.file.size)} · ` : ""}
              {bounds ? `${bounds.w} × ${bounds.h} content area` : ""}
            </p>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
