"use client";

import { Download, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import {
  CodeBlock,
  ColorField,
  CopyButton,
  NumberField,
  Segmented,
  Slider,
} from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { clamp, cn, downloadText, round } from "@/lib/utils";

type ClipMode = "polygon" | "circle" | "ellipse" | "inset";
type Point = { x: number; y: number };

const polygonPresets: Array<{ name: string; points: Point[] }> = [
  { name: "Triangle", points: [{ x: 50, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }] },
  { name: "Diamond", points: [{ x: 50, y: 0 }, { x: 100, y: 50 }, { x: 50, y: 100 }, { x: 0, y: 50 }] },
  { name: "Pentagon", points: [{ x: 50, y: 0 }, { x: 100, y: 38 }, { x: 82, y: 100 }, { x: 18, y: 100 }, { x: 0, y: 38 }] },
  { name: "Hexagon", points: [{ x: 25, y: 0 }, { x: 75, y: 0 }, { x: 100, y: 50 }, { x: 75, y: 100 }, { x: 25, y: 100 }, { x: 0, y: 50 }] },
  { name: "Octagon", points: [{ x: 29, y: 0 }, { x: 71, y: 0 }, { x: 100, y: 29 }, { x: 100, y: 71 }, { x: 71, y: 100 }, { x: 29, y: 100 }, { x: 0, y: 71 }, { x: 0, y: 29 }] },
  { name: "Star", points: [{ x: 50, y: 0 }, { x: 61, y: 35 }, { x: 98, y: 35 }, { x: 68, y: 57 }, { x: 79, y: 91 }, { x: 50, y: 70 }, { x: 21, y: 91 }, { x: 32, y: 57 }, { x: 2, y: 35 }, { x: 39, y: 35 }] },
  { name: "Arrow", points: [{ x: 0, y: 20 }, { x: 60, y: 20 }, { x: 60, y: 0 }, { x: 100, y: 50 }, { x: 60, y: 100 }, { x: 60, y: 80 }, { x: 0, y: 80 }] },
  { name: "Chevron", points: [{ x: 0, y: 0 }, { x: 75, y: 0 }, { x: 100, y: 50 }, { x: 75, y: 100 }, { x: 0, y: 100 }, { x: 25, y: 50 }] },
  { name: "Tag", points: [{ x: 0, y: 0 }, { x: 72, y: 0 }, { x: 100, y: 50 }, { x: 72, y: 100 }, { x: 0, y: 100 }] },
  { name: "Message", points: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 75 }, { x: 70, y: 75 }, { x: 50, y: 100 }, { x: 50, y: 75 }, { x: 0, y: 75 }] },
  { name: "Cross", points: [{ x: 35, y: 0 }, { x: 65, y: 0 }, { x: 65, y: 35 }, { x: 100, y: 35 }, { x: 100, y: 65 }, { x: 65, y: 65 }, { x: 65, y: 100 }, { x: 35, y: 100 }, { x: 35, y: 65 }, { x: 0, y: 65 }, { x: 0, y: 35 }, { x: 35, y: 35 }] },
  { name: "Parallelogram", points: [{ x: 22, y: 0 }, { x: 100, y: 0 }, { x: 78, y: 100 }, { x: 0, y: 100 }] },
  { name: "Trapezoid", points: [{ x: 22, y: 0 }, { x: 78, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }] },
  { name: "Rounded card", points: [{ x: 12, y: 0 }, { x: 88, y: 0 }, { x: 100, y: 18 }, { x: 100, y: 82 }, { x: 88, y: 100 }, { x: 12, y: 100 }, { x: 0, y: 82 }, { x: 0, y: 18 }] },
];

const defaultPoints: Point[] = polygonPresets[0].points;

