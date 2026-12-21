"use client";

import { RotateCcw, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import {
  CodeBlock,
  ColorField,
  CopyButton,
  SelectField,
  Slider,
} from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";

interface FilterState {
  blur: number;
  brightness: number;
  contrast: number;
  saturate: number;
  hueRotate: number;
  sepia: number;
  grayscale: number;
  invert: number;
  opacity: number;
  blendMode: string;
  overlayColor: string;
}

const DEFAULT_FILTERS: FilterState = {
  blur: 0,
  brightness: 100,
  contrast: 105,
  saturate: 115,
  hueRotate: 0,
  sepia: 0,
  grayscale: 0,
  invert: 0,
  opacity: 100,
  blendMode: "normal",
  overlayColor: "#ea580c",
};

const PRESETS: Array<{ name: string; state: Partial<FilterState> }> = [
  { name: "Vivid", state: { contrast: 118, saturate: 145, brightness: 104, sepia: 0, grayscale: 0, blur: 0, hueRotate: 0, blendMode: "normal" } },
  { name: "Noir", state: { grayscale: 100, contrast: 135, brightness: 95, saturate: 100, sepia: 0, blur: 0, blendMode: "normal" } },
  { name: "Warm Vintage", state: { sepia: 45, contrast: 108, brightness: 102, saturate: 120, grayscale: 0, hueRotate: -8, blendMode: "normal" } },
  { name: "Cyber Glow", state: { hueRotate: 190, saturate: 170, contrast: 125, brightness: 105, sepia: 0, grayscale: 0, blendMode: "normal" } },
  { name: "Duotone Blend", state: { grayscale: 100, contrast: 120, blendMode: "multiply", overlayColor: "#ea580c", sepia: 0, blur: 0 } },
  { name: "Soft Frost", state: { blur: 4, brightness: 110, contrast: 92, saturate: 110, grayscale: 0, sepia: 0, blendMode: "normal" } },
];

const BLEND_MODES = [
  "normal",
  "multiply",
  "screen",
  "overlay",
  "darken",
  "lighten",
  "color-dodge",
  "soft-light",
  "difference",
  "luminosity",
];

export function CssFilterTool() {
  const [f, setF] = useState<FilterState>(DEFAULT_FILTERS);
  const [customImg, setCustomImg] = useState<string | null>(null);

  const patch = (next: Partial<FilterState>) => setF((prev) => ({ ...prev, ...next }));

  const filterValue = useMemo(() => {
    const parts: string[] = [];
    if (f.blur > 0) parts.push(`blur(${f.blur}px)`);
    if (f.brightness !== 100) parts.push(`brightness(${f.brightness}%)`);
    if (f.contrast !== 100) parts.push(`contrast(${f.contrast}%)`);
    if (f.saturate !== 100) parts.push(`saturate(${f.saturate}%)`);
    if (f.hueRotate !== 0) parts.push(`hue-rotate(${f.hueRotate}deg)`);
    if (f.sepia > 0) parts.push(`sepia(${f.sepia}%)`);
    if (f.grayscale > 0) parts.push(`grayscale(${f.grayscale}%)`);
    if (f.invert > 0) parts.push(`invert(${f.invert}%)`);
    if (f.opacity !== 100) parts.push(`opacity(${f.opacity}%)`);
    return parts.length > 0 ? parts.join(" ") : "none";
  }, [f]);

  const cssCode = useMemo(() => {
    const lines = [
      ".filtered-media {",
      `  filter: ${filterValue};`,
    ];
    if (f.blendMode !== "normal") {
      lines.push(`  mix-blend-mode: ${f.blendMode};`);
    }
    lines.push("}");
    return lines.join("\n");
  }, [f.blendMode, filterValue]);

  const handleImage = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setCustomImg(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="Live CSS filter & blend stage"
            meta="Adjust filters and mix-blend-mode with instant GPU-accelerated CSS output"
            actions={
              <div className="flex items-center gap-1.5">
                <label className="btn btn-sm cursor-pointer">
                  <Upload className="h-3.5 w-3.5" /> Test photo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      handleImage(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>
                <CopyButton text={cssCode} label="Copy CSS" variant="primary" />
              </div>
            }
            footer={
              <PreviewFooter>
                filter: {filterValue}
              </PreviewFooter>
            }
          >
            <div
              className="relative flex min-h-[300px] items-center justify-center overflow-hidden rounded-xl border border-line p-4"
              style={{ backgroundColor: f.blendMode !== "normal" ? f.overlayColor : "var(--bg)" }}
            >
              {customImg ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={customImg}
                  alt="Filtered preview"
                  style={{
                    filter: filterValue,
                    mixBlendMode: f.blendMode as React.CSSProperties["mixBlendMode"],
                  }}
                  className="max-h-[340px] w-auto rounded-xl object-contain shadow-lift"
                />
              ) : (
                <div
                  style={{
                    filter: filterValue,
                    mixBlendMode: f.blendMode as React.CSSProperties["mixBlendMode"],
                  }}
                  className="relative flex h-[260px] w-full max-w-[520px] flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#1d4ed8] via-[#ea580c] to-[#facc15] p-6 text-white shadow-lift"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-white/20 px-3 py-1 font-mono text-[11px] font-bold backdrop-blur-sm">
                      CSS FILTER STUDIO
                    </span>
                    <span className="h-8 w-8 rounded-full bg-white/30" />
                  </div>
                  <div>
                    <p className="font-heading text-3xl font-extrabold tracking-tight">
                      Signal Color Lab
                    </p>
                    <p className="mt-1 text-xs text-white/90">
                      Upload any photo above or tune live CSS filter & mix-blend-mode sliders.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </PreviewCard>

          <PreviewCard title="Generated CSS" meta="Ready to paste into stylesheets">
            <CodeBlock code={cssCode} label="CSS FILTER" language="css" />
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="Filter & blend controls"
          subtitle="Presets & real-time sliders"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setF(DEFAULT_FILTERS)}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Curated presets">
            <div className="grid grid-cols-2 gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => setF({ ...DEFAULT_FILTERS, ...p.state })}
                  className="rounded-xl border border-line bg-panel px-3 py-2 text-left text-xs font-bold text-ink transition hover:border-accent hover:text-accent"
                >
                  {p.name}
                </button>
              ))}
            </div>
          </ControlSection>

          <ControlSection title="Filter sliders">
            <Slider label="Blur" value={f.blur} min={0} max={24} step={0.5} unit="px" compact onChange={(blur) => patch({ blur })} />
            <Slider label="Brightness" value={f.brightness} min={20} max={200} unit="%" compact onChange={(brightness) => patch({ brightness })} />
            <Slider label="Contrast" value={f.contrast} min={20} max={220} unit="%" compact onChange={(contrast) => patch({ contrast })} />
            <Slider label="Saturate" value={f.saturate} min={0} max={250} unit="%" compact onChange={(saturate) => patch({ saturate })} />
            <Slider label="Hue Rotate" value={f.hueRotate} min={-180} max={180} unit="°" compact onChange={(hueRotate) => patch({ hueRotate })} />
            <Slider label="Sepia" value={f.sepia} min={0} max={100} unit="%" compact onChange={(sepia) => patch({ sepia })} />
            <Slider label="Grayscale" value={f.grayscale} min={0} max={100} unit="%" compact onChange={(grayscale) => patch({ grayscale })} />
            <Slider label="Invert" value={f.invert} min={0} max={100} unit="%" compact onChange={(invert) => patch({ invert })} />
            <Slider label="Opacity" value={f.opacity} min={10} max={100} unit="%" compact onChange={(opacity) => patch({ opacity })} />
          </ControlSection>

          <ControlSection title="Blend mode">
            <SelectField
              label="mix-blend-mode"
              value={f.blendMode}
              onChange={(blendMode) => patch({ blendMode })}
              options={BLEND_MODES.map((m) => ({ value: m, label: m }))}
            />
            {f.blendMode !== "normal" ? (
              <ColorField label="Stage backdrop" value={f.overlayColor} onChange={(overlayColor) => patch({ overlayColor })} />
            ) : null}
          </ControlSection>

          <ControlSection title="Active">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Blend" value={f.blendMode} />
              <MiniStat label="Blur" value={`${f.blur}px`} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
