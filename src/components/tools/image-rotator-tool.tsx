"use client";

import { Download, FlipHorizontal2, FlipVertical2, RotateCcw, RotateCw } from "lucide-react";
import { useState } from "react";
import { CopyButton, SelectField, Slider, Toggle, useToast } from "@/components/ui";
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

export function ImageRotatorTool() {
  const toast = useToast();
  const source = useImageFile();
  const [angle, setAngle] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [format, setFormat] = useState<ImageFormat>("png");
  const [quality, setQuality] = useState(92);
  const [busy, setBusy] = useState(false);

  const radians = (angle * Math.PI) / 180;
  const outWidth = source.image
    ? Math.round(
        Math.abs(source.image.naturalWidth * Math.cos(radians)) +
          Math.abs(source.image.naturalHeight * Math.sin(radians)),
      )
    : 0;
  const outHeight = source.image
    ? Math.round(
        Math.abs(source.image.naturalWidth * Math.sin(radians)) +
          Math.abs(source.image.naturalHeight * Math.cos(radians)),
      )
    : 0;

  const transform = `rotate(${angle}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})`;

  const download = async () => {
    if (!source.image || busy) return;
    setBusy(true);
    try {
      const image = source.image;
      const rad = (angle * Math.PI) / 180;
      const w = Math.abs(image.naturalWidth * Math.cos(rad)) + Math.abs(image.naturalHeight * Math.sin(rad));
      const h = Math.abs(image.naturalWidth * Math.sin(rad)) + Math.abs(image.naturalHeight * Math.cos(rad));
      const canvas = createCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
      const context = canvas.getContext("2d");
      if (!context) return;
      if (format === "jpg") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
      }
      context.translate(canvas.width / 2, canvas.height / 2);
      context.rotate(rad);
      context.scale(flipH ? -1 : 1, flipV ? -1 : 1);
      context.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);
      const blob = await canvasToBlob(canvas, mimeFor(format), quality / 100);
      await downloadBlob(blob, `rotated-${canvas.width}x${canvas.height}.${extFor(format)}`);
      toast("Rotated image downloaded");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Transform preview"
          meta={source.image ? `${source.image.naturalWidth} × ${source.image.naturalHeight} → ${outWidth} × ${outHeight}` : "Upload an image"}
          actions={
            source.image ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => void download()} disabled={busy}>
                <Download className="h-3.5 w-3.5" /> {busy ? "Rendering…" : "Download"}
              </button>
            ) : null
          }
          footer={<PreviewFooter>Rotation expands the canvas so no corner is clipped.</PreviewFooter>}
        >
          {source.image ? (
            <>
              <div className="checker flex min-h-[330px] items-center justify-center overflow-hidden rounded-xl border border-line p-6">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={source.url}
                  alt="Rotation preview"
                  className="h-auto max-h-[430px] w-auto max-w-full rounded-md shadow-md transition-transform duration-200"
                  style={{ transform }}
                />
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button type="button" className="btn btn-sm" onClick={() => setAngle((value) => value - 90)}>
                    <RotateCcw className="h-3.5 w-3.5" /> 90° left
                  </button>
                  <button type="button" className="btn btn-sm" onClick={() => setAngle((value) => value + 90)}>
                    <RotateCw className="h-3.5 w-3.5" /> 90° right
                  </button>
                  <button type="button" className={`btn btn-sm ${flipH ? "!border-accent !bg-accent-soft" : ""}`} onClick={() => setFlipH((value) => !value)}>
                    <FlipHorizontal2 className="h-3.5 w-3.5" /> Flip X
                  </button>
                  <button type="button" className={`btn btn-sm ${flipV ? "!border-accent !bg-accent-soft" : ""}`} onClick={() => setFlipV((value) => !value)}>
                    <FlipVertical2 className="h-3.5 w-3.5" /> Flip Y
                  </button>
                </div>
                <CopyButton text={`transform: ${transform};`} label="Copy CSS" />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {[
                  ["Angle", `${angle}°`],
                  ["Output width", `${outWidth}px`],
                  ["Output height", `${outHeight}px`],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg border border-line bg-panel px-2.5 py-2">
                    <p className="text-[8.5px] font-bold uppercase tracking-wider text-muted">{label}</p>
                    <p className="mt-0.5 font-mono text-[11px] font-bold">{value}</p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <EmptyCanvas title="Drop an image to rotate" hint="Use 90° buttons for exact turns or the slider for any angle. Flips can be combined." />
          )}
        </PreviewCard>
      }
      controls={
        <ControlCard subtitle="Turn, flip, export.">
          <ControlSection title="Image">
            {source.file && source.image ? (
              <SelectedFile file={source.file} image={source.image} onReplace={source.load} onRemove={source.reset} />
            ) : (
              <ImageUploader onFiles={source.load} maxSizeMB={15} />
            )}
            {source.error ? <p className="text-[10.5px] text-red-500">{source.error}</p> : null}
          </ControlSection>

          <ControlSection title="Rotation">
            <Slider label="Angle" value={angle} min={-180} max={180} unit="°" onChange={setAngle} />
            <div className="grid grid-cols-4 gap-2">
              {[0, 90, 180, 270].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`btn btn-sm ${angle === preset ? "!border-accent !bg-accent-soft" : ""}`}
                  onClick={() => setAngle(preset)}
                >
                  {preset}°
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={`btn btn-sm ${flipH ? "!border-accent !bg-accent-soft" : ""}`} onClick={() => setFlipH((value) => !value)}>
                <FlipHorizontal2 className="h-3.5 w-3.5" /> Horizontal flip
              </button>
              <button type="button" className={`btn btn-sm ${flipV ? "!border-accent !bg-accent-soft" : ""}`} onClick={() => setFlipV((value) => !value)}>
                <FlipVertical2 className="h-3.5 w-3.5" /> Vertical flip
              </button>
            </div>
            <Toggle label="Mirror horizontally" checked={flipH} onChange={setFlipH} />
            <Toggle label="Mirror vertically" checked={flipV} onChange={setFlipV} />
          </ControlSection>

          <ControlSection title="Output">
            <SelectField
              label="Format"
              value={format}
              onChange={(value) => setFormat(value as ImageFormat)}
              options={[
                { value: "png", label: "PNG" },
                { value: "jpg", label: "JPG" },
                { value: "webp", label: "WebP" },
              ]}
            />
            {format !== "png" ? <Slider label="Quality" value={quality} min={20} max={100} unit="%" onChange={setQuality} /> : null}
            <button type="button" className="btn btn-primary w-full" onClick={() => void download()} disabled={!source.image || busy}>
              <Download className="h-4 w-4" /> Download transformed image
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm w-full"
              onClick={() => {
                setAngle(0);
                setFlipH(false);
                setFlipV(false);
                setFormat("png");
                setQuality(92);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset transform
            </button>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
