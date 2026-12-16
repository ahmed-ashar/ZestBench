"use client";

import { Download, Eye, RotateCcw } from "lucide-react";
import { useState } from "react";
import { CopyButton, SelectField, Slider, useToast } from "@/components/ui";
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
import { cn } from "@/lib/utils";

type FilterState = {
  brightness: number;
  contrast: number;
  saturate: number;
  grayscale: number;
  sepia: number;
  blur: number;
  hue: number;
  invert: number;
};

const defaultFilters: FilterState = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  grayscale: 0,
  sepia: 0,
  blur: 0,
  hue: 0,
  invert: 0,
};

const presets: Array<{ name: string; values: Partial<FilterState> }> = [
  { name: "Original", values: defaultFilters },
  { name: "Warm", values: { brightness: 104, contrast: 104, saturate: 118, sepia: 18, hue: -8 } },
  { name: "Cool", values: { brightness: 101, contrast: 108, saturate: 105, hue: 18 } },
  { name: "Mono", values: { grayscale: 100, contrast: 112 } },
  { name: "Vintage", values: { sepia: 42, contrast: 92, brightness: 106, saturate: 82 } },
  { name: "Punch", values: { contrast: 122, saturate: 142, brightness: 102 } },
  { name: "Faded", values: { contrast: 88, saturate: 72, brightness: 108, sepia: 8 } },
  { name: "Dramatic", values: { contrast: 138, saturate: 90, brightness: 94 } },
];

function cssFromFilters(filters: FilterState): string {
  return `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturate}%) grayscale(${filters.grayscale}%) sepia(${filters.sepia}%) blur(${filters.blur}px) hue-rotate(${filters.hue}deg) invert(${filters.invert}%)`;
}

export function ImageFiltersTool() {
  const toast = useToast();
  const source = useImageFile();
  const [filters, setFilters] = useState<FilterState>(defaultFilters);
  const [compare, setCompare] = useState(false);
  const [format, setFormat] = useState<ImageFormat>("png");
  const [quality, setQuality] = useState(92);
  const [busy, setBusy] = useState(false);

  const filterCss = cssFromFilters(filters);
  const update = (patch: Partial<FilterState>) => setFilters((current) => ({ ...current, ...patch }));
  const activePreset = presets.find((preset) =>
    Object.entries(preset.values).every(([key, value]) => filters[key as keyof FilterState] === value),
  );

  const download = async () => {
    if (!source.image || busy) return;
    setBusy(true);
    try {
      const canvas = createCanvas(source.image.naturalWidth, source.image.naturalHeight);
      const context = canvas.getContext("2d");
      if (!context) return;
      if (format === "jpg") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
      }
      context.filter = filterCss;
      context.drawImage(source.image, 0, 0);
      const blob = await canvasToBlob(canvas, mimeFor(format), quality / 100);
      await downloadBlob(blob, `filtered.${extFor(format)}`);
      toast("Filtered image downloaded");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Filter preview"
          meta={activePreset ? `${activePreset.name} preset` : "Custom filter"}
          actions={
            source.image ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => void download()} disabled={busy}>
                <Download className="h-3.5 w-3.5" /> {busy ? "Rendering…" : "Download"}
              </button>
            ) : null
          }
          footer={<PreviewFooter>Hold the image to compare with the original.</PreviewFooter>}
        >
          {source.image ? (
            <>
              <div
                className="checker relative flex min-h-[320px] cursor-pointer select-none items-center justify-center overflow-hidden rounded-xl border border-line p-4"
                onPointerDown={() => setCompare(true)}
                onPointerUp={() => setCompare(false)}
                onPointerLeave={() => setCompare(false)}
                onTouchStart={() => setCompare(true)}
                onTouchEnd={() => setCompare(false)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={source.url}
                  alt="Filter preview"
                  className="h-auto max-h-[460px] w-auto max-w-full rounded-md shadow-sm transition-[filter] duration-150"
                  style={{ filter: compare ? "none" : filterCss }}
                  draggable={false}
                />
                <span className="absolute left-3 top-3 flex items-center gap-1 rounded bg-black/55 px-2 py-1 text-[9px] font-bold text-white">
                  <Eye className="h-3 w-3" /> {compare ? "Original" : "Filtered"}
                </span>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {presets.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    className={cn("chip hover:border-line-strong hover:text-ink", activePreset?.name === preset.name && "chip-accent")}
                    onClick={() => setFilters({ ...defaultFilters, ...preset.values })}
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
              <div className="mt-4">
                <div className="flex items-center gap-2">
                  <code className="min-w-0 flex-1 overflow-x-auto rounded-lg border border-line bg-code-bg px-3 py-2 font-mono text-[10px] text-code-ink">
                    filter: {filterCss};
                  </code>
                  <CopyButton text={`filter: ${filterCss};`} label="Copy" />
                </div>
              </div>
            </>
          ) : (
            <EmptyCanvas title="Drop an image to filter" hint="Adjust color, contrast, blur, and tone, then hold the preview to compare." />
          )}
        </PreviewCard>
      }
      controls={
        <ControlCard subtitle="Photographic adjustments, no plugins.">
          <ControlSection title="Image">
            {source.file && source.image ? (
              <SelectedFile file={source.file} image={source.image} onReplace={source.load} onRemove={source.reset} />
            ) : (
              <ImageUploader onFiles={source.load} maxSizeMB={15} />
            )}
            {source.error ? <p className="text-[10.5px] text-red-500">{source.error}</p> : null}
          </ControlSection>

          <ControlSection title="Adjust">
            <Slider label="Brightness" value={filters.brightness} min={20} max={200} unit="%" onChange={(brightness) => update({ brightness })} />
            <Slider label="Contrast" value={filters.contrast} min={20} max={200} unit="%" onChange={(contrast) => update({ contrast })} />
            <Slider label="Saturation" value={filters.saturate} min={0} max={250} unit="%" onChange={(saturate) => update({ saturate })} />
            <Slider label="Grayscale" value={filters.grayscale} min={0} max={100} unit="%" onChange={(grayscale) => update({ grayscale })} />
            <Slider label="Sepia" value={filters.sepia} min={0} max={100} unit="%" onChange={(sepia) => update({ sepia })} />
            <Slider label="Blur" value={filters.blur} min={0} max={20} step={0.5} unit="px" onChange={(blur) => update({ blur })} />
            <Slider label="Hue rotate" value={filters.hue} min={-180} max={180} unit="°" onChange={(hue) => update({ hue })} />
            <Slider label="Invert" value={filters.invert} min={0} max={100} unit="%" onChange={(invert) => update({ invert })} />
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
              <Download className="h-4 w-4" /> Download filtered image
            </button>
            <button type="button" className="btn btn-ghost btn-sm w-full" onClick={() => setFilters(defaultFilters)}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset filters
            </button>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
