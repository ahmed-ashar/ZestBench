"use client";

import { Copy, Download, Palette, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CopyButton, Slider, useToast } from "@/components/ui";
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
import { copyText, hexToRgb, readableText, rgbToHex } from "@/lib/utils";

type Swatch = { hex: string; count: number; percent: number };

function extractPalette(image: HTMLImageElement, count: number): Swatch[] {
  const max = 520;
  const scale = Math.min(1, max / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = createCanvas(Math.max(1, image.naturalWidth * scale), Math.max(1, image.naturalHeight * scale));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return [];
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  const buckets = new Map<number, { r: number; g: number; b: number; count: number }>();
  let total = 0;
  for (let index = 0; index < data.length; index += 4) {
    if (data[index + 3] < 40) continue;
    const r = data[index];
    const g = data[index + 1];
    const b = data[index + 2];
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const bucket = buckets.get(key) ?? { r: 0, g: 0, b: 0, count: 0 };
    bucket.r += r;
    bucket.g += g;
    bucket.b += b;
    bucket.count += 1;
    buckets.set(key, bucket);
    total += 1;
  }
  const sorted = [...buckets.values()]
    .map((bucket) => ({
      hex: rgbToHex(bucket.r / bucket.count, bucket.g / bucket.count, bucket.b / bucket.count),
      count: bucket.count,
    }))
    .sort((a, b) => b.count - a.count);

  const chosen: Swatch[] = [];
  for (const candidate of sorted) {
    const rgb = hexToRgb(candidate.hex);
    const distinct = chosen.every((item) => {
      const existing = hexToRgb(item.hex);
      return Math.hypot(existing.r - rgb.r, existing.g - rgb.g, existing.b - rgb.b) > 34;
    });
    if (distinct || chosen.length < 2) {
      chosen.push({
        hex: candidate.hex,
        count: candidate.count,
        percent: total > 0 ? (candidate.count / total) * 100 : 0,
      });
    }
    if (chosen.length >= count) break;
  }
  for (const candidate of sorted) {
    if (chosen.length >= count) break;
    if (!chosen.some((item) => item.hex === candidate.hex)) {
      chosen.push({
        hex: candidate.hex,
        count: candidate.count,
        percent: total > 0 ? (candidate.count / total) * 100 : 0,
      });
    }
  }
  return chosen;
}

export function ImageColorExtractorTool() {
  const toast = useToast();
  const source = useImageFile();
  const [count, setCount] = useState(6);
  const [palette, setPalette] = useState<Swatch[]>([]);
  const [working, setWorking] = useState(false);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    if (!source.image) {
      setPalette([]);
      return;
    }
    setWorking(true);
    const timer = setTimeout(() => {
      setPalette(extractPalette(source.image as HTMLImageElement, count));
      setWorking(false);
    }, 80);
    return () => clearTimeout(timer);
  }, [source.image, count]);

  const css = useMemo(
    () =>
      `:root {\n${palette.map((swatch, index) => `  --palette-${index + 1}: ${swatch.hex};`).join("\n")}\n}`,
    [palette],
  );
  const json = useMemo(() => JSON.stringify(palette.map((swatch) => swatch.hex), null, 2), [palette]);

  const copyOne = async (hex: string) => {
    const ok = await copyText(hex);
    if (ok) {
      setCopied(hex);
      setTimeout(() => setCopied(""), 1300);
    }
  };

  const downloadPalette = async () => {
    if (palette.length === 0) return;
    const width = 1400;
    const height = 520;
    const canvas = createCanvas(width, height);
    const context = canvas.getContext("2d");
    if (!context) return;
    context.fillStyle = "#fff8f1";
    context.fillRect(0, 0, width, height);
    const gap = 18;
    const margin = 36;
    const cell = (width - margin * 2 - gap * (palette.length - 1)) / palette.length;
    palette.forEach((swatch, index) => {
      const x = margin + index * (cell + gap);
      context.fillStyle = swatch.hex;
      context.beginPath();
      context.roundRect(x, 76, cell, 300, 22);
      context.fill();
      context.fillStyle = readableText(swatch.hex);
      context.font = "700 22px Manrope, sans-serif";
      context.textAlign = "center";
      context.fillText(swatch.hex.toUpperCase(), x + cell / 2, 232);
      context.font = "500 12px Manrope, sans-serif";
      context.fillText(`${swatch.percent.toFixed(1)}%`, x + cell / 2, 258);
      context.fillStyle = "#261b20";
      context.font = "700 12px Manrope, sans-serif";
      context.textAlign = "left";
      context.fillText(`Color ${index + 1}`, x, 430);
      context.fillStyle = "#766b6d";
      context.font = "500 11px Manrope, sans-serif";
      context.fillText(`${swatch.percent.toFixed(1)}% of pixels`, x, 450);
    });
    context.fillStyle = "#261b20";
    context.font = "700 17px Manrope, sans-serif";
    context.fillText("Extracted palette", margin, 42);
    context.fillStyle = "#766b6d";
    context.font = "500 11px Manrope, sans-serif";
    context.textAlign = "right";
    context.fillText("zestbench.vercel.app · image color extractor", width - margin, 42);
    const blob = await canvasToBlob(canvas, "image/png");
    await downloadBlob(blob, "color-palette.png");
    toast("Palette image downloaded");
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Extracted palette"
          meta={palette.length ? `${palette.length} dominant colors${working ? " · analyzing…" : ""}` : "Upload an image"}
          actions={
            palette.length ? (
              <>
                <CopyButton text={json} label="Copy JSON" />
                <button type="button" className="btn btn-primary btn-sm" onClick={() => void downloadPalette()}>
                  <Download className="h-3.5 w-3.5" /> Palette PNG
                </button>
              </>
            ) : null
          }
          footer={<PreviewFooter>Colors are sampled and clustered locally — no upload.</PreviewFooter>}
        >
          {source.image ? (
            <>
              <div className="grid gap-4 lg:grid-cols-[1fr_1.15fr]">
                <div className="checker flex min-h-[260px] items-center justify-center overflow-hidden rounded-xl border border-line p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={source.url} alt="Color source" className="h-auto max-h-[330px] w-auto max-w-full rounded-md" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {palette.map((swatch, index) => (
                    <button
                      key={`${swatch.hex}-${index}`}
                      type="button"
                      onClick={() => void copyOne(swatch.hex)}
                      className="group relative flex min-h-[92px] flex-col justify-between overflow-hidden rounded-xl border border-line p-3 text-left transition-transform hover:-translate-y-0.5"
                      style={{ background: swatch.hex, color: readableText(swatch.hex) }}
                    >
                      <span className="font-mono text-[12px] font-bold uppercase tracking-wide">{swatch.hex}</span>
                      <span className="flex w-full items-end justify-between">
                        <span className="font-mono text-[9px] opacity-70">{swatch.percent.toFixed(1)}%</span>
                        <span className="rounded bg-black/15 px-1.5 py-0.5 text-[8px] font-bold opacity-0 transition-opacity group-hover:opacity-100">
                          {copied === swatch.hex ? "Copied" : "Copy"}
                        </span>
                      </span>
                    </button>
                  ))}
                  {working && palette.length === 0 ? (
                    <div className="col-span-2 flex min-h-[180px] items-center justify-center text-[11px] text-muted">Analyzing pixels…</div>
                  ) : null}
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-line bg-panel-2 p-3">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-muted">CSS variables</p>
                  <pre className="mt-2 overflow-x-auto font-mono text-[10px] leading-5 text-ink">{css}</pre>
                </div>
                <div className="rounded-xl border border-line bg-panel-2 p-3">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-muted">Hex array</p>
                  <pre className="mt-2 overflow-x-auto font-mono text-[10px] leading-5 text-ink">{json}</pre>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <CopyButton text={css} label="Copy CSS variables" className="!text-[11px]" />
                <button type="button" className="btn btn-sm" onClick={() => void copyOne(palette[0]?.hex ?? "")}>
                  <Copy className="h-3.5 w-3.5" /> Copy dominant
                </button>
              </div>
            </>
          ) : (
            <EmptyCanvas title="Drop an image to extract colors" hint="Find the dominant palette for a photo, moodboard, or screenshot." />
          )}
        </PreviewCard>
      }
      controls={
        <ControlCard subtitle="Turn any image into a usable palette.">
          <ControlSection title="Image">
            {source.file && source.image ? (
              <SelectedFile file={source.file} image={source.image} onReplace={source.load} onRemove={source.reset} />
            ) : (
              <ImageUploader onFiles={source.load} maxSizeMB={15} />
            )}
            {source.error ? <p className="text-[10.5px] text-red-500">{source.error}</p> : null}
          </ControlSection>

          <ControlSection title="Palette">
            <Slider label="Number of colors" value={count} min={3} max={12} onChange={setCount} />
            <div className="flex items-center gap-2 rounded-lg border border-line bg-panel-2 p-2.5">
              <Palette className="h-4 w-4 shrink-0 text-muted" />
              <p className="text-[10.5px] leading-relaxed text-muted">
                Buckets with similar RGB values are merged, then near-duplicates are filtered so every swatch feels distinct.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-sm w-full"
              disabled={!source.image || working}
              onClick={() => {
                if (!source.image) return;
                setWorking(true);
                setPalette(extractPalette(source.image, count));
                setWorking(false);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Re-analyze
            </button>
          </ControlSection>

          <ControlSection title="Export">
            <button type="button" className="btn btn-primary w-full" onClick={() => void downloadPalette()} disabled={palette.length === 0}>
              <Download className="h-4 w-4" /> Download palette PNG
            </button>
            <p className="text-[10px] leading-relaxed text-muted">
              The PNG includes hex labels and coverage percentages, ready for client presentations or design handoff.
            </p>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
