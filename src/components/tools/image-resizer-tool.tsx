"use client";

import { Download, Image as ImageIcon, Link2, RotateCcw, Unlink } from "lucide-react";
import { useEffect, useState } from "react";
import { NumberField, SelectField, Slider, Toggle, useToast } from "@/components/ui";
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
import { clamp, formatBytes } from "@/lib/utils";

const presets = [1920, 1280, 1024, 800, 640, 480, 300];

export function ImageResizerTool() {
  const toast = useToast();
  const source = useImageFile();
  const [width, setWidth] = useState(1200);
  const [height, setHeight] = useState(800);
  const [ratio, setRatio] = useState(1.5);
  const [locked, setLocked] = useState(true);
  const [allowUpscale, setAllowUpscale] = useState(false);
  const [format, setFormat] = useState<ImageFormat>("png");
  const [quality, setQuality] = useState(92);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!source.image) return;
    setWidth(source.image.naturalWidth);
    setHeight(source.image.naturalHeight);
    setRatio(source.image.naturalWidth / source.image.naturalHeight);
    setFormat("png");
  }, [source.image]);

  const changeWidth = (value: number) => {
    const max = allowUpscale ? 12000 : Math.min(12000, source.image?.naturalWidth ?? 12000);
    const next = clamp(Math.round(value), 1, max);
    setWidth(next);
    if (locked) setHeight(Math.max(1, Math.round(next / ratio)));
  };

  const changeHeight = (value: number) => {
    const max = allowUpscale ? 12000 : Math.min(12000, source.image?.naturalHeight ?? 12000);
    const next = clamp(Math.round(value), 1, max);
    setHeight(next);
    if (locked) setWidth(Math.max(1, Math.round(next * ratio)));
  };

  const applyPercent = (percent: number) => {
    if (!source.image) return;
    setWidth(Math.round(source.image.naturalWidth * (percent / 100)));
    setHeight(Math.round(source.image.naturalHeight * (percent / 100)));
  };

  const applyWidthPreset = (value: number) => {
    const natural = source.image?.naturalWidth ?? value;
    const next = allowUpscale ? value : Math.min(value, natural);
    setWidth(next);
    setHeight(Math.max(1, Math.round(next / ratio)));
  };

  const download = async () => {
    if (!source.image || busy) return;
    setBusy(true);
    try {
      const outW = clamp(Math.round(width), 1, 12000);
      const outH = clamp(Math.round(height), 1, 12000);
      const canvas = createCanvas(outW, outH);
      const context = canvas.getContext("2d");
      if (!context) return;
      if (format === "jpg") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, outW, outH);
      }
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      context.drawImage(source.image, 0, 0, outW, outH);
      const blob = await canvasToBlob(canvas, mimeFor(format), quality / 100);
      await downloadBlob(blob, `resized-${outW}x${outH}.${extFor(format)}`);
      toast("Resized image downloaded");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Resize preview"
          meta={source.image ? `${source.image.naturalWidth} × ${source.image.naturalHeight} → ${width} × ${height}` : "Upload an image"}
          actions={
            source.image ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => void download()} disabled={busy}>
                <Download className="h-3.5 w-3.5" /> {busy ? "Rendering…" : "Download"}
              </button>
            ) : null
          }
          footer={<PreviewFooter>High-quality resampling happens locally on a canvas.</PreviewFooter>}
        >
          {source.image ? (
            <>
              <div className="checker flex min-h-[300px] items-center justify-center overflow-hidden rounded-xl border border-line p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={source.url}
                  alt="Resize preview"
                  className="h-auto max-h-[440px] w-auto max-w-full rounded-md shadow-sm"
                />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  ["Original", `${source.image.naturalWidth} × ${source.image.naturalHeight}`],
                  ["Output", `${width} × ${height}`],
                  ["Megapixels", `${((width * height) / 1_000_000).toFixed(2)} MP`],
                  ["Source size", formatBytes(source.file?.size ?? 0)],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg border border-line bg-panel px-2.5 py-2">
                    <p className="text-[8.5px] font-bold uppercase tracking-wider text-muted">{label}</p>
                    <p className="mt-0.5 font-mono text-[10.5px] font-bold">{value}</p>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {[25, 50, 75, 100].map((percent) => (
                  <button key={percent} type="button" className="chip hover:border-line-strong hover:text-ink" onClick={() => applyPercent(percent)}>
                    {percent}%
                  </button>
                ))}
                <button
                  type="button"
                  className="chip hover:border-line-strong hover:text-ink"
                  onClick={() => {
                    setWidth(source.image?.naturalWidth ?? 1200);
                    setHeight(source.image?.naturalHeight ?? 800);
                  }}
                >
                  Original size
                </button>
              </div>
            </>
          ) : (
            <EmptyCanvas title="Drop an image to resize" hint="The image is never uploaded. Choose exact pixels, a percentage, or a width preset." />
          )}
        </PreviewCard>
      }
      controls={
        <ControlCard subtitle="Exact dimensions, without a server.">
          <ControlSection title="Image">
            {source.file && source.image ? (
              <SelectedFile file={source.file} image={source.image} onReplace={source.load} onRemove={source.reset} />
            ) : (
              <ImageUploader onFiles={source.load} maxSizeMB={15} />
            )}
            {source.error ? <p className="text-[10.5px] text-red-500">{source.error}</p> : null}
          </ControlSection>

          <ControlSection
            title="Dimensions"
            action={
              <button type="button" className="icon-btn h-7 w-7" onClick={() => setLocked((value) => !value)} title={locked ? "Unlink aspect ratio" : "Lock aspect ratio"}>
                {locked ? <Link2 className="h-3.5 w-3.5" /> : <Unlink className="h-3.5 w-3.5" />}
              </button>
            }
          >
            <div className="grid grid-cols-2 gap-2">
              <NumberField label="Width" value={width} min={1} max={12000} unit="px" onChange={changeWidth} />
              <NumberField label="Height" value={height} min={1} max={12000} unit="px" onChange={changeHeight} />
            </div>
            <Toggle label="Lock aspect ratio" checked={locked} onChange={setLocked} hint={`${ratio.toFixed(3)} : 1`} />
            <Toggle label="Allow upscaling" checked={allowUpscale} onChange={setAllowUpscale} hint="Upscaling cannot add real detail." />
            <div className="flex flex-wrap gap-1.5">
              {presets.map((preset) => (
                <button key={preset} type="button" className="chip hover:border-line-strong hover:text-ink" onClick={() => applyWidthPreset(preset)}>
                  {preset}w
                </button>
              ))}
            </div>
          </ControlSection>

          <ControlSection title="Output">
            <SelectField
              label="Format"
              value={format}
              onChange={(value) => setFormat(value as ImageFormat)}
              options={[
                { value: "png", label: "PNG — lossless" },
                { value: "jpg", label: "JPG — smaller photos" },
                { value: "webp", label: "WebP — best for web" },
              ]}
            />
            {format !== "png" ? <Slider label="Quality" value={quality} min={20} max={100} unit="%" onChange={setQuality} /> : null}
            <button type="button" className="btn btn-primary w-full" onClick={() => void download()} disabled={!source.image || busy}>
              <Download className="h-4 w-4" /> Download resized image
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm w-full"
              onClick={() => {
                if (!source.image) return;
                setWidth(source.image.naturalWidth);
                setHeight(source.image.naturalHeight);
                setLocked(true);
                setFormat("png");
                setQuality(92);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset dimensions
            </button>
          </ControlSection>

          <ControlSection title="Tips">
            <ul className="space-y-2 text-[10.5px] leading-relaxed text-muted">
              <li>Resize to the largest size the image will actually display, not the source size.</li>
              <li>WebP at 80% quality is a strong default for photography on the web.</li>
              <li>
                <span className="inline-flex items-center gap-1"><ImageIcon className="h-3 w-3" /> Transparent pixels</span> survive PNG and WebP, but JPG fills them with white.
              </li>
            </ul>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