export function ClipPathTool() {
  const [mode, setMode] = useState<ClipMode>("polygon");
  const [points, setPoints] = useState<Point[]>(defaultPoints);
  const [selected, setSelected] = useState(0);
  const [radius, setRadius] = useState(50);
  const [cx, setCx] = useState(50);
  const [cy, setCy] = useState(50);
  const [rx, setRx] = useState(45);
  const [ry, setRy] = useState(35);
  const [insetTop, setInsetTop] = useState(10);
  const [insetRight, setInsetRight] = useState(10);
  const [insetBottom, setInsetBottom] = useState(10);
  const [insetLeft, setInsetLeft] = useState(10);
  const [cornerRound, setCornerRound] = useState(16);
  const [colorA, setColorA] = useState("#4b3bff");
  const [colorB, setColorB] = useState("#ff6a3d");
  const [colorC, setColorC] = useState("#d9f24b");
  const stageRef = useRef<HTMLDivElement>(null);

  const clip = (() => {
    if (mode === "polygon") {
      return `polygon(${points.map((point) => `${round(point.x, 1)}% ${round(point.y, 1)}%`).join(", ")})`;
    }
    if (mode === "circle") return `circle(${radius}% at ${cx}% ${cy}%)`;
    if (mode === "ellipse") return `ellipse(${rx}% ${ry}% at ${cx}% ${cy}%)`;
    const radiusPart = cornerRound > 0 ? ` round ${cornerRound}px` : "";
    return `inset(${insetTop}% ${insetRight}% ${insetBottom}% ${insetLeft}%${radiusPart})`;
  })();

  const css = `clip-path: ${clip};`;

  const stageBackground = `radial-gradient(circle at 20% 20%, ${colorA} 0, transparent 55%), radial-gradient(circle at 82% 70%, ${colorB} 0, transparent 50%), linear-gradient(135deg, ${colorC}, ${colorA} 48%, ${colorB})`;

  const updatePoint = (index: number, patch: Partial<Point>) => {
    setPoints((current) =>
      current.map((point, pointIndex) => (pointIndex === index ? { ...point, ...patch } : point)),
    );
  };

  const startDrag = (event: React.PointerEvent, index: number) => {
    event.preventDefault();
    event.stopPropagation();
    setSelected(index);
    const stage = stageRef.current;
    if (!stage) return;
    const move = (moveEvent: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      updatePoint(index, {
        x: round(clamp(((moveEvent.clientX - rect.left) / rect.width) * 100, 0, 100), 1),
        y: round(clamp(((moveEvent.clientY - rect.top) / rect.height) * 100, 0, 100), 1),
      });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const addPoint = () => {
    if (points.length >= 40) return;
    const a = points[points.length - 1];
    const b = points[0];
    const next = { x: round((a.x + b.x) / 2 + 8, 1), y: round((a.y + b.y) / 2 + 8, 1) };
    setPoints((current) => [...current, next]);
    setSelected(points.length);
  };

  const downloadSvg = () => {
    const polygonPoints =
      mode === "polygon"
        ? points.map((point) => `${(point.x / 100) * 800},${(point.y / 100) * 600}`).join(" ")
        : "";
    const shape =
      mode === "polygon"
        ? `<polygon points="${polygonPoints}" fill="url(#paint)"/>`
        : mode === "circle"
          ? `<circle cx="${(cx / 100) * 800}" cy="${(cy / 100) * 600}" r="${(radius / 100) * 800}" fill="url(#paint)"/>`
          : mode === "ellipse"
            ? `<ellipse cx="${(cx / 100) * 800}" cy="${(cy / 100) * 600}" rx="${(rx / 100) * 800}" ry="${(ry / 100) * 600}" fill="url(#paint)"/>`
            : `<rect x="${(insetLeft / 100) * 800}" y="${(insetTop / 100) * 600}" width="${((100 - insetLeft - insetRight) / 100) * 800}" height="${((100 - insetTop - insetBottom) / 100) * 600}" rx="${cornerRound}" fill="url(#paint)"/>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><defs><linearGradient id="paint" x1="0" y1="0" x2="800" y2="600" gradientUnits="userSpaceOnUse"><stop stop-color="${colorA}"/><stop offset=".55" stop-color="${colorB}"/><stop offset="1" stop-color="${colorC}"/></linearGradient></defs>${shape}</svg>`;
    downloadText(svg, "clip-path-shape.svg", "image/svg+xml");
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          meta={`${mode} · ${mode === "polygon" ? `${points.length} points` : "CSS function"}`}
          actions={
            <>
              <CopyButton text={css} label="Copy CSS" />
              <CopyButton text={`[clip-path:${clip}]`} label="Tailwind" variant="default" />
            </>
          }
          footer={<PreviewFooter>Clip any image, card, or section with one declaration.</PreviewFooter>}
        >
          <div className="overflow-hidden rounded-xl border border-line bg-panel">
            <div ref={stageRef} className="relative aspect-[4/3] w-full select-none" style={{ background: stageBackground }}>
              <div
                className="absolute inset-0 flex items-center justify-center"
                style={{ clipPath: clip, background: "rgba(8,8,12,0.82)", backdropFilter: "blur(1px)" }}
              >
                <div className="text-center text-white">
                  <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-white/60">ZestBench</p>
                  <p className="display mt-1 text-4xl sm:text-6xl">Shape it.</p>
                  <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/60">clip-path preview</p>
                </div>
              </div>

              {mode === "polygon" ? (
                <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                  <polygon
                    points={points.map((point) => `${point.x},${point.y}`).join(" ")}
                    fill="none"
                    stroke="rgba(255,255,255,0.75)"
                    strokeWidth="0.35"
                    strokeDasharray="1.2 1"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              ) : null}

              {mode === "polygon"
                ? points.map((point, index) => (
                    <button
                      key={index}
                      type="button"
                      onPointerDown={(event) => startDrag(event, index)}
                      className={cn(
                        "absolute z-10 h-4 w-4 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-white shadow-md",
                        selected === index ? "bg-accent ring-2 ring-white" : "bg-black/50",
                      )}
                      style={{ left: `${point.x}%`, top: `${point.y}%` }}
                      aria-label={`Point ${index + 1}`}
                    />
                  ))
                : null}
            </div>
          </div>

          <div className="mt-4">
            <CodeBlock label="CSS" code={`${css}\n\n/* apply to any element */\n.shape {\n  ${css}\n}`} maxHeight={120} />
          </div>

          {mode === "polygon" ? (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {points.map((point, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => setSelected(index)}
                  className={cn("chip font-mono", selected === index && "chip-accent")}
                >
                  P{index + 1} · {round(point.x)}/{round(point.y)}
                </button>
              ))}
            </div>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn-sm" onClick={addPoint} disabled={mode !== "polygon" || points.length >= 40}>
              <Plus className="h-3.5 w-3.5" /> Add point
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                if (points.length <= 3) return;
                setPoints((current) => current.filter((_, index) => index !== selected));
                setSelected(0);
              }}
              disabled={mode !== "polygon" || points.length <= 3}
            >
              <Trash2 className="h-3.5 w-3.5" /> Remove point
            </button>
            <button type="button" className="btn btn-sm" onClick={downloadSvg}>
              <Download className="h-3.5 w-3.5" /> Download SVG
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setPoints(defaultPoints);
                setMode("polygon");
                setSelected(0);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        </PreviewCard>
      }
      controls={
        <ControlCard subtitle="Pick a preset or drag the points.">
          <ControlSection title="Shape function">
            <Segmented
              value={mode}
              onChange={setMode}
              options={[
                { value: "polygon", label: "Polygon" },
                { value: "circle", label: "Circle" },
                { value: "ellipse", label: "Ellipse" },
                { value: "inset", label: "Inset" },
              ]}
              ariaLabel="Clip path mode"
            />
            {mode === "circle" ? (
              <>
                <Slider label="Radius" value={radius} min={1} max={70} unit="%" onChange={setRadius} />
                <div className="grid grid-cols-2 gap-2">
                  <Slider label="Center X" value={cx} min={0} max={100} unit="%" onChange={setCx} compact />
                  <Slider label="Center Y" value={cy} min={0} max={100} unit="%" onChange={setCy} compact />
                </div>
              </>
            ) : null}
            {mode === "ellipse" ? (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <Slider label="Radius X" value={rx} min={1} max={70} unit="%" onChange={setRx} compact />
                  <Slider label="Radius Y" value={ry} min={1} max={70} unit="%" onChange={setRy} compact />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Slider label="Center X" value={cx} min={0} max={100} unit="%" onChange={setCx} compact />
                  <Slider label="Center Y" value={cy} min={0} max={100} unit="%" onChange={setCy} compact />
                </div>
              </>
            ) : null}
            {mode === "inset" ? (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <Slider label="Top" value={insetTop} min={0} max={45} unit="%" onChange={setInsetTop} compact />
                  <Slider label="Right" value={insetRight} min={0} max={45} unit="%" onChange={setInsetRight} compact />
                  <Slider label="Bottom" value={insetBottom} min={0} max={45} unit="%" onChange={setInsetBottom} compact />
                  <Slider label="Left" value={insetLeft} min={0} max={45} unit="%" onChange={setInsetLeft} compact />
                </div>
                <Slider label="Corner radius" value={cornerRound} min={0} max={120} unit="px" onChange={setCornerRound} />
              </>
            ) : null}
          </ControlSection>

          {mode === "polygon" ? (
            <ControlSection title="Selected point">
              <div className="grid grid-cols-2 gap-2">
                <NumberField
                  label="X"
                  value={points[selected]?.x ?? 0}
                  min={0}
                  max={100}
                  step={0.5}
                  unit="%"
                  onChange={(x) => updatePoint(selected, { x })}
                />
                <NumberField
                  label="Y"
                  value={points[selected]?.y ?? 0}
                  min={0}
                  max={100}
                  step={0.5}
                  unit="%"
                  onChange={(y) => updatePoint(selected, { y })}
                />
              </div>
              <div className="flex flex-wrap gap-1">
                {points.map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setSelected(index)}
                    className={cn("h-7 w-7 rounded-md border text-[10px] font-bold", selected === index ? "border-accent bg-accent text-accent-ink" : "border-line bg-panel text-muted")}
                  >
                    {index + 1}
                  </button>
                ))}
              </div>
            </ControlSection>
          ) : null}

          <ControlSection title="Presets">
            <div className="grid grid-cols-4 gap-1.5">
              {polygonPresets.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  className="rounded-lg border border-line bg-panel-2 p-1.5 text-center hover:border-accent"
                  onClick={() => {
                    setMode("polygon");
                    setPoints(preset.points);
                    setSelected(0);
                  }}
                  title={preset.name}
                >
                  <svg viewBox="0 0 100 100" className="mx-auto h-8 w-8">
                    <polygon points={preset.points.map((p) => `${p.x},${p.y}`).join(" ")} fill="currentColor" opacity=".8" />
                  </svg>
                  <span className="mt-1 block truncate text-[8px] font-semibold text-muted">{preset.name}</span>
                </button>
              ))}
              <button
                type="button"
                className="rounded-lg border border-line bg-panel-2 p-1.5 text-center hover:border-accent"
                onClick={() => setMode("circle")}
              >
                <svg viewBox="0 0 100 100" className="mx-auto h-8 w-8">
                  <circle cx="50" cy="50" r="42" fill="currentColor" opacity=".8" />
                </svg>
                <span className="mt-1 block truncate text-[8px] font-semibold text-muted">Circle</span>
              </button>
              <button
                type="button"
                className="rounded-lg border border-line bg-panel-2 p-1.5 text-center hover:border-accent"
                onClick={() => setMode("ellipse")}
              >
                <svg viewBox="0 0 100 100" className="mx-auto h-8 w-8">
                  <ellipse cx="50" cy="50" rx="45" ry="32" fill="currentColor" opacity=".8" />
                </svg>
                <span className="mt-1 block truncate text-[8px] font-semibold text-muted">Ellipse</span>
              </button>
            </div>
          </ControlSection>

          <ControlSection title="Preview colors">
            <ColorField label="Color one" value={colorA} onChange={setColorA} />
            <ColorField label="Color two" value={colorB} onChange={setColorB} />
            <ColorField label="Color three" value={colorC} onChange={setColorC} />
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
