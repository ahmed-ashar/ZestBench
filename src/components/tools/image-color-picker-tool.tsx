"use client";

import { Copy, Download, Pipette, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CopyButton, useToast } from "@/components/ui";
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
import { canvasToBlob, createCanvas, downloadBlob } from "@/lib/image";
import { copyText, readableText, rgbToHex, rgbToHsl } from "@/lib/utils";

type Picked = { hex: string; r: number; g: number; b: number; x: number; y: number };

export function ImageColorPickerTool() {
  const toast = useToast();
  const source = useImageFile();
  const [picked, setPicked] = useState<Picked | null>(null);
  const [hover, setHover] = useState<Picked | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loupeRef = useRef<HTMLCanvasElement>(null);
  const hoverRef = useRef<Picked | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !source.image) return;
    canvas.width = source.image.naturalWidth;
    canvas.height = source.image.naturalHeight;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return;
    context.drawImage(source.image, 0, 0);
    const center = context.getImageData(Math.floor(canvas.width / 2), Math.floor(canvas.height / 2), 1, 1).data;
    const hex = rgbToHex(center[0], center[1], center[2]);
    setPicked({ hex, r: center[0], g: center[1], b: center[2], x: Math.floor(canvas.width / 2), y: Math.floor(canvas.height / 2) });
    setRecent([]);
  }, [source.image]);

  useEffect(() => {
    if (!hover || !source.image || !loupeRef.current) return;
    const loupe = loupeRef.current;
    const context = loupe.getContext("2d");
    const sourceCanvas = canvasRef.current;
    if (!context || !sourceCanvas) return;
    const size = 11;
    const left = Math.max(0, Math.min(sourceCanvas.width - size, hover.x - Math.floor(size / 2)));
    const top = Math.max(0, Math.min(sourceCanvas.height - size, hover.y - Math.floor(size / 2)));
    context.imageSmoothingEnabled = false;
    context.clearRect(0, 0, loupe.width, loupe.height);
    context.drawImage(sourceCanvas, left, top, size, size, 0, 0, loupe.width, loupe.height);
    context.strokeStyle = "rgba(255,255,255,.9)";
    context.lineWidth = 2;
    context.strokeRect(loupe.width / 2 - loupe.width / (size * 2), loupe.height / 2 - loupe.height / (size * 2), loupe.width / size, loupe.height / size);
  }, [hover, source.image]);

  const onMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(canvas.width - 1, Math.floor(((event.clientX - rect.left) / rect.width) * canvas.width)));
    const y = Math.max(0, Math.min(canvas.height - 1, Math.floor(((event.clientY - rect.top) / rect.height) * canvas.height)));
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return;
    const rgba = context.getImageData(x, y, 1, 1).data;
    const next = { hex: rgbToHex(rgba[0], rgba[1], rgba[2]), r: rgba[0], g: rgba[1], b: rgba[2], x, y };
    setHover(next);
    setCursor({ x: (x / canvas.width) * 100, y: (y / canvas.height) * 100 });
  };

  const lockColor = () => {
    if (!hover) return;
    setPicked(hover);
    setRecent((current) => [hover.hex, ...current.filter((hex) => hex !== hover.hex)].slice(0, 10));
  };

  const hsl = picked ? rgbToHsl(picked.r, picked.g, picked.b) : null;
  const rgb = picked ? `rgb(${picked.r}, ${picked.g}, ${picked.b})` : "rgb(0, 0, 0)";
  const hslString = hsl ? `hsl(${Math.round(hsl.h)}, ${Math.round(hsl.s)}%, ${Math.round(hsl.l)}%)` : "hsl(0, 0%, 0%)";
  const cssValue = useMemo(
    () => `--color: ${picked?.hex ?? "#000000"};\ncolor: ${picked?.hex ?? "#000000"};\n/* ${rgb} · ${hslString} */`,
    [hslString, picked?.hex, rgb],
  );

  const downloadSwatch = async () => {
    if (!picked) return;
    const canvas = createCanvas(1000, 1000);
    const context = canvas.getContext("2d");
    if (!context) return;
    context.fillStyle = picked.hex;
    context.fillRect(0, 0, 1000, 1000);
    context.fillStyle = readableText(picked.hex);
    context.textAlign = "center";
    context.font = "800 74px Manrope, sans-serif";
    context.fillText(picked.hex.toUpperCase(), 500, 470);
    context.font = "500 26px Manrope, sans-serif";
    context.globalAlpha = 0.75;
    context.fillText(rgb, 500, 520);
    context.fillText(hslString, 500, 560);
    context.globalAlpha = 1;
    const blob = await canvasToBlob(canvas, "image/png");
    await downloadBlob(blob, `swatch-${picked.hex.slice(1)}.png`);
    toast("Swatch downloaded");
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Pick a color"
          meta={source.image ? "Hover to inspect · click to lock" : "Upload an image"}
          actions={
            picked ? (
              <>
                <button type="button" className="btn btn-sm" onClick={() => void copyText(picked.hex)}>
                  <Copy className="h-3.5 w-3.5" /> Copy hex
                </button>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => void downloadSwatch()}>
                  <Download className="h-3.5 w-3.5" /> Swatch PNG
                </button>
              </>
            ) : null
          }
          footer={<PreviewFooter>Sampled pixel-by-pixel from the original image, in this tab.</PreviewFooter>}
        >
          {source.image ? (
            <>
              <div className="flex min-h-[320px] items-center justify-center overflow-hidden rounded-xl border border-line bg-panel-2 p-3">
                <div className="relative inline-block max-w-full">
                  <canvas
                    ref={canvasRef}
                    onPointerMove={onMove}
                    onPointerDown={onMove}
                    onClick={lockColor}
                    onPointerLeave={() => {
                      setHover(null);
                      setCursor(null);
                    }}
                    className="block h-auto max-h-[480px] w-auto max-w-full cursor-crosshair rounded-md"
                    aria-label="Color picker canvas"
                  />
                  {cursor ? (
                    <>
                      <span className="pointer-events-none absolute top-0 h-full w-px bg-white/70" style={{ left: `${cursor.x}%` }} />
                      <span className="pointer-events-none absolute left-0 h-px w-full bg-white/70" style={{ top: `${cursor.y}%` }} />
                    </>
                  ) : null}
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-[140px_1fr]">
                <div className="checker flex items-center justify-center rounded-xl border border-line p-2">
                  <canvas ref={loupeRef} width={96} height={96} className="h-24 w-24 rounded-md" aria-label="Magnified pixels" />
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-line bg-panel p-3">
                  <span className="h-16 w-16 shrink-0 rounded-xl border border-black/10" style={{ background: picked?.hex }} />
                  <div className="min-w-0">
                    <p className="font-mono text-lg font-bold uppercase">{picked?.hex}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-muted">{rgb}</p>
                    <p className="font-mono text-[10px] text-muted">{hslString}</p>
                    <p className="mt-1 font-mono text-[9px] text-muted">
                      {picked ? `x ${picked.x} · y ${picked.y}` : ""} {hover && hover.hex !== picked?.hex ? `· hover ${hover.hex}` : ""}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-muted">Recent picks</span>
                  <span className="font-mono text-[9px] text-muted">click a pixel to add</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {recent.length === 0 ? <span className="text-[10.5px] text-muted">No recent colors yet.</span> : null}
                  {recent.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      className="flex items-center gap-1.5 rounded-md border border-line bg-panel px-2 py-1 font-mono text-[9px] hover:border-line-strong"
                      onClick={() => void copyText(hex)}
                    >
                      <span className="h-4 w-4 rounded border border-black/10" style={{ background: hex }} />
                      {hex}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-3">
                <CopyButton text={cssValue} label="Copy CSS" className="w-full" />
              </div>
            </>
          ) : (
            <EmptyCanvas title="Drop an image to pick colors" hint="Inspect exact pixels, lock a color, and copy hex, RGB, or HSL values." />
          )}
        </PreviewCard>
      }
      controls={
        <ControlCard subtitle="An eyedropper with a loupe.">
          <ControlSection title="Image">
            {source.file && source.image ? (
              <SelectedFile file={source.file} image={source.image} onReplace={source.load} onRemove={source.reset} />
            ) : (
              <ImageUploader onFiles={source.load} maxSizeMB={15} />
            )}
            {source.error ? <p className="text-[10.5px] text-red-500">{source.error}</p> : null}
          </ControlSection>

          <ControlSection title="Selected color">
            <div className="flex items-center gap-3">
              <span className="h-14 w-14 rounded-xl border border-black/10" style={{ background: picked?.hex ?? "#000" }} />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[12px] font-bold uppercase">{picked?.hex ?? "—"}</span>
                  <button type="button" className="icon-btn h-7 w-7" onClick={() => picked && void copyText(picked.hex)} aria-label="Copy hex">
                    <Copy className="h-3 w-3" />
                  </button>
                </div>
                <p className="truncate font-mono text-[9.5px] text-muted">{rgb}</p>
                <p className="truncate font-mono text-[9.5px] text-muted">{hslString}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <CopyButton text={picked?.hex ?? ""} label="HEX" className="!text-[11px]" />
              <CopyButton text={rgb} label="RGB" className="!text-[11px]" />
              <CopyButton text={hslString} label="HSL" className="!text-[11px]" />
              <CopyButton text={cssValue} label="CSS" className="!text-[11px]" />
            </div>
          </ControlSection>

          <ControlSection title="How to use">
            <ol className="list-decimal space-y-2 pl-4 text-[10.5px] leading-relaxed text-muted">
              <li>Upload a screenshot, photo, or brand sheet.</li>
              <li>Move over the image — the loupe magnifies the exact pixels.</li>
              <li>Click to lock the color and add it to recent picks.</li>
            </ol>
            <p className="rounded-lg border border-line bg-panel-2 p-2.5 text-[10px] leading-relaxed text-muted">
              <Pipette className="mr-1 inline h-3 w-3" /> Browser canvas sampling respects the displayed image, so zoom is not required.
            </p>
          </ControlSection>

          <ControlSection title="Reset">
            <button
              type="button"
              className="btn btn-sm w-full"
              onClick={() => {
                source.reset();
                setPicked(null);
                setHover(null);
                setRecent([]);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Clear image and picks
            </button>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
