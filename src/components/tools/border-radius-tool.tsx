"use client";

import { Link2, RotateCcw, Shuffle, Unlink } from "lucide-react";
import { useState } from "react";
import {
  CodeBlock,
  ColorField,
  CopyButton,
  NumberField,
  Segmented,
  Slider,
  Toggle,
} from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { clamp } from "@/lib/utils";

type Corner = "tl" | "tr" | "br" | "bl";
type Unit = "px" | "%";

const cornerLabels: Record<Corner, string> = {
  tl: "Top left",
  tr: "Top right",
  br: "Bottom right",
  bl: "Bottom left",
};

const presets: Array<{ name: string; unit: Unit; values: [number, number, number, number] }> = [
  { name: "Pill", unit: "%", values: [50, 50, 50, 50] },
  { name: "Squircle", unit: "px", values: [54, 54, 54, 54] },
  { name: "Leaf", unit: "%", values: [50, 0, 50, 0] },
  { name: "Petal", unit: "%", values: [50, 50, 0, 0] },
  { name: "Ticket", unit: "px", values: [0, 32, 0, 32] },
  { name: "Asymmetric", unit: "px", values: [48, 8, 48, 8] },
  { name: "Arch", unit: "%", values: [50, 50, 6, 6] },
  { name: "Sharp", unit: "px", values: [0, 0, 0, 0] },
];

