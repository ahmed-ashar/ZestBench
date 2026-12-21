"use client";

import { Download, RotateCcw, Upload } from "lucide-react";
import { useState } from "react";
import { Segmented, useToast } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
  useImageFile,
} from "@/components/tools/shared";
import { canvasToBlob, downloadBlob } from "@/lib/image";
import { cn } from "@/lib/utils";

type VisionId = "normal" | "protanopia" | "deuteranopia" | "tritanopia" | "achromatopsia";
type LayoutView = "grid" | "single";

const VISION_MODES: Record<
  VisionId,
  { name: string; tag: string; note: string; matrix: number[] }
> = {
  normal: {
    name: "Normal Vision",
    tag: "Reference",
    note: "Full trichromatic color perception.",
    matrix: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0],
  },
  protanopia: {
    name: "Protanopia",
    tag: "Red-Blind",
    note: "Reduced sensitivity to red wavelengths (~1% of males).",
    matrix: [0.567, 0.433, 0, 0, 0, 0.558, 0.442, 0, 0, 0, 0, 0.242, 0.758, 0, 0, 0, 0, 0, 1, 0],
  },
  deuteranopia: {
    name: "Deuteranopia",
    tag: "Green-Blind",
    note: "Most common red-green color deficiency (~1–5% of males).",
    matrix: [0.625, 0.375, 0, 0, 0, 0.7, 0.3, 0, 0, 0, 0, 0.3, 0.7, 0, 0, 0, 0, 0, 1, 0],
  },
  tritanopia: {
    name: "Tritanopia",
    tag: "Blue-Blind",
    note: "Rare deficiency distinguishing blue from green and yellow from violet.",
    matrix: [0.95, 0.05, 0, 0, 0, 0, 0.433, 0.567, 0, 0, 0, 0.475, 0.525, 0, 0, 0, 0, 0, 1, 0],
  },
  achromatopsia: {
    name: "Achromatopsia",
    tag: "Monochrome",
    note: "Total color blindness — tests pure luminance contrast.",
    matrix: [0.299, 0.587, 0.114, 0, 0, 0.299, 0.587, 0.114, 0, 0, 0.299, 0.587, 0.114, 0, 0, 0, 0, 0, 1, 0],
  },
};

const DEMO_UI_SVG = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480">
    <rect width="800" height="480" fill="#f8fafc"/>
    <rect x="32" y="32" width="736" height="64" rx="14" fill="#111215"/>
    <circle cx="72" cy="64" r="14" fill="#ea580c"/>
    <text x="100" y="71" fill="#ffffff" font-family="sans-serif" font-size="22" font-weight="800">UI Accessibility Test Card</text>
    <rect x="32" y="120" width="230" height="150" rx="16" fill="#dc2626"/>
    <text x="56" y="170" fill="#ffffff" font-family="sans-serif" font-size="20" font-weight="700">Error / Alert</text>
    <text x="56" y="205" fill="#fecaca" font-family="sans-serif" font-size="15">#DC2626 Red</text>
    <rect x="285" y="120" width="230" height="150" rx="16" fill="#16a34a"/>
    <text x="309" y="170" fill="#ffffff" font-family="sans-serif" font-size="20" font-weight="700">Success / Pass</text>
    <text x="309" y="205" fill="#bbf7d0" font-family="sans-serif" font-size="15">#16A34A Green</text>
    <rect x="538" y="120" width="230" height="150" rx="16" fill="#2563eb"/>
    <text x="562" y="170" fill="#ffffff" font-family="sans-serif" font-size="20" font-weight="700">Primary Info</text>
    <text x="562" y="205" fill="#bfdbfe" font-family="sans-serif" font-size="15">#2563EB Blue</text>
    <rect x="32" y="295" width="356" height="150" rx="16" fill="#ea580c"/>
    <text x="56" y="350" fill="#ffffff" font-family="sans-serif" font-size="22" font-weight="800">Signal Orange CTA</text>
    <rect x="412" y="295" width="356" height="150" rx="16" fill="#7c3aed"/>
    <text x="436" y="350" fill="#ffffff" font-family="sans-serif" font-size="22" font-weight="800">Violet Accent</text>
  </svg>`,
)}`;

