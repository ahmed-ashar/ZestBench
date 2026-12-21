"use client";

import { Download, RotateCcw, Trash2, Undo2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ColorField,
  Segmented,
  Slider,
  Toggle,
  useToast,
} from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { canvasToBlob, downloadBlob } from "@/lib/image";
import { cn, downloadText } from "@/lib/utils";

type SignMode = "draw" | "type";

interface Point {
  x: number;
  y: number;
  width: number;
}

interface Stroke {
  color: string;
  points: Point[];
}

const INK_PRESETS = [
  { label: "Obsidian", hex: "#111215" },
  { label: "Royal Ink", hex: "#1d4ed8" },
  { label: "Signal Orange", hex: "#ea580c" },
  { label: "Deep Emerald", hex: "#047857" },
];

const CURSIVE_STYLES = [
  { id: "script", label: "Brush Script", family: "'Brush Script MT', 'Segoe Script', 'Snell Roundhand', cursive" },
  { id: "editorial", label: "Editorial Italic", family: "Georgia, 'Times New Roman', serif" },
  { id: "calligraphy", label: "Calligraphy", family: "'Palatino Linotype', 'Book Antiqua', Palatino, serif" },
  { id: "modern", label: "Clean Mono", family: "'JetBrains Mono', ui-monospace, monospace" },
] as const;

const PAD_WIDTH = 760;
const PAD_HEIGHT = 280;

function drawStrokesToContext(ctx: CanvasRenderingContext2D, strokes: Stroke[]) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const stroke of strokes) {
    if (stroke.points.length === 0) continue;
    ctx.strokeStyle = stroke.color;
    ctx.fillStyle = stroke.color;
    if (stroke.points.length === 1) {
      const p = stroke.points[0];
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.width / 2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    for (let i = 1; i < stroke.points.length; i++) {
      const prev = stroke.points[i - 1];
      const curr = stroke.points[i];
      const midX = (prev.x + curr.x) / 2;
      const midY = (prev.y + curr.y) / 2;
      ctx.beginPath();
      ctx.lineWidth = (prev.width + curr.width) / 2;
      ctx.moveTo(prev.x, prev.y);
      ctx.quadraticCurveTo(prev.x, prev.y, midX, midY);
      ctx.lineTo(curr.x, curr.y);
      ctx.stroke();
    }
  }
}