export function BorderRadiusTool() {
  const [unit, setUnit] = useState<Unit>("px");
  const [corners, setCorners] = useState<Record<Corner, number>>({ tl: 28, tr: 28, br: 28, bl: 28 });
  const [linked, setLinked] = useState(true);
  const [width, setWidth] = useState(300);
  const [height, setHeight] = useState(230);
  const [colorA, setColorA] = useState("#4b3bff");
  const [colorB, setColorB] = useState("#ff6a3d");
  const [gradient, setGradient] = useState(true);

  const max = unit === "%" ? 50 : 200;
  const format = (value: number) => `${value}${unit}`;
  const radius = linked
    ? format(corners.tl)
    : `${format(corners.tl)} ${format(corners.tr)} ${format(corners.br)} ${format(corners.bl)}`;
  const css = `border-radius: ${radius};`;
  const tailwind = `rounded-[${radius.replace(/\s+/g, "_")}]`;

  const setCorner = (corner: Corner, value: number) => {
    const safe = clamp(value, 0, max);
    if (linked) {
      setCorners({ tl: safe, tr: safe, br: safe, bl: safe });
    } else {
      setCorners((current) => ({ ...current, [corner]: safe }));
    }
  };

  const applyPreset = (preset: (typeof presets)[number]) => {
    setUnit(preset.unit);
    setLinked(preset.values.every((value) => value === preset.values[0]));
    setCorners({ tl: preset.values[0], tr: preset.values[1], br: preset.values[2], bl: preset.values[3] });
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          meta={`${width} × ${height} · ${linked ? "linked" : "independent"} corners`}
          actions={
            <>
              <CopyButton text={css} label="Copy CSS" />
              <CopyButton text={tailwind} label="Tailwind" variant="default" />
            </>
          }
          footer={<PreviewFooter>Percentage radii scale with the element; pixels stay fixed.</PreviewFooter>}
        >
          <div className="dot-grid flex min-h-[360px] items-center justify-center overflow-hidden rounded-xl border border-line p-8">
            <div
              className="relative flex items-center justify-center transition-all duration-300"
              style={{
                width,
                height,
                borderRadius: radius,
                background: gradient ? `linear-gradient(135deg, ${colorA}, ${colorB})` : colorA,
                boxShadow: "0 24px 50px -30px rgba(21,20,15,.6)",
              }}
            >
              <div className="text-center text-white">
                <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-white/60">radius</p>
                <p className="mt-1 text-2xl font-extrabold">{linked ? format(corners.tl) : "custom"}</p>
              </div>
            </div>
          </div>

          <div className="mt-4">
            <CodeBlock label="CSS" code={css} maxHeight={100} />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(["tl", "tr", "br", "bl"] as Corner[]).map((corner) => (
              <div key={corner} className="rounded-lg border border-line bg-panel px-2.5 py-2">
                <p className="text-[8.5px] font-bold uppercase tracking-wider text-muted">{cornerLabels[corner]}</p>
                <p className="mt-0.5 font-mono text-[11px] font-bold">{format(corners[corner])}</p>
              </div>
            ))}
          </div>
        </PreviewCard>
      }
      controls={
        <ControlCard subtitle="Symmetric or sculpted — your call.">
          <ControlSection
            title="Corners"
            action={
              <button
                type="button"
                className="icon-btn h-7 w-7"
                onClick={() => {
                  if (!linked) {
                    const value = corners.tl;
                    setCorners({ tl: value, tr: value, br: value, bl: value });
                  }
                  setLinked((value) => !value);
                }}
                title={linked ? "Unlink corners" : "Link all corners"}
              >
                {linked ? <Link2 className="h-3.5 w-3.5" /> : <Unlink className="h-3.5 w-3.5" />}
              </button>
            }
          >
            <Segmented
              value={unit}
              onChange={(next) => {
                setUnit(next);
                const limit = next === "%" ? 50 : 200;
                setCorners((current) => ({
                  tl: clamp(current.tl, 0, limit),
                  tr: clamp(current.tr, 0, limit),
                  br: clamp(current.br, 0, limit),
                  bl: clamp(current.bl, 0, limit),
                }));
              }}
              options={[
                { value: "px", label: "Pixels" },
                { value: "%", label: "Percent" },
              ]}
              ariaLabel="Radius unit"
            />
            {linked ? (
              <Slider
                label="All corners"
                value={corners.tl}
                min={0}
                max={max}
                unit={unit}
                onChange={(value) => setCorner("tl", value)}
              />
            ) : (
              <>
                <Slider label="Top left" value={corners.tl} min={0} max={max} unit={unit} onChange={(value) => setCorner("tl", value)} compact />
                <Slider label="Top right" value={corners.tr} min={0} max={max} unit={unit} onChange={(value) => setCorner("tr", value)} compact />
                <Slider label="Bottom right" value={corners.br} min={0} max={max} unit={unit} onChange={(value) => setCorner("br", value)} compact />
                <Slider label="Bottom left" value={corners.bl} min={0} max={max} unit={unit} onChange={(value) => setCorner("bl", value)} compact />
              </>
            )}
            <Toggle label="Link all corners" checked={linked} onChange={setLinked} />
          </ControlSection>

          <ControlSection title="Box">
            <div className="grid grid-cols-2 gap-2">
              <NumberField label="Width" value={width} min={60} max={440} unit="px" onChange={setWidth} />
              <NumberField label="Height" value={height} min={60} max={400} unit="px" onChange={setHeight} />
            </div>
            <Toggle label="Gradient fill" checked={gradient} onChange={setGradient} />
            <ColorField label={gradient ? "Gradient start" : "Fill color"} value={colorA} onChange={setColorA} />
            {gradient ? <ColorField label="Gradient end" value={colorB} onChange={setColorB} /> : null}
          </ControlSection>

          <ControlSection title="Presets">
            <div className="grid grid-cols-4 gap-1.5">
              {presets.map((preset) => {
                const previewRadius = preset.values.map((value) => `${value}${preset.unit}`).join(" ");
                return (
                  <button
                    key={preset.name}
                    type="button"
                    className="rounded-lg border border-line bg-panel-2 p-1.5 text-center hover:border-accent"
                    onClick={() => applyPreset(preset)}
                  >
                    <span
                      className="mx-auto block h-8 w-8 border border-ink/20 bg-gradient-to-br from-accent to-orange"
                      style={{ borderRadius: previewRadius }}
                    />
                    <span className="mt-1 block truncate text-[8px] font-semibold text-muted">{preset.name}</span>
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setUnit("px");
                  setLinked(true);
                  setCorners({ tl: 28, tr: 28, br: 28, bl: 28 });
                  setWidth(300);
                  setHeight(230);
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  const limit = unit === "%" ? 50 : 180;
                  const next = {
                    tl: Math.round(Math.random() * limit),
                    tr: Math.round(Math.random() * limit),
                    br: Math.round(Math.random() * limit),
                    bl: Math.round(Math.random() * limit),
                  };
                  setLinked(false);
                  setCorners(next);
                }}
              >
                <Shuffle className="h-3.5 w-3.5" /> Random
              </button>
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
