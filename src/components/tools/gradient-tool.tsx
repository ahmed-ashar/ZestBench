"use client";

import { Download, Plus, RotateCcw, Shuffle, Trash2 } from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  CodeBlock,
  ColorField,
  CopyButton,
  NumberField,
  Segmented,
  SelectField,
  Slider,
} from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { clamp, cn, downloadText, hexToRgb, rgbToHex, round } from "@/lib/utils";
import { canvasToBlob, createCanvas, downloadBlob } from "@/lib/image";

type GradientType = "linear" | "radial" | "conic";
type Stop = { id: string; color: string; pos: number };

const presets: Array<{
  name: string;
  type: GradientType;
  angle: number;
  stops: Array<[string, number]>;
}> = [
  { name: "Sunrise", type: "linear", angle: 45, stops: [["#1e3a8a", 0], ["#3b82f6", 50], ["#93c5fd", 100]] },
  { name: "Citrus", type: "linear", angle: 120, stops: [["#f97316", 0], ["#facc15", 52], ["#d9f24b", 100]] },
  { name: "Grape", type: "linear", angle: 135, stops: [["#4b3bff", 0], ["#a855f7", 55], ["#ff6a3d", 100]] },
  { name: "Rose", type: "linear", angle: 160, stops: [["#e74669", 0], ["#ff9ab0", 100]] },
  { name: "Ocean", type: "linear", angle: 200, stops: [["#042f2e", 0], ["#0d9488", 48], ["#67e8f9", 100]] },
  { name: "Aurora", type: "linear", angle: 100, stops: [["#0f172a", 0], ["#22d3ee", 38], ["#a3e635", 72], ["#fef08a", 100]] },
  { name: "Orchid", type: "radial", angle: 0, stops: [["#fdf2f8", 0], ["#f472b6", 45], ["#6d28d9", 100]] },
  { name: "Mono", type: "linear", angle: 90, stops: [["#f8fafc", 0], ["#94a3b8", 50], ["#0f172a", 100]] },
  { name: "Sunset", type: "linear", angle: 20, stops: [["#312e81", 0], ["#be185d", 48], ["#f97316", 78], ["#fde68a", 100]] },
  { name: "Conic Pop", type: "conic", angle: 0, stops: [["#4b3bff", 0], ["#ff6a3d", 25], ["#d9f24b", 50], ["#06b6d4", 75], ["#4b3bff", 100]] },
];

const defaultStops: Stop[] = [
  { id: "a", color: "#4b3bff", pos: 0 },
  { id: "b", color: "#a855f7", pos: 52 },
  { id: "c", color: "#ff6a3d", pos: 100 },
];

const sizePresets = [
  { label: "HD 1920×1080", width: 1920, height: 1080 },
  { label: "Square 1200×1200", width: 1200, height: 1200 },
  { label: "Story 1080×1920", width: 1080, height: 1920 },
  { label: "Card 1600×900", width: 1600, height: 900 },
];

function colorAt(stops: Stop[], percent: number): string {
  const sorted = [...stops].sort((a, b) => a.pos - b.pos);
  if (sorted.length === 0) return "#000000";
  if (percent <= sorted[0].pos) return sorted[0].color;
  if (percent >= sorted[sorted.length - 1].pos) return sorted[sorted.length - 1].color;
  for (let index = 0; index < sorted.length - 1; index += 1) {
    const left = sorted[index];
    const right = sorted[index + 1];
    if (percent >= left.pos && percent <= right.pos) {
      const ratio = (percent - left.pos) / (right.pos - left.pos || 1);
      const a = hexToRgb(left.color);
      const b = hexToRgb(right.color);
      return rgbToHex(
        a.r + (b.r - a.r) * ratio,
        a.g + (b.g - a.g) * ratio,
        a.b + (b.b - a.b) * ratio,
      );
    }
  }
  return sorted[sorted.length - 1].color;
}