function getTrimmedBounds(strokes: Stroke[]): { minX: number; minY: number; maxX: number; maxY: number } | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const s of strokes) {
    for (const p of s.points) {
      const pad = p.width + 6;
      if (p.x - pad < minX) minX = p.x - pad;
      if (p.y - pad < minY) minY = p.y - pad;
      if (p.x + pad > maxX) maxX = p.x + pad;
      if (p.y + pad > maxY) maxY = p.y + pad;
    }
  }
  if (!Number.isFinite(minX)) return null;
  return {
    minX: Math.max(0, Math.floor(minX)),
    minY: Math.max(0, Math.floor(minY)),
    maxX: Math.min(PAD_WIDTH, Math.ceil(maxX)),
    maxY: Math.min(PAD_HEIGHT, Math.ceil(maxY)),
  };
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function SignaturePadTool() {
  const toast = useToast();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const activeStrokeRef = useRef<Stroke | null>(null);

  const [mode, setMode] = useState<SignMode>("draw");
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [inkColor, setInkColor] = useState("#111215");
  const [strokeWidth, setStrokeWidth] = useState(4);
  const [autoTrim, setAutoTrim] = useState(true);
  const [typedName, setTypedName] = useState("Ahmed Ashar");
  const [fontStyle, setFontStyle] = useState<(typeof CURSIVE_STYLES)[number]["id"]>("script");
  const [typedSize, setTypedSize] = useState(64);

  const redraw = useCallback((list: Stroke[], active?: Stroke | null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, PAD_WIDTH, PAD_HEIGHT);
    drawStrokesToContext(ctx, active ? [...list, active] : list);
  }, []);

  useEffect(() => {
    redraw(strokes);
  }, [redraw, strokes]);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * PAD_WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * PAD_HEIGHT,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getCoords(e);
    lastPointRef.current = { x: pt.x, y: pt.y, time: Date.now() };
    activeStrokeRef.current = {
      color: inkColor,
      points: [{ x: pt.x, y: pt.y, width: strokeWidth }],
    };
    redraw(strokes, activeStrokeRef.current);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !activeStrokeRef.current) return;
    const pt = getCoords(e);
    const now = Date.now();
    const prev = lastPointRef.current;
    let width = strokeWidth;
    if (prev) {
      const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
      if (dist < 1.5) return;
      const dt = Math.max(1, now - prev.time);
      const velocity = dist / dt;
      // Smooth velocity-sensitive taper (faster strokes = slightly thinner)
      width = Math.max(1.2, Math.min(strokeWidth * 1.35, strokeWidth * (1.2 - Math.min(velocity * 0.45, 0.65))));
    }
    activeStrokeRef.current.points.push({ x: pt.x, y: pt.y, width });
    lastPointRef.current = { x: pt.x, y: pt.y, time: now };
    redraw(strokes, activeStrokeRef.current);
  };

  const finishStroke = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    if (activeStrokeRef.current && activeStrokeRef.current.points.length > 0) {
      const finished = activeStrokeRef.current;
      setStrokes((prev) => [...prev, finished]);
    }
    activeStrokeRef.current = null;
    lastPointRef.current = null;
  };

  const activeFont = CURSIVE_STYLES.find((s) => s.id === fontStyle) ?? CURSIVE_STYLES[0];
  const hasContent = mode === "draw" ? strokes.length > 0 : typedName.trim().length > 0;

  const handleDownloadPng = async () => {
    if (!hasContent) return;
    const outCanvas = document.createElement("canvas");
    const scale = 2;

    if (mode === "draw") {
      const bounds = autoTrim ? getTrimmedBounds(strokes) : null;
      const sx = bounds ? bounds.minX : 0;
      const sy = bounds ? bounds.minY : 0;
      const sw = bounds ? Math.max(20, bounds.maxX - bounds.minX) : PAD_WIDTH;
      const sh = bounds ? Math.max(20, bounds.maxY - bounds.minY) : PAD_HEIGHT;
      outCanvas.width = sw * scale;
      outCanvas.height = sh * scale;
      const ctx = outCanvas.getContext("2d")!;
      ctx.scale(scale, scale);
      ctx.translate(-sx, -sy);
      drawStrokesToContext(ctx, strokes);
    } else {
      const measure = document.createElement("canvas").getContext("2d")!;
      const fontSpec = `italic ${typedSize}px ${activeFont.family}`;
      measure.font = fontSpec;
      const textW = Math.ceil(measure.measureText(typedName).width);
      const padX = 28;
      const padY = 24;
      const w = autoTrim ? Math.max(120, textW + padX * 2) : PAD_WIDTH;
      const h = autoTrim ? Math.max(80, Math.round(typedSize * 1.45) + padY * 2) : PAD_HEIGHT;
      outCanvas.width = w * scale;
      outCanvas.height = h * scale;
      const ctx = outCanvas.getContext("2d")!;
      ctx.scale(scale, scale);
      ctx.font = fontSpec;
      ctx.fillStyle = inkColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(typedName, w / 2, h / 2);
    }

    const blob = await canvasToBlob(outCanvas, "image/png", 1);
    await downloadBlob(blob, "zestbench-signature.png");
    toast("Downloaded transparent PNG signature");
  };

  const handleDownloadSvg = () => {
    if (!hasContent) return;
    let svg = "";
    if (mode === "draw") {
      const bounds = autoTrim ? getTrimmedBounds(strokes) : null;
      const minX = bounds ? bounds.minX : 0;
      const minY = bounds ? bounds.minY : 0;
      const w = bounds ? Math.max(20, bounds.maxX - bounds.minX) : PAD_WIDTH;
      const h = bounds ? Math.max(20, bounds.maxY - bounds.minY) : PAD_HEIGHT;

      const paths = strokes
        .map((s) => {
          if (s.points.length === 0) return "";
          if (s.points.length === 1) {
            const p = s.points[0];
            return `<circle cx="${(p.x - minX).toFixed(1)}" cy="${(p.y - minY).toFixed(1)}" r="${(p.width / 2).toFixed(1)}" fill="${s.color}" />`;
          }
          let d = `M ${(s.points[0].x - minX).toFixed(1)} ${(s.points[0].y - minY).toFixed(1)}`;
          for (let i = 1; i < s.points.length; i++) {
            const prev = s.points[i - 1];
            const curr = s.points[i];
            const mx = ((prev.x + curr.x) / 2 - minX).toFixed(1);
            const my = ((prev.y + curr.y) / 2 - minY).toFixed(1);
            d += ` Q ${(prev.x - minX).toFixed(1)} ${(prev.y - minY).toFixed(1)} ${mx} ${my}`;
          }
          const avgW = s.points.reduce((sum, p) => sum + p.width, 0) / s.points.length;
          return `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${avgW.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" />`;
        })
        .join("\n  ");

      svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">\n  ${paths}\n</svg>`;
    } else {
      const w = PAD_WIDTH;
      const h = Math.round(typedSize * 2.2);
      svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="${inkColor}" font-family="${escapeXml(activeFont.family)}" font-style="italic" font-size="${typedSize}">${escapeXml(typedName)}</text>
</svg>`;
    }

    downloadText(svg, "zestbench-signature.svg", "image/svg+xml");
    toast("Downloaded vector SVG signature");
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Digital signature canvas"
          meta="Sign smoothly with mouse, trackpad, or touch — or type a calligraphic signature"
          actions={
            <div className="flex flex-wrap items-center gap-1.5">
              {mode === "draw" ? (
                <>
                  <button
                    type="button"
                    disabled={strokes.length === 0}
                    onClick={() => setStrokes((prev) => prev.slice(0, -1))}
                    className="btn btn-sm"
                  >
                    <Undo2 className="h-3.5 w-3.5" /> Undo
                  </button>
                  <button
                    type="button"
                    disabled={strokes.length === 0}
                    onClick={() => setStrokes([])}
                    className="btn btn-ghost btn-sm"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Clear
                  </button>
                </>
              ) : null}
              <button
                type="button"
                disabled={!hasContent}
                onClick={handleDownloadSvg}
                className="btn btn-sm"
              >
                <Download className="h-3.5 w-3.5" /> SVG
              </button>
              <button
                type="button"
                disabled={!hasContent}
                onClick={handleDownloadPng}
                className="btn btn-primary btn-sm"
              >
                <Download className="h-3.5 w-3.5" /> Transparent PNG
              </button>
            </div>
          }
          footer={
            <PreviewFooter>
              Transparent background · Auto-trim removes extra margins · 100% private
            </PreviewFooter>
          }
        >
          {mode === "draw" ? (
            <div className="relative overflow-hidden rounded-xl border border-line-strong bg-white">
              <canvas
                ref={canvasRef}
                width={PAD_WIDTH}
                height={PAD_HEIGHT}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishStroke}
                onPointerCancel={finishStroke}
                className="h-[260px] w-full cursor-crosshair touch-none sm:h-[300px]"
              />
              {/* Subtle signature baseline */}
              <div className="pointer-events-none absolute inset-x-8 bottom-12 border-b border-dashed border-neutral-300" />
              {strokes.length === 0 ? (
                <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs font-semibold text-neutral-400">
                  Draw your signature here with mouse, stylus, or finger
                </p>
              ) : null}
            </div>
          ) : (
            <div className="space-y-4">
              <input
                type="text"
                value={typedName}
                onChange={(e) => setTypedName(e.target.value)}
                placeholder="Type your full name..."
                className="input text-sm font-semibold"
              />
              <div className="checker flex min-h-[240px] items-center justify-center rounded-xl border border-line p-6">
                <p
                  style={{
                    fontFamily: activeFont.family,
                    fontSize: `${typedSize}px`,
                    color: inkColor,
                  }}
                  className="select-none text-center italic leading-tight"
                >
                  {typedName || "Your Signature"}
                </p>
              </div>
            </div>
          )}
        </PreviewCard>
      }
      controls={
        <ControlCard
          title="Signature controls"
          subtitle="Mode, ink & stroke tuning"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setStrokes([]);
                setInkColor("#111215");
                setStrokeWidth(4);
                setAutoTrim(true);
                setTypedName("Ahmed Ashar");
                setTypedSize(64);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Signature mode">
            <Segmented<SignMode>
              ariaLabel="Signature input mode"
              value={mode}
              onChange={setMode}
              options={[
                { value: "draw", label: "Draw Pad" },
                { value: "type", label: "Type Name" },
              ]}
            />
          </ControlSection>

          <ControlSection title="Ink color">
            <div className="grid grid-cols-4 gap-1.5">
              {INK_PRESETS.map((ink) => (
                <button
                  key={ink.hex}
                  type="button"
                  onClick={() => setInkColor(ink.hex)}
                  title={ink.label}
                  className={cn(
                    "flex items-center justify-center rounded-lg border py-2 transition",
                    inkColor.toLowerCase() === ink.hex
                      ? "border-accent ring-1 ring-accent"
                      : "border-line hover:border-line-strong",
                  )}
                >
                  <span
                    className="h-4 w-4 rounded-full border border-black/15"
                    style={{ backgroundColor: ink.hex }}
                  />
                </button>
              ))}
            </div>
            <ColorField label="Custom ink" value={inkColor} onChange={setInkColor} />
          </ControlSection>

          {mode === "draw" ? (
            <ControlSection title="Pen thickness">
              <Slider
                label="Stroke width"
                value={strokeWidth}
                min={1.5}
                max={10}
                step={0.5}
                unit="px"
                onChange={setStrokeWidth}
              />
            </ControlSection>
          ) : (
            <ControlSection title="Signature font">
              <div className="grid grid-cols-2 gap-1.5">
                {CURSIVE_STYLES.map((style) => (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => setFontStyle(style.id)}
                    className={cn(
                      "rounded-xl border px-2.5 py-2 text-left text-xs font-bold transition",
                      fontStyle === style.id
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-line bg-panel text-ink hover:border-accent",
                    )}
                  >
                    {style.label}
                  </button>
                ))}
              </div>
              <Slider
                label="Font size"
                value={typedSize}
                min={32}
                max={96}
                step={4}
                unit="px"
                onChange={setTypedSize}
              />
            </ControlSection>
          )}

          <ControlSection title="Export options">
            <Toggle
              label="Auto-trim whitespace"
              hint="Crops tightly around signature bounds"
              checked={autoTrim}
              onChange={setAutoTrim}
            />
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Strokes" value={mode === "draw" ? strokes.length : "Typed"} />
              <MiniStat label="Background" value="Transparent" />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
