"use client";

import { Check, Crop as CropIcon, Download, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { NumberField, SelectField, Slider, useToast } from "@/components/ui";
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
import { clamp } from "@/lib/utils";

type Crop = { x: number; y: number; w: number; h: number };
type Aspect = { label: string; value: number | null };

const aspects: Aspect[] = [
  { label: "Free", value: null },
  { label: "1:1", value: 1 },
  { label: "4:3", value: 4 / 3 },
  { label: "3:2", value: 3 / 2 },
  { label: "16:9", value: 16 / 9 },
  { label: "9:16", value: 9 / 16 },
  { label: "4:5", value: 4 / 5 },
  { label: "2:3", value: 2 / 3 },
];

export function ImageCropperTool() {
  const toast = useToast();
  const source = useImageFile();
  const [crop, setCrop] = useState<Crop>({ x: 0, y: 0, w: 100, h: 100 });
  const [aspect, setAspect] = useState<number | null>(null);
  const [format, setFormat] = useState<ImageFormat>("png");
  const [quality, setQuality] = useState(92);
  const [previewUrl, setPreviewUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!source.image) return;
    const next = { x: 0, y: 0, w: source.image.naturalWidth, h: source.image.naturalHeight };
    setCrop(next);
    setAspect(null);
  }, [source.image]);

  useEffect(() => {
    if (!source.image) {
      setPreviewUrl("");
      return;
    }
    const canvas = createCanvas(Math.max(1, Math.round(crop.w)), Math.max(1, Math.round(crop.h)));
    const context = canvas.getContext("2d");
    if (!context) return;
    context.drawImage(source.image, crop.x, crop.y, crop.w, crop.h, 0, 0, canvas.width, canvas.height);
    setPreviewUrl(canvas.toDataURL("image/png"));
  }, [crop, source.image]);

  const centeredCrop = (ratio: number | null): Crop => {
    const image = source.image;
    if (!image) return crop;
    const nw = image.naturalWidth;
    const nh = image.naturalHeight;
    if (!ratio) return { x: 0, y: 0, w: nw, h: nh };
    let w = nw;
    let h = w / ratio;
    if (h > nh) {
      h = nh;
      w = h * ratio;
    }
    return { x: Math.round((nw - w) / 2), y: Math.round((nh - h) / 2), w: Math.round(w), h: Math.round(h) };
  };

  const applyAspect = (value: number | null) => {
    setAspect(value);
    setCrop(centeredCrop(value));
  };

  const startDrag = (event: React.PointerEvent, mode: "move" | "nw" | "ne" | "sw" | "se") => {
    if (!source.image || !wrapperRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    const rect = wrapperRef.current.getBoundingClientRect();
    const nw = source.image.naturalWidth;
    const nh = source.image.naturalHeight;
    const base = { ...crop };
    const startX = event.clientX;
    const startY = event.clientY;
    const move = (moveEvent: PointerEvent) => {
      const dx = ((moveEvent.clientX - startX) / rect.width) * nw;
      const dy = ((moveEvent.clientY - startY) / rect.height) * nh;
      let next: Crop;
      if (mode === "move") {
        next = {
          ...base,
          x: clamp(base.x + dx, 0, nw - base.w),
          y: clamp(base.y + dy, 0, nh - base.h),
        };
      } else {
        let x = base.x;
        let y = base.y;
        let w = base.w;
        let h = base.h;
        if (mode.includes("e")) w = clamp(base.w + dx, 16, nw - base.x);
        if (mode.includes("s")) h = clamp(base.h + dy, 16, nh - base.y);
        if (mode.includes("w")) {
          x = clamp(base.x + dx, 0, base.x + base.w - 16);
          w = base.x + base.w - x;
        }
        if (mode.includes("n")) {
          y = clamp(base.y + dy, 0, base.y + base.h - 16);
          h = base.y + base.h - y;
        }
        if (aspect) {
          h = w / aspect;
          if (h > nh) {
            h = nh;
            w = h * aspect;
          }
          if (mode.includes("n") || mode.includes("w")) y = base.y + base.h - h;
          if (mode.includes("w")) x = base.x + base.w - w;
          if (x < 0) {
            x = 0;
            w = Math.min(nw, h * aspect);
            h = w / aspect;
          }
          if (y < 0) {
            y = 0;
            h = Math.min(nh, w / aspect);
            w = h * aspect;
          }
          w = Math.min(w, nw - x);
          h = Math.min(h, nh - y);
        }
        next = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) };
      }
      setCrop(next);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const updateField = (field: keyof Crop, value: number) => {
    if (!source.image) return;
    const nw = source.image.naturalWidth;
    const nh = source.image.naturalHeight;
    let next = { ...crop, [field]: Math.round(value) };
    if (field === "w") {
      next.w = clamp(next.w, 16, nw - next.x);
      if (aspect) next.h = clamp(Math.round(next.w / aspect), 16, nh - next.y);
    }
    if (field === "h") {
      next.h = clamp(next.h, 16, nh - next.y);
      if (aspect) next.w = clamp(Math.round(next.h * aspect), 16, nw - next.x);
    }
    if (field === "x") next.x = clamp(next.x, 0, nw - next.w);
    if (field === "y") next.y = clamp(next.y, 0, nh - next.h);
    next = {
      x: Math.round(next.x),
      y: Math.round(next.y),
      w: Math.round(next.w),
      h: Math.round(next.h),
    };
    setCrop(next);
  };

  const download = async () => {
    if (!source.image || busy) return;
    setBusy(true);
    try {
      const w = Math.max(1, Math.round(crop.w));
      const h = Math.max(1, Math.round(crop.h));
      const canvas = createCanvas(w, h);
      const context = canvas.getContext("2d");
      if (!context) return;
      if (format === "jpg") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, w, h);
      }
      context.drawImage(source.image, crop.x, crop.y, crop.w, crop.h, 0, 0, w, h);
      const blob = await canvasToBlob(canvas, mimeFor(format), quality / 100);
      await downloadBlob(blob, `cropped-${w}x${h}.${extFor(format)}`);
      toast("Cropped image downloaded");
    } finally {
      setBusy(false);
    }
  };

  const nw = source.image?.naturalWidth ?? 1;
  const nh = source.image?.naturalHeight ?? 1;
  const left = (crop.x / nw) * 100;
  const top = (crop.y / nh) * 100;
  const width = (crop.w / nw) * 100;
  const height = (crop.h / nh) * 100;

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Crop canvas"
          meta={source.image ? `${crop.w} × ${crop.h}px selected` : "Upload an image"}
          actions={
            source.image ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => void download()} disabled={busy}>
                <Download className="h-3.5 w-3.5" /> {busy ? "Rendering…" : "Download crop"}
              </button>
            ) : null
          }
          footer={<PreviewFooter>Drag the crop area or a corner handle. Exact fields are on the right.</PreviewFooter>}
        >
          {source.image ? (
            <>
              <div className="flex min-h-[340px] items-center justify-center overflow-hidden rounded-xl border border-line bg-panel-2 p-4">
                <div ref={wrapperRef} className="relative inline-block max-w-full select-none">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={source.url}
                    alt="Crop source"
                    className="block h-auto max-h-[500px] w-auto max-w-full"
                    draggable={false}
                  />
                  <div
                    className="absolute cursor-move border-2 border-white shadow-[0_0_0_9999px_rgba(10,10,12,.58)]"
                    style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }}
                    onPointerDown={(event) => startDrag(event, "move")}
                  >
                    <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                      {Array.from({ length: 9 }).map((_, index) => (
                        <span key={index} className="border border-white/20" />
                      ))}
                    </div>
                    {(["nw", "ne", "sw", "se"] as const).map((corner) => (
                      <button
                        key={corner}
                        type="button"
                        aria-label={`Resize ${corner}`}
                        onPointerDown={(event) => startDrag(event, corner)}
                        className={`absolute h-3.5 w-3.5 rounded-sm border-2 border-white bg-accent shadow ${
                          corner === "nw"
                            ? "-left-2 -top-2 cursor-nwse-resize"
                            : corner === "ne"
                              ? "-right-2 -top-2 cursor-nesw-resize"
                              : corner === "sw"
                                ? "-bottom-2 -left-2 cursor-nesw-resize"
                                : "-bottom-2 -right-2 cursor-nwse-resize"
                        }`}
                      />
                    ))}
                    <span className="absolute left-2 top-2 rounded bg-black/65 px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-white">
                      {crop.w} × {crop.h}
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_180px]">
                <div className="flex flex-wrap gap-1.5">
                  {aspects.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      className={`chip ${aspect === item.value ? "chip-accent" : "hover:border-line-strong hover:text-ink"}`}
                      onClick={() => applyAspect(item.value)}
                    >
                      {item.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="chip hover:border-line-strong hover:text-ink"
                    onClick={() => {
                      setAspect(null);
                      setCrop(centeredCrop(null));
                    }}
                  >
                    Full image
                  </button>
                </div>
                <div className="checker flex h-[118px] items-center justify-center overflow-hidden rounded-lg border border-line p-1.5">
                  {previewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={previewUrl} alt="Crop result" className="max-h-full max-w-full object-contain" />
                  ) : null}
                </div>
              </div>
            </>
          ) : (
            <EmptyCanvas title="Drop an image to crop" hint="Use preset aspect ratios or drag exact corners. Nothing is uploaded." />
          )}
        </PreviewCard>
      }
      controls={
        <ControlCard subtitle="Pixel-perfect crops, without the guesswork.">
          <ControlSection title="Image">
            {source.file && source.image ? (
              <SelectedFile file={source.file} image={source.image} onReplace={source.load} onRemove={source.reset} />
            ) : (
              <ImageUploader onFiles={source.load} maxSizeMB={15} />
            )}
            {source.error ? <p className="text-[10.5px] text-red-500">{source.error}</p> : null}
          </ControlSection>

          <ControlSection title="Aspect ratio">
            <div className="grid grid-cols-4 gap-1.5">
              {aspects.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  className={`rounded-lg border px-1 py-1.5 text-[10px] font-bold ${
                    aspect === item.value ? "border-accent bg-accent-soft" : "border-line bg-panel-2 text-muted hover:text-ink"
                  }`}
                  onClick={() => applyAspect(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-muted">{aspect ? "Corner handles keep the selected ratio." : "Free crop — drag any edge."}</p>
          </ControlSection>

          <ControlSection title="Crop rectangle">
            <div className="grid grid-cols-2 gap-2">
              <NumberField label="X" value={crop.x} min={0} max={Math.max(0, nw - crop.w)} unit="px" onChange={(value) => updateField("x", value)} />
              <NumberField label="Y" value={crop.y} min={0} max={Math.max(0, nh - crop.h)} unit="px" onChange={(value) => updateField("y", value)} />
              <NumberField label="Width" value={crop.w} min={16} max={nw} unit="px" onChange={(value) => updateField("w", value)} />
              <NumberField label="Height" value={crop.h} min={16} max={nh} unit="px" onChange={(value) => updateField("h", value)} />
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                ["Selected", `${crop.w} × ${crop.h}`],
                ["Ratio", `${(crop.w / crop.h).toFixed(2)}`],
                ["Image", `${nw} × ${nh}`],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg border border-line bg-panel-2 px-1.5 py-1.5">
                  <p className="text-[8px] font-bold uppercase tracking-wider text-muted">{label}</p>
                  <p className="mt-0.5 font-mono text-[9.5px] font-bold">{value}</p>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="btn btn-sm w-full"
              onClick={() => {
                setAspect(null);
                setCrop(centeredCrop(null));
              }}
            >
              <CropIcon className="h-3.5 w-3.5" /> Select whole image
            </button>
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
              <Download className="h-4 w-4" /> Download crop
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm w-full"
              onClick={() => {
                setAspect(null);
                setCrop(centeredCrop(null));
                setFormat("png");
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset crop
            </button>
          </ControlSection>

          <ControlSection title="Selection">
            <p className="flex items-center gap-2 text-[10.5px] leading-relaxed text-muted">
              <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
              {Math.round((crop.w * crop.h) / (nw * nh) * 100)}% of the image is selected. The export is rendered at the crop's native resolution.
            </p>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