function gradientCss(
  type: GradientType,
  angle: number,
  posX: number,
  posY: number,
  shape: string,
  stops: Stop[],
): string {
  const list = [...stops]
    .sort((a, b) => a.pos - b.pos)
    .map((stop) => `${stop.color} ${round(stop.pos, 1)}%`)
    .join(", ");
  if (type === "linear") return `linear-gradient(${angle}deg, ${list})`;
  if (type === "radial") return `radial-gradient(${shape} at ${posX}% ${posY}%, ${list})`;
  return `conic-gradient(from ${angle}deg at ${posX}% ${posY}%, ${list})`;
}

function buildSvg(
  width: number,
  height: number,
  type: GradientType,
  angle: number,
  posX: number,
  posY: number,
  shape: string,
  stops: Stop[],
): string {
  const sorted = [...stops].sort((a, b) => a.pos - b.pos);
  const stopMarkup = sorted
    .map((stop) => `<stop offset="${round(stop.pos, 2)}%" stop-color="${stop.color}"/>`)
    .join("");
  const id = "g";
  if (type === "linear") {
    const radians = ((angle - 90) * Math.PI) / 180;
    const length = Math.abs(width * Math.cos(radians)) + Math.abs(height * Math.sin(radians));
    const dx = Math.cos(radians) * (length / 2);
    const dy = Math.sin(radians) * (length / 2);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><linearGradient id="${id}" x1="${width / 2 - dx}" y1="${height / 2 - dy}" x2="${width / 2 + dx}" y2="${height / 2 + dy}" gradientUnits="userSpaceOnUse">${stopMarkup}</linearGradient></defs><rect width="${width}" height="${height}" fill="url(#${id})"/></svg>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><radialGradient id="${id}" cx="${(posX / 100) * width}" cy="${(posY / 100) * height}" r="${Math.max(width, height) * 0.75}" gradientUnits="userSpaceOnUse"${shape === "ellipse" ? ` gradientTransform="translate(${(posX / 100) * width} ${(posY / 100) * height}) scale(1 ${round(height / width, 3)}) translate(${-(posX / 100) * width} ${-(posY / 100) * height})"` : ""}>${stopMarkup}</radialGradient></defs><rect width="${width}" height="${height}" fill="url(#${id})"/></svg>`;
}

export function GradientTool() {
  const [type, setType] = useState<GradientType>("linear");
  const [angle, setAngle] = useState(45);
  const [posX, setPosX] = useState(50);
  const [posY, setPosY] = useState(50);
  const [shape, setShape] = useState("circle");
  const [stops, setStops] = useState<Stop[]>(defaultStops);
  const [selected, setSelected] = useState("b");
  const [width, setWidth] = useState(1920);
  const [height, setHeight] = useState(1080);
  const [format, setFormat] = useState("png");
  const barRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);

  const css = useMemo(
    () => gradientCss(type, angle, posX, posY, shape, stops),
    [type, angle, posX, posY, shape, stops],
  );
  const sortedStops = useMemo(() => [...stops].sort((a, b) => a.pos - b.pos), [stops]);
  const activeStop = stops.find((stop) => stop.id === selected) ?? stops[0];
  const totalPixels = width * height;

  const updateStop = (id: string, patch: Partial<Stop>) => {
    setStops((current) => current.map((stop) => (stop.id === id ? { ...stop, ...patch } : stop)));
  };

  const addStop = () => {
    if (stops.length >= 20) return;
    const pos = 50;
    const id = Math.random().toString(36).slice(2, 9);
    const next = { id, color: colorAt(stops, pos), pos };
    setStops((current) => [...current, next]);
    setSelected(id);
  };

  const removeStop = () => {
    if (stops.length <= 2) return;
    setStops((current) => current.filter((stop) => stop.id !== selected));
    setSelected(stops.find((stop) => stop.id !== selected)?.id ?? "");
  };

  const distribute = () => {
    setStops((current) => {
      const sorted = [...current].sort((a, b) => a.pos - b.pos);
      return sorted.map((stop, index) => ({
        ...stop,
        pos: round((index / (sorted.length - 1)) * 100, 1),
      }));
    });
  };

  const reverse = () => {
    setStops((current) =>
      current.map((stop) => ({ ...stop, pos: round(100 - stop.pos, 1) })),
    );
  };

  const randomize = () => {
    const count = 2 + Math.floor(Math.random() * 4);
    const hue = Math.random() * 360;
    const next = Array.from({ length: count }, (_, index) => {
      const h = (hue + index * (35 + Math.random() * 50)) % 360;
      return {
        id: Math.random().toString(36).slice(2, 9),
        color: hslToHexLocal(h, 65 + Math.random() * 30, 35 + Math.random() * 40),
        pos: round((index / (count - 1)) * 100, 1),
      };
    });
    setStops(next);
    setSelected(next[Math.min(1, next.length - 1)].id);
    setAngle(Math.round(Math.random() * 360));
  };

  const applyPreset = (preset: (typeof presets)[number]) => {
    const next = preset.stops.map(([color, pos], index) => ({
      id: `p${index}-${Math.random().toString(36).slice(2, 6)}`,
      color,
      pos,
    }));
    setStops(next);
    setType(preset.type);
    setAngle(preset.angle);
    setSelected(next[Math.min(1, next.length - 1)].id);
  };

  const startDrag = (event: React.PointerEvent, id: string) => {
    event.preventDefault();
    setSelected(id);
    const bar = barRef.current;
    if (!bar) return;
    const move = (moveEvent: PointerEvent) => {
      const rect = bar.getBoundingClientRect();
      const percent = clamp(((moveEvent.clientX - rect.left) / rect.width) * 100, 0, 100);
      updateStop(id, { pos: round(percent, 1) });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const renderCanvas = useCallback(async () => {
    const safeWidth = clamp(Math.round(width), 16, 8000);
    const safeHeight = clamp(Math.round(height), 16, 8000);
    const canvas = createCanvas(safeWidth, safeHeight);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is not available.");
    if (type !== "conic") {
      const svg = buildSvg(safeWidth, safeHeight, type, angle, posX, posY, shape, stops);
      const image = await new Promise<HTMLImageElement>((resolve, reject) => {
        const next = new Image();
        next.onload = () => resolve(next);
        next.onerror = () => reject(new Error("The gradient could not be rendered."));
        next.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      });
      context.drawImage(image, 0, 0);
    } else {
      const cx = (posX / 100) * safeWidth;
      const cy = (posY / 100) * safeHeight;
      const radius = Math.hypot(safeWidth, safeHeight);
      const start = ((angle - 90) * Math.PI) / 180;
      const steps = 720;
      for (let index = 0; index < steps; index += 1) {
        const from = start + (index / steps) * Math.PI * 2;
        const to = start + ((index + 1) / steps) * Math.PI * 2;
        context.beginPath();
        context.moveTo(cx, cy);
        context.arc(cx, cy, radius, from, to + 0.002);
        context.closePath();
        context.fillStyle = colorAt(stops, (index / steps) * 100);
        context.fill();
      }
    }
    return canvas;
  }, [angle, height, posX, posY, shape, stops, type, width]);

  const download = async () => {
    if (width * height > 32_000_000) return;
    setExporting(true);
    try {
      const canvas = await renderCanvas();
      if (format === "svg" && type !== "conic") {
        downloadText(
          buildSvg(Math.round(width), Math.round(height), type, angle, posX, posY, shape, stops),
          "gradient.svg",
          "image/svg+xml",
        );
        return;
      }
      if (format === "svg" && type === "conic") {
        const blob = await canvasToBlob(canvas, "image/png");
        await downloadBlob(blob, "gradient-conic.png");
        return;
      }
      const mime = format === "jpg" ? "image/jpeg" : format === "webp" ? "image/webp" : "image/png";
      const blob = await canvasToBlob(canvas, mime, 0.94);
      await downloadBlob(blob, `gradient-${type}.${format === "jpg" ? "jpg" : format}`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            meta={`${type} · ${stops.length} stops · ${width} × ${height}`}
            actions={
              <>
                <CopyButton text={`background: ${css};`} label="Copy CSS" />
                <button type="button" className="btn btn-primary btn-sm" onClick={() => void download()} disabled={exporting || totalPixels > 32_000_000}>
                  <Download className="h-3.5 w-3.5" /> Download
                </button>
              </>
            }
            footer={<PreviewFooter>Nothing leaves your browser — this is pure CSS.</PreviewFooter>}
          >
            <div className="overflow-hidden rounded-xl border border-line">
              <div className="relative aspect-[16/9] w-full" style={{ backgroundImage: css }}>
                <span className="absolute bottom-3 left-3 rounded-md bg-black/25 px-2 py-1 font-mono text-[9px] uppercase tracking-widest text-white backdrop-blur-sm">
                  {type} gradient
                </span>
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-muted">Color stops</span>
                <span className="font-mono text-[10px] text-muted">{stops.length} / 20</span>
              </div>
              <div
                ref={barRef}
                className="relative h-10 w-full cursor-crosshair rounded-lg border border-line"
                style={{
                  backgroundImage: `linear-gradient(to right, ${sortedStops.map((stop) => `${stop.color} ${stop.pos}%`).join(", ")})`,
                }}
                onDoubleClick={(event) => {
                  const rect = event.currentTarget.getBoundingClientRect();
                  const pos = round(clamp(((event.clientX - rect.left) / rect.width) * 100, 0, 100), 1);
                  const id = Math.random().toString(36).slice(2, 9);
                  setStops((current) => [...current, { id, color: colorAt(stops, pos), pos }]);
                  setSelected(id);
                }}
              >
                {sortedStops.map((stop) => (
                  <button
                    key={stop.id}
                    type="button"
                    onPointerDown={(event) => startDrag(event, stop.id)}
                    aria-label={`Color stop ${stop.color} at ${stop.pos}%`}
                    className={cn(
                      "absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md transition-transform hover:scale-110",
                      stop.id === selected && "ring-2 ring-ink ring-offset-2 ring-offset-transparent",
                    )}
                    style={{ left: `${stop.pos}%`, backgroundColor: stop.color }}
                  />
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between text-[9.5px] text-muted">
                <span>Drag a stop · double-click the bar to add</span>
                <span className="font-mono">0% → 100%</span>
              </div>
            </div>

            <div className="mt-4">
              <CodeBlock label="CSS" code={`background: ${css};`} maxHeight={110} />
            </div>
          </PreviewCard>

          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ["Stops", `${stops.length}`, "Blend points"],
              ["Angle", type === "linear" || type === "conic" ? `${angle}°` : "—", "Direction"],
              ["Export", format.toUpperCase(), `${width} × ${height}`],
            ].map(([label, value, hint]) => (
              <div key={label} className="rounded-xl border border-line bg-panel px-3.5 py-3">
                <p className="text-[9px] font-extrabold uppercase tracking-wider text-muted">{label}</p>
                <p className="mt-1 font-mono text-sm font-bold">{value}</p>
                <p className="mt-0.5 text-[10px] text-muted">{hint}</p>
              </div>
            ))}
          </div>
        </>
      }
      controls={
        <>
          <ControlCard subtitle="Build it visually, then copy or export.">
            <ControlSection title="Gradient settings">
              <Segmented
                value={type}
                onChange={setType}
                options={[
                  { value: "linear", label: "Linear" },
                  { value: "radial", label: "Radial" },
                  { value: "conic", label: "Conic" },
                ]}
                ariaLabel="Gradient type"
              />
              {type === "linear" ? (
                <Slider label="Angle" value={angle} min={0} max={360} unit="°" onChange={setAngle} />
              ) : null}
              {type !== "linear" ? (
                <>
                  {type === "radial" ? (
                    <SelectField
                      label="Shape"
                      value={shape}
                      onChange={setShape}
                      options={[
                        { value: "circle", label: "Circle" },
                        { value: "ellipse", label: "Ellipse" },
                      ]}
                    />
                  ) : (
                    <Slider label="Start angle" value={angle} min={0} max={360} unit="°" onChange={setAngle} />
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <Slider label="Center X" value={posX} min={0} max={100} unit="%" onChange={setPosX} compact />
                    <Slider label="Center Y" value={posY} min={0} max={100} unit="%" onChange={setPosY} compact />
                  </div>
                </>
              ) : null}
            </ControlSection>

            <ControlSection
              title="Selected stop"
              action={
                <button type="button" className="icon-btn h-7 w-7 hover:!border-red-400 hover:!text-red-500" onClick={removeStop} disabled={stops.length <= 2} title="Remove stop">
                  <Trash2 className="h-3 w-3" />
                </button>
              }
            >
              {activeStop ? (
                <>
                  <ColorField label="Color" value={activeStop.color} onChange={(color) => updateStop(activeStop.id, { color })} />
                  <Slider
                    label="Position"
                    value={activeStop.pos}
                    min={0}
                    max={100}
                    step={0.5}
                    unit="%"
                    onChange={(pos) => updateStop(activeStop.id, { pos })}
                  />
                </>
              ) : null}
              <div className="grid grid-cols-3 gap-2">
                <button type="button" className="btn btn-sm" onClick={addStop} disabled={stops.length >= 20}>
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
                <button type="button" className="btn btn-sm" onClick={reverse}>
                  <RotateCcw className="h-3.5 w-3.5" /> Reverse
                </button>
                <button type="button" className="btn btn-sm" onClick={distribute}>
                  <Shuffle className="h-3.5 w-3.5" /> Space
                </button>
              </div>
              <button type="button" className="btn btn-sm w-full" onClick={randomize}>
                <Shuffle className="h-3.5 w-3.5" /> Surprise me
              </button>
            </ControlSection>

            <ControlSection title="Presets">
              <div className="grid grid-cols-5 gap-2">
                {presets.map((preset) => {
                  const preview = gradientCss(
                    preset.type,
                    preset.angle,
                    50,
                    50,
                    "circle",
                    preset.stops.map(([color, pos], index) => ({ id: `${preset.name}-${index}`, color, pos })),
                  );
                  return (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className="group space-y-1"
                      title={preset.name}
                    >
                      <span
                        className="block h-8 w-full rounded-md border border-line transition-transform group-hover:scale-105"
                        style={{ backgroundImage: preview }}
                      />
                      <span className="block truncate text-[8.5px] font-semibold text-muted">{preset.name}</span>
                    </button>
                  );
                })}
              </div>
            </ControlSection>

            <ControlSection title="Export">
              <SelectField
                label="Format"
                value={format}
                onChange={setFormat}
                options={[
                  { value: "png", label: "PNG — lossless" },
                  { value: "jpg", label: "JPG — smaller" },
                  { value: "webp", label: "WebP — web-ready" },
                  { value: "svg", label: "SVG — vector (linear/radial)" },
                ]}
              />
              <div className="grid grid-cols-2 gap-2">
                <NumberField label="Width" value={width} min={16} max={8000} unit="px" onChange={setWidth} />
                <NumberField label="Height" value={height} min={16} max={8000} unit="px" onChange={setHeight} />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {sizePresets.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    className="chip hover:border-line-strong hover:text-ink"
                    onClick={() => {
                      setWidth(preset.width);
                      setHeight(preset.height);
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              {totalPixels > 32_000_000 ? (
                <p className="rounded-md bg-red-500/10 px-2 py-1.5 text-[10px] font-semibold text-red-600">
                  Keep the output under 32 megapixels.
                </p>
              ) : null}
              <button type="button" className="btn btn-primary w-full" onClick={() => void download()} disabled={exporting || totalPixels > 32_000_000}>
                <Download className="h-4 w-4" /> {exporting ? "Rendering…" : `Download ${format.toUpperCase()}`}
              </button>
              {format === "svg" && type === "conic" ? (
                <p className="text-[10px] leading-relaxed text-muted">Conic gradients are downloaded as PNG when SVG cannot represent them. Switch to linear or radial for vector output.</p>
              ) : null}
              <button type="button" className="btn btn-ghost btn-sm w-full" onClick={() => { setType("linear"); setAngle(45); setStops(defaultStops); setSelected("b"); setWidth(1920); setHeight(1080); }}>
                <RotateCcw className="h-3.5 w-3.5" /> Reset gradient
              </button>
            </ControlSection>
          </ControlCard>
        </>
      }
    />
  );
}

function hslToHexLocal(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const saturation = s / 100;
  const lightness = l / 100;
  const c = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lightness - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}