export function ColorBlindnessTool() {
  const toast = useToast();
  const { file, image, url, load, reset } = useImageFile();
  const [layout, setLayout] = useState<LayoutView>("grid");
  const [activeVision, setActiveVision] = useState<VisionId>("deuteranopia");
  const [exporting, setExporting] = useState(false);

  const previewSrc = url || DEMO_UI_SVG;

  const handleExportSimulated = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const img =
        image ??
        (await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error("Load error"));
          el.src = DEMO_UI_SVG;
        }));
      const w = Math.min(1600, img.naturalWidth || 800);
      const h = Math.min(1200, img.naturalHeight || 480);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0, w, h);

      const m = VISION_MODES[activeVision].matrix;
      const imgData = ctx.getImageData(0, 0, w, h);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i];
        const g = d[i + 1];
        const b = d[i + 2];
        d[i] = Math.min(255, Math.max(0, r * m[0] + g * m[1] + b * m[2]));
        d[i + 1] = Math.min(255, Math.max(0, r * m[5] + g * m[6] + b * m[7]));
        d[i + 2] = Math.min(255, Math.max(0, r * m[10] + g * m[11] + b * m[12]));
      }
      ctx.putImageData(imgData, 0, 0);
      const blob = await canvasToBlob(canvas, "image/png", 0.95);
      await downloadBlob(blob, `zestbench-${activeVision}.png`);
      toast(`Downloaded ${VISION_MODES[activeVision].name} simulation PNG`);
    } catch {
      toast("Failed to export simulated image.");
    } finally {
      setExporting(false);
    }
  };

  const gridModes: VisionId[] = ["protanopia", "deuteranopia", "tritanopia", "achromatopsia"];

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Color blindness accessibility simulator"
          meta="Test UI screenshots, charts, and brand palettes across 4 color-vision deficiencies"
          actions={
            <div className="flex flex-wrap items-center gap-1.5">
              <label className="btn btn-sm cursor-pointer">
                <Upload className="h-3.5 w-3.5" /> {file ? "Replace image" : "Upload UI / photo"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) load(Array.from(e.target.files));
                    e.target.value = "";
                  }}
                />
              </label>
              <button
                type="button"
                disabled={exporting}
                onClick={handleExportSimulated}
                className="btn btn-primary btn-sm"
              >
                <Download className="h-3.5 w-3.5" />
                {exporting ? "Rendering…" : `Export ${VISION_MODES[activeVision].name}`}
              </button>
            </div>
          }
          footer={
            <PreviewFooter>
              Accurate SVG feColorMatrix & Canvas pixel simulation · Zero uploads
            </PreviewFooter>
          }
        >
          {/* Hidden SVG color-matrix filter definitions */}
          <svg className="h-0 w-0 absolute" aria-hidden="true">
            <defs>
              {(Object.keys(VISION_MODES) as VisionId[]).map((id) => (
                <filter key={id} id={`zb-cvd-${id}`}>
                  <feColorMatrix type="matrix" values={VISION_MODES[id].matrix.join(" ")} />
                </filter>
              ))}
            </defs>
          </svg>

          {layout === "grid" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {gridModes.map((id) => (
                <div
                  key={id}
                  onClick={() => setActiveVision(id)}
                  className={cn(
                    "cursor-pointer overflow-hidden rounded-xl border bg-panel-2 transition",
                    activeVision === id ? "border-accent ring-1 ring-accent" : "border-line hover:border-line-strong",
                  )}
                >
                  <div className="flex items-center justify-between border-b border-line px-3 py-2">
                    <span className="text-xs font-extrabold text-ink">{VISION_MODES[id].name}</span>
                    <span className="rounded bg-panel px-1.5 py-0.5 font-mono text-[10px] font-bold text-muted">
                      {VISION_MODES[id].tag}
                    </span>
                  </div>
                  <div className="p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewSrc}
                      alt={VISION_MODES[id].name}
                      style={{ filter: `url(#zb-cvd-${id})` }}
                      className="max-h-[220px] w-full rounded-lg object-contain"
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-xl border border-line bg-panel-2 px-3.5 py-2.5">
                <div>
                  <p className="text-xs font-extrabold text-ink">{VISION_MODES[activeVision].name}</p>
                  <p className="text-[11px] text-muted">{VISION_MODES[activeVision].note}</p>
                </div>
                <span className="rounded bg-panel px-2 py-0.5 font-mono text-[10.5px] font-bold text-accent">
                  {VISION_MODES[activeVision].tag}
                </span>
              </div>
              <div className="dot-grid flex items-center justify-center rounded-xl border border-line bg-bg p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewSrc}
                  alt={VISION_MODES[activeVision].name}
                  style={{ filter: activeVision === "normal" ? "none" : `url(#zb-cvd-${activeVision})` }}
                  className="max-h-[420px] w-auto max-w-full rounded-lg object-contain shadow-soft"
                />
              </div>
            </div>
          )}
        </PreviewCard>
      }
      controls={
        <ControlCard
          title="Simulation controls"
          subtitle="Layout & vision deficiency mode"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                reset();
                setLayout("grid");
                setActiveVision("deuteranopia");
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Preview layout">
            <Segmented<LayoutView>
              ariaLabel="Comparison layout"
              value={layout}
              onChange={setLayout}
              options={[
                { value: "grid", label: "2×2 Compare" },
                { value: "single", label: "Single Large" },
              ]}
            />
          </ControlSection>

          <ControlSection title="Active vision mode">
            <div className="grid grid-cols-1 gap-1.5">
              {(Object.keys(VISION_MODES) as VisionId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveVision(id)}
                  className={cn(
                    "flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition",
                    activeVision === id
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-line bg-panel text-ink hover:border-accent",
                  )}
                >
                  <span className="font-bold">{VISION_MODES[id].name}</span>
                  <span className="font-mono text-[10px] text-muted">{VISION_MODES[id].tag}</span>
                </button>
              ))}
            </div>
          </ControlSection>

          <ControlSection title="Active">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Mode" value={VISION_MODES[activeVision].tag} />
              <MiniStat label="Source" value={file ? "Custom" : "Demo UI"} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
