"use client";

import { Download, Eraser, RotateCcw, Undo2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Segmented, SelectField, Slider, useToast } from "@/components/ui";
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

type CensorEffect = "blur" | "pixelate" | "black" | "white";
type Region = { id: string; x: number; y: number; w: number; h: number };
type Draft = { x0: number; y0: number; x1: number; y1: number };

export function ImageCensorTool() {
  const toast = useToast();
  const source = useImageFile();
  const [effect, setEffect] = useState<CensorEffect>("blur");
  const [intensity, setIntensity] = useState(18);
  const [regions, setRegions] = useState<Region[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [format, setFormat] = useState<ImageFormat>("png");
  const [quality, setQuality] = useState(92);
  const [busy, setBusy] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{ x0: number; y0: number } | null>(null);

  const render = useCallback(
    (context: CanvasRenderingContext2D, width: number, height: number) => {
      if (!source.image) return;
      context.clearRect(0, 0, width, height);
      context.drawImage(source.image, 0, 0, width, height);
      const strength = intensity * (width / 1000);
      for (const region of regions) {
        const x = region.x * width;
        const y = region.y * height;
        const w = region.w * width;
        const h = region.h * height;
        if (w < 1 || h < 1) continue;
        context.save();
        context.beginPath();
        context.rect(x, y, w, h);
        context.clip();
        if (effect === "black") {
          context.fillStyle = "#000000";
          context.fillRect(x, y, w, h);
        } else if (effect === "white") {
          context.fillStyle = "#ffffff";
          context.fillRect(x, y, w, h);
        } else if (effect === "blur") {
          context.filter = `blur(${Math.max(2, strength)}px)`;
          context.drawImage(source.image, 0, 0, width, height);
          context.filter = "none";
        } else {
          const block = Math.max(3, strength / 2);
          const smallW = Math.max(1, Math.round(w / block));
          const smallH = Math.max(1, Math.round(h / block));
          const small = createCanvas(smallW, smallH);
          const smallContext = small.getContext("2d");
          if (smallContext) {
            smallContext.drawImage(
              source.image,
              (x / width) * source.image.naturalWidth,
              (y / height) * source.image.naturalHeight,
              (w / width) * source.image.naturalWidth,
              (h / height) * source.image.naturalHeight,
              0,
              0,
              smallW,
              smallH,
            );
            context.imageSmoothingEnabled = false;
            context.drawImage(small, x, y, w, h);
            context.imageSmoothingEnabled = true;
          }
        }
        context.restore();
      }
    },
    [effect, intensity, regions, source.image],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !source.image) return;
    const max = 1600;
    const scale = Math.min(1, max / Math.max(source.image.naturalWidth, source.image.naturalHeight));
    canvas.width = Math.max(1, Math.round(source.image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(source.image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (context) render(context, canvas.width, canvas.height);
  }, [render, source.image]);

  const point = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: clamp((event.clientX - rect.left) / rect.width, 0, 1),
      y: clamp((event.clientY - rect.top) / rect.height, 0, 1),
    };
  };

  const start = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!source.image) return;
    const p = point(event);
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { x0: p.x, y0: p.y };
    setDraft({ x0: p.x, y0: p.y, x1: p.x, y1: p.y });
  };

  const move = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current) return;
    const p = point(event);
    setDraft({ x0: dragRef.current.x0, y0: dragRef.current.y0, x1: p.x, y1: p.y });
  };

  const finish = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    const drag = dragRef.current;
    if (!drag) return;
    const p = point(event);
    const x = Math.min(drag.x0, p.x);
    const y = Math.min(drag.y0, p.y);
    const w = Math.abs(p.x - drag.x0);
    const h = Math.abs(p.y - drag.y0);
    if (w > 0.015 && h > 0.015) {
      setRegions((current) => [
        ...current,
        { id: Math.random().toString(36).slice(2, 9), x, y, w, h },
      ]);
    }
    setDraft(null);
    dragRef.current = null;
  };

  const download = async () => {
    if (!source.image || busy) return;
    setBusy(true);
    try {
      const width = source.image.naturalWidth;
      const height = source.image.naturalHeight;
      const canvas = createCanvas(width, height);
      const context = canvas.getContext("2d");
      if (!context) return;
      if (format === "jpg") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, width, height);
      }
      render(context, width, height);
      const blob = await canvasToBlob(canvas, mimeFor(format), quality / 100);
      await downloadBlob(blob, `censored.${extFor(format)}`);
      toast("Censored image downloaded");
    } finally {
      setBusy(false);
    }
  };

  const draftRect = draft
    ? {
        left: `${Math.min(draft.x0, draft.x1) * 100}%`,
        top: `${Math.min(draft.y0, draft.y1) * 100}%`,
        width: `${Math.abs(draft.x1 - draft.x0) * 100}%`,
        height: `${Math.abs(draft.y1 - draft.y0) * 100}%`,
      }
    : null;

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Censor preview"
          meta={source.image ? `${regions.length} region${regions.length === 1 ? "" : "s"} · ${effect}` : "Upload an image"}
          actions={
            source.image ? (
              <>
                <button type="button" className="btn btn-sm" onClick={() => setRegions((current) => current.slice(0, -1))} disabled={regions.length === 0}>
                  <Undo2 className="h-3.5 w-3.5" /> Undo
                </button>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => void download()} disabled={busy}>
                  <Download className="h-3.5 w-3.5" /> {busy ? "Rendering…" : "Download"}
                </button>
              </>
            ) : null
          }
          footer={<PreviewFooter>Draw as many boxes as you need. Export applies them at full resolution.</PreviewFooter>}
        >
          {source.image ? (
            <>
              <div className="flex min-h-[320px] items-center justify-center overflow-hidden rounded-xl border border-line bg-panel-2 p-3">
                <div className="relative inline-block max-w-full">
                  <canvas
                    ref={canvasRef}
                    onPointerDown={start}
                    onPointerMove={move}
                    onPointerUp={finish}
                    onPointerCancel={finish}
                    className="block h-auto max-h-[500px] w-auto max-w-full touch-none cursor-crosshair rounded-md"
                    aria-label="Censor editor"
                  />
                  {draftRect ? (
                    <span className="pointer-events-none absolute border-2 border-accent bg-accent/15" style={draftRect} />
                  ) : null}
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {[
                  ["Regions", String(regions.length)],
                  ["Effect", effect],
                  ["Strength", effect === "blur" || effect === "pixelate" ? `${intensity}` : "solid"],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg border border-line bg-panel px-2.5 py-2">
                    <p className="text-[8.5px] font-bold uppercase tracking-wider text-muted">{label}</p>
                    <p className="mt-0.5 font-mono text-[11px] font-bold capitalize">{value}</p>
                  </div>
                ))}
              </div>
              {regions.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {regions.map((region, index) => (
                    <span key={region.id} className="chip gap-1.5">
                      Box {index + 1}
                      <button type="button" className="text-muted hover:text-red-500" onClick={() => setRegions((current) => current.filter((item) => item.id !== region.id))} aria-label={`Remove box ${index + 1}`}>
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </span>
                  ))}
                </div>
              ) : null}
            </>
          ) : (
            <EmptyCanvas title="Drop an image to censor" hint="Drag over faces, names, license plates, or anything private. Use blur, pixelate, or a solid block." />
          )}
        </PreviewCard>
      }
      controls={
        <ControlCard subtitle="Redact with a drag.">
          <ControlSection title="Image">
            {source.file && source.image ? (
              <SelectedFile
                file={source.file}
                image={source.image}
                onReplace={(files) => {
                  source.load(files);
                  setRegions([]);
                }}
                onRemove={() => {
                  source.reset();
                  setRegions([]);
                }}
              />
            ) : (
              <ImageUploader onFiles={(files) => { source.load(files); setRegions([]); }} maxSizeMB={15} />
            )}
            {source.error ? <p className="text-[10.5px] text-red-500">{source.error}</p> : null}
          </ControlSection>

          <ControlSection title="Effect">
            <Segmented
              value={effect}
              onChange={setEffect}
              options={[
                { value: "blur", label: "Blur" },
                { value: "pixelate", label: "Pixel" },
                { value: "black", label: "Black" },
                { value: "white", label: "White" },
              ]}
              ariaLabel="Censor effect"
            />
            {effect === "blur" || effect === "pixelate" ? (
              <Slider
                label={effect === "blur" ? "Blur strength" : "Pixel size"}
                value={intensity}
                min={4}
                max={64}
                unit=""
                onChange={setIntensity}
              />
            ) : null}
            <p className="text-[10.5px] leading-relaxed text-muted">
              Draw a rectangle directly on the preview. Every box uses the current effect, so you can switch effects after drawing.
            </p>
          </ControlSection>

          <ControlSection title="Regions" action={<span className="font-mono text-[10px] text-muted">{regions.length}</span>}>
            {regions.length === 0 ? (
              <p className="rounded-lg border border-line bg-panel-2 p-2.5 text-[10.5px] text-muted">No regions yet. Drag on the image to add the first box.</p>
            ) : (
              <div className="space-y-1.5">
                {regions.map((region, index) => (
                  <div key={region.id} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-panel-2 px-2.5 py-1.5">
                    <span className="text-[10.5px] font-semibold">Box {index + 1}</span>
                    <span className="font-mono text-[8.5px] text-muted">
                      {Math.round(region.w * 100)} × {Math.round(region.h * 100)}%
                    </span>
                    <button type="button" className="icon-btn h-6 w-6 hover:!border-red-400 hover:!text-red-500" onClick={() => setRegions((current) => current.filter((item) => item.id !== region.id))} aria-label="Remove region">
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn btn-sm" onClick={() => setRegions((current) => current.slice(0, -1))} disabled={regions.length === 0}>
                <Undo2 className="h-3.5 w-3.5" /> Undo
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setRegions([])} disabled={regions.length === 0}>
                <Eraser className="h-3.5 w-3.5" /> Clear all
              </button>
            </div>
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
              <Download className="h-4 w-4" /> Download censored image
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm w-full"
              onClick={() => {
                setRegions([]);
                setEffect("blur");
                setIntensity(18);
                setFormat("png");
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset edits
            </button>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
