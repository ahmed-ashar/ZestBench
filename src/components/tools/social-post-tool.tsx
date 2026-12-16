"use client";

import { Copy, Download, Image as ImageIcon, Layers, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ColorField,
  NumberField,
  Segmented,
  SelectField,
  Slider,
  Tabs,
  Toggle,
  useToast,
} from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { canvasToBlob, copyBlobToClipboard, createCanvas, downloadBlob, drawCover, loadImageFromFile } from "@/lib/image";
import { clamp, hexWithAlpha } from "@/lib/utils";

type PostTab = "size" | "content" | "background" | "extras";
type BgType = "solid" | "gradient" | "image" | "pattern";
type PatternType = "dots" | "grid" | "diagonal" | "rings";
type TextLine = {
  id: string;
  text: string;
  font: string;
  weight: number;
  size: number;
  tracking: number;
  lineHeight: number;
  color: string;
  gradient: boolean;
  colorA: string;
  colorB: string;
  align: "left" | "center" | "right";
  x: number;
  y: number;
  shadow: boolean;
};

const fonts = [
  { value: "\"Manrope\", sans-serif", label: "Manrope" },
  { value: "\"Instrument Serif\", Georgia, serif", label: "Instrument Serif" },
  { value: "\"JetBrains Mono\", monospace", label: "JetBrains Mono" },
  { value: "Georgia, serif", label: "Georgia" },
  { value: "\"Arial Black\", Impact, sans-serif", label: "Arial Black" },
  { value: "\"Trebuchet MS\", sans-serif", label: "Trebuchet" },
];

const presets = [
  { label: "Instagram portrait", width: 1080, height: 1350 },
  { label: "Instagram square", width: 1080, height: 1080 },
  { label: "Instagram story", width: 1080, height: 1920 },
  { label: "X post", width: 1600, height: 900 },
  { label: "X banner", width: 1500, height: 500 },
  { label: "LinkedIn portrait", width: 1080, height: 1350 },
  { label: "LinkedIn landscape", width: 1200, height: 627 },
  { label: "Facebook post", width: 1200, height: 630 },
  { label: "YouTube thumbnail", width: 1280, height: 720 },
  { label: "Pinterest pin", width: 1000, height: 1500 },
  { label: "Open Graph", width: 1200, height: 630 },
  { label: "Full HD", width: 1920, height: 1080 },
  { label: "Custom", width: 0, height: 0 },
];

const lineDefaults = (index = 0): TextLine => ({
  id: `line-${Date.now()}-${index}`,
  text: index === 0 ? "Design once." : "Ship everywhere.",
  font: fonts[0].value,
  weight: 800,
  size: index === 0 ? 94 : 54,
  tracking: -2,
  lineHeight: 1.03,
  color: "#ffffff",
  gradient: index === 0,
  colorA: index === 0 ? "#ffffff" : "#d9f24b",
  colorB: index === 0 ? "#d9f24b" : "#ffffff",
  align: "center",
  x: 50,
  y: index === 0 ? 49 : 60,
  shadow: false,
});

const initialLines: TextLine[] = [lineDefaults(0), lineDefaults(1)];

type HitBox = { id: string; kind: "line" | "image"; x0: number; y0: number; x1: number; y1: number };
type DragState = {
  id: string;
  kind: "line" | "image";
  startX: number;
  startY: number;
  baseX: number;
  baseY: number;
};

export function SocialPostTool() {
  const toast = useToast();
  const [tab, setTab] = useState<PostTab>("size");
  const [width, setWidth] = useState(1080);
  const [height, setHeight] = useState(1080);
  const [activePreset, setActivePreset] = useState("Instagram square");
  const [bgType, setBgType] = useState<BgType>("gradient");
  const [bgA, setBgA] = useState("#241a5c");
  const [bgB, setBgB] = useState("#ff6a3d");
  const [bgAngle, setBgAngle] = useState(135);
  const [bgColor, setBgColor] = useState("#15140f");
  const [pattern, setPattern] = useState<PatternType>("dots");
  const [patternColor, setPatternColor] = useState("#ffffff");
  const [patternOpacity, setPatternOpacity] = useState(14);
  const [patternScale, setPatternScale] = useState(100);
  const [scrim, setScrim] = useState(0);
  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);
  const [lines, setLines] = useState<TextLine[]>(initialLines);
  const [selectedId, setSelectedId] = useState(initialLines[0].id);
  const [headerOn, setHeaderOn] = useState(false);
  const [headerText, setHeaderText] = useState("ZESTBENCH");
  const [headerBg, setHeaderBg] = useState("#15140f");
  const [headerColor, setHeaderColor] = useState("#ffffff");
  const [headerHeight, setHeaderHeight] = useState(64);
  const [footerOn, setFooterOn] = useState(true);
  const [footerText, setFooterText] = useState("zestbench.vercel.app");
  const [footerBg, setFooterBg] = useState("#15140f");
  const [footerColor, setFooterColor] = useState("#ffffff");
  const [footerHeight, setFooterHeight] = useState(54);
  const [fgImage, setFgImage] = useState<HTMLImageElement | null>(null);
  const [fgX, setFgX] = useState(72);
  const [fgY, setFgY] = useState(54);
  const [fgScale, setFgScale] = useState(60);
  const [fgRotate, setFgRotate] = useState(0);
  const [fgOpacity, setFgOpacity] = useState(100);
  const [exportScale, setExportScale] = useState(2);
  const [format, setFormat] = useState("png");
  const [quality, setQuality] = useState(92);
  const [exporting, setExporting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [bgInputKey, setBgInputKey] = useState(0);
  const [fgInputKey, setFgInputKey] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hitBoxes = useRef<HitBox[]>([]);
  const dragRef = useRef<DragState | null>(null);

  const activeLine = lines.find((line) => line.id === selectedId) ?? lines[0];
  const activeIndex = lines.findIndex((line) => line.id === activeLine?.id);

  const updateLine = (patch: Partial<TextLine>) => {
    setLines((current) => current.map((line) => (line.id === selectedId ? { ...line, ...patch } : line)));
  };

  const addLine = () => {
    if (lines.length >= 6) return;
    const next = lineDefaults(lines.length);
    next.text = "Add your message";
    next.size = 40;
    next.gradient = false;
    next.colorA = "#ffffff";
    next.y = clamp(20 + lines.length * 12, 12, 84);
    setLines((current) => [...current, next]);
    setSelectedId(next.id);
  };

  const removeLine = (id: string) => {
    if (lines.length <= 1) return;
    setLines((current) => current.filter((line) => line.id !== id));
    if (selectedId === id) {
      setSelectedId(lines.find((line) => line.id !== id)?.id ?? "");
    }
  };

  const drawPattern = (
    context: CanvasRenderingContext2D,
    w: number,
    h: number,
    scale: number,
  ) => {
    const step = Math.max(10, 42 * scale * (patternScale / 100));
    context.save();
    context.strokeStyle = hexWithAlpha(patternColor, patternOpacity / 100);
    context.fillStyle = hexWithAlpha(patternColor, patternOpacity / 100);
    context.lineWidth = Math.max(1, 1.2 * scale);
    if (pattern === "dots") {
      for (let y = step / 2; y < h; y += step) {
        for (let x = step / 2; x < w; x += step) {
          context.beginPath();
          context.arc(x, y, Math.max(1, 1.8 * scale), 0, Math.PI * 2);
          context.fill();
        }
      }
    } else if (pattern === "grid") {
      for (let x = 0; x < w; x += step) {
        context.beginPath();
        context.moveTo(x, 0);
        context.lineTo(x, h);
        context.stroke();
      }
      for (let y = 0; y < h; y += step) {
        context.beginPath();
        context.moveTo(0, y);
        context.lineTo(w, y);
        context.stroke();
      }
    } else if (pattern === "diagonal") {
      for (let x = -h; x < w + h; x += step) {
        context.beginPath();
        context.moveTo(x, 0);
        context.lineTo(x + h, h);
        context.stroke();
      }
    } else {
      const cx = w / 2;
      const cy = h / 2;
      const max = Math.hypot(w, h);
      for (let radius = step; radius < max; radius += step) {
        context.beginPath();
        context.arc(cx, cy, radius, 0, Math.PI * 2);
        context.stroke();
      }
    }
    context.restore();
  };

  const wrapText = (
    context: CanvasRenderingContext2D,
    text: string,
    maxWidth: number,
  ): string[] => {
    const result: string[] = [];
    for (const paragraph of text.split("\n")) {
      if (!paragraph.trim()) {
        result.push("");
        continue;
      }
      const words = paragraph.split(/\s+/);
      let line = "";
      for (const word of words) {
        const candidate = line ? `${line} ${word}` : word;
        if (context.measureText(candidate).width > maxWidth && line) {
          result.push(line);
          line = word;
        } else {
          line = candidate;
        }
      }
      if (line) result.push(line);
    }
    return result;
  };

  const paint = useCallback(
    (
      context: CanvasRenderingContext2D,
      w: number,
      h: number,
      scale: number,
      guides: boolean,
    ) => {
      context.clearRect(0, 0, w, h);
      if (bgType === "image" && bgImage) {
        drawCover(context, bgImage, 0, 0, w, h);
      } else if (bgType === "gradient") {
        const radians = ((bgAngle - 90) * Math.PI) / 180;
        const length = Math.abs(w * Math.cos(radians)) + Math.abs(h * Math.sin(radians));
        const dx = (Math.cos(radians) * length) / 2;
        const dy = (Math.sin(radians) * length) / 2;
        const gradient = context.createLinearGradient(w / 2 - dx, h / 2 - dy, w / 2 + dx, h / 2 + dy);
        gradient.addColorStop(0, bgA);
        gradient.addColorStop(1, bgB);
        context.fillStyle = gradient;
        context.fillRect(0, 0, w, h);
      } else {
        context.fillStyle = bgColor;
        context.fillRect(0, 0, w, h);
      }
      if (bgType === "pattern") {
        drawPattern(context, w, h, scale);
      }
      if (scrim > 0) {
        context.fillStyle = `rgba(0,0,0,${scrim / 100})`;
        context.fillRect(0, 0, w, h);
      }

      const boxes: HitBox[] = [];

      if (fgImage) {
        const fit = Math.min((w * 0.82) / fgImage.width, (h * 0.82) / fgImage.height);
        const dw = fgImage.width * fit * (fgScale / 100);
        const dh = fgImage.height * fit * (fgScale / 100);
        const cx = (fgX / 100) * w;
        const cy = (fgY / 100) * h;
        context.save();
        context.globalAlpha = fgOpacity / 100;
        context.translate(cx, cy);
        context.rotate((fgRotate * Math.PI) / 180);
        context.shadowColor = "rgba(0,0,0,.35)";
        context.shadowBlur = 36 * scale;
        context.shadowOffsetY = 18 * scale;
        context.drawImage(fgImage, -dw / 2, -dh / 2, dw, dh);
        context.restore();
        boxes.push({
          id: "fg-image",
          kind: "image",
          x0: (cx - dw / 2) / w,
          y0: (cy - dh / 2) / h,
          x1: (cx + dw / 2) / w,
          y1: (cy + dh / 2) / h,
        });
      }

      for (const line of lines) {
        if (!line.text.trim()) continue;
        const fontSize = line.size * scale;
        context.save();
        context.font = `${line.weight} ${fontSize}px ${line.font}`;
        (context as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${line.tracking * scale}px`;
        const wrapped = wrapText(context, line.text, w * 0.88);
        const lineHeight = fontSize * line.lineHeight;
        const widths = wrapped.map((row) => context.measureText(row).width);
        const blockWidth = Math.max(...widths, fontSize * 0.4);
        const blockHeight = wrapped.length * lineHeight;
        const anchorX = (line.x / 100) * w;
        const top = (line.y / 100) * h - blockHeight / 2;
        const left =
          line.align === "center" ? anchorX - blockWidth / 2 : line.align === "right" ? anchorX - blockWidth : anchorX;
        context.textAlign = line.align;
        context.textBaseline = "top";
        if (line.gradient) {
          const fill = context.createLinearGradient(left, top, left + blockWidth, top + blockHeight);
          fill.addColorStop(0, line.colorA);
          fill.addColorStop(1, line.colorB);
          context.fillStyle = fill;
        } else {
          context.fillStyle = line.color;
        }
        if (line.shadow) {
          context.shadowColor = "rgba(0,0,0,.45)";
          context.shadowBlur = fontSize * 0.24;
          context.shadowOffsetY = fontSize * 0.08;
        }
        wrapped.forEach((row, index) => {
          context.fillText(row, anchorX, top + index * lineHeight);
        });
        boxes.push({
          id: line.id,
          kind: "line",
          x0: (left - 12 * scale) / w,
          y0: (top - 8 * scale) / h,
          x1: (left + blockWidth + 12 * scale) / w,
          y1: (top + blockHeight + 8 * scale) / h,
        });
        if (guides && line.id === selectedId) {
          context.shadowColor = "transparent";
          context.strokeStyle = "#8f86ff";
          context.lineWidth = Math.max(1.5, 2 * scale);
          context.setLineDash([7 * scale, 5 * scale]);
          context.strokeRect(left - 12 * scale, top - 8 * scale, blockWidth + 24 * scale, blockHeight + 16 * scale);
        }
        context.restore();
      }

      const headerPx = headerHeight * scale;
      const footerPx = footerHeight * scale;
      if (headerOn) {
        context.save();
        context.fillStyle = headerBg;
        context.fillRect(0, 0, w, headerPx);
        context.fillStyle = headerColor;
        context.font = `700 ${Math.max(10, headerPx * 0.36)}px ${fonts[0].value}`;
        (context as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${2 * scale}px`;
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText(headerText, w / 2, headerPx / 2);
        context.restore();
      }
      if (footerOn) {
        context.save();
        context.fillStyle = footerBg;
        context.fillRect(0, h - footerPx, w, footerPx);
        context.fillStyle = footerColor;
        context.font = `600 ${Math.max(10, footerPx * 0.32)}px ${fonts[0].value}`;
        (context as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${1.6 * scale}px`;
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText(footerText, w / 2, h - footerPx / 2);
        context.restore();
      }

      if (guides) {
        hitBoxes.current = boxes;
      }
    },
    [
      bgA,
      bgAngle,
      bgB,
      bgColor,
      bgImage,
      bgType,
      fgImage,
      fgOpacity,
      fgRotate,
      fgScale,
      fgX,
      fgY,
      footerBg,
      footerColor,
      footerHeight,
      footerOn,
      footerText,
      headerBg,
      headerColor,
      headerHeight,
      headerOn,
      headerText,
      lines,
      pattern,
      patternColor,
      patternOpacity,
      patternScale,
      scrim,
      selectedId,
    ],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return;
    paint(context, width, height, 1, true);
    if (document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        const next = canvas.getContext("2d");
        if (next) paint(next, width, height, 1, true);
      });
    }
  }, [paint, width, height]);

  const pointFromEvent = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
    };
  };

  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const point = pointFromEvent(event);
    const box = [...hitBoxes.current].reverse().find(
      (item) =>
        point.x >= item.x0 &&
        point.x <= item.x1 &&
        point.y >= item.y0 &&
        point.y <= item.y1,
    );
    if (!box) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
    if (box.kind === "line") {
      const line = lines.find((item) => item.id === box.id);
      if (!line) return;
      setSelectedId(line.id);
      dragRef.current = {
        id: line.id,
        kind: "line",
        startX: point.x,
        startY: point.y,
        baseX: line.x,
        baseY: line.y,
      };
    } else {
      dragRef.current = {
        id: "fg-image",
        kind: "image",
        startX: point.x,
        startY: point.y,
        baseX: fgX,
        baseY: fgY,
      };
    }
  };

  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const point = pointFromEvent(event);
    const dx = (point.x - drag.startX) * 100;
    const dy = (point.y - drag.startY) * 100;
    if (drag.kind === "line") {
      setLines((current) =>
        current.map((line) =>
          line.id === drag.id
            ? {
                ...line,
                x: Math.round(clamp(drag.baseX + dx, 6, 94)),
                y: Math.round(clamp(drag.baseY + dy, 6, 94)),
              }
            : line,
        ),
      );
    } else {
      setFgX(Math.round(clamp(drag.baseX + dx, 5, 95)));
      setFgY(Math.round(clamp(drag.baseY + dy, 5, 95)));
    }
  };

  const endDrag = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragRef.current = null;
    setDragging(false);
  };

  const exportPost = async (copy = false) => {
    if (exporting) return;
    const pngScale = copy ? 1 : format === "pdf" ? 2 : exportScale;
    const exportWidth = Math.round(width * pngScale);
    const exportHeight = Math.round(height * pngScale);
    if (exportWidth > 7000 || exportHeight > 7000) {
      toast("That export is too large — lower the scale.");
      return;
    }
    setExporting(true);
    try {
      const canvas = createCanvas(exportWidth, exportHeight);
      const context = canvas.getContext("2d");
      if (!context) return;
      paint(context, exportWidth, exportHeight, pngScale, false);

      if (copy) {
        const blob = await canvasToBlob(canvas, "image/png", 1);
        const ok = await copyBlobToClipboard(blob);
        toast(ok ? "Post copied to clipboard" : "Clipboard is unavailable");
        return;
      }

      if (format === "pdf") {
        const { jsPDF } = await import("jspdf");
        const pdf = new jsPDF({
          orientation: width >= height ? "landscape" : "portrait",
          unit: "px",
          format: [width, height],
          hotfixes: ["px_scaling"],
        });
        pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, width, height);
        pdf.save("social-post.pdf");
        toast("PDF downloaded");
        return;
      }

      const mime = format === "jpg" ? "image/jpeg" : format === "webp" ? "image/webp" : "image/png";
      const blob = await canvasToBlob(canvas, mime, quality / 100);
      await downloadBlob(blob, `social-post-${width}x${height}.${format === "jpg" ? "jpg" : format}`);
      toast("Post downloaded");
    } finally {
      setExporting(false);
    }
  };

  const pickBgImage = async (file?: File) => {
    if (!file) return;
    try {
      setBgImage(await loadImageFromFile(file));
      setBgType("image");
    } catch {
      toast("That image could not be loaded.");
    }
  };

  const pickFgImage = async (file?: File) => {
    if (!file) return;
    try {
      setFgImage(await loadImageFromFile(file));
    } catch {
      toast("That image could not be loaded.");
    }
  };

  const reset = () => {
    setWidth(1080);
    setHeight(1080);
    setActivePreset("Instagram square");
    setBgType("gradient");
    setBgA("#241a5c");
    setBgB("#ff6a3d");
    setBgAngle(135);
    setBgColor("#15140f");
    setPattern("dots");
    setPatternOpacity(14);
    setScrim(0);
    setBgImage(null);
    const resetLines = initialLines.map((line) => ({
      ...line,
      id: `${line.id}-reset-${Math.random().toString(36).slice(2, 5)}`,
    }));
    setLines(resetLines);
    setSelectedId(resetLines[0].id);
    setHeaderOn(false);
    setFooterOn(true);
    setFooterText("zestbench.vercel.app");
    setFgImage(null);
    setFgX(72);
    setFgY(54);
    setFgScale(60);
    setFgRotate(0);
    setFgOpacity(100);
    setExportScale(2);
    setFormat("png");
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Post canvas"
          meta={`${width} × ${height}px · ${lines.length} text block${lines.length > 1 ? "s" : ""} · drag to position`}
          actions={
            <>
              <button type="button" className="btn btn-sm" onClick={() => void exportPost(true)} disabled={exporting}>
                <Copy className="h-3.5 w-3.5" /> Copy
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => void exportPost()} disabled={exporting}>
                <Download className="h-3.5 w-3.5" /> {exporting ? "Rendering…" : "Download"}
              </button>
            </>
          }
          footer={<PreviewFooter>Drag text and images directly on the canvas. All rendering is local.</PreviewFooter>}
        >
          <div className={`flex min-h-[340px] items-center justify-center overflow-hidden rounded-xl border border-line p-2 sm:p-4 ${dragging ? "bg-accent-soft" : "dot-grid"}`}>
            <canvas
              ref={canvasRef}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              className={`max-h-[560px] w-auto max-w-full touch-none rounded-md shadow-lg ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
              aria-label="Social post preview"
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ["Canvas", `${width} × ${height}`],
              ["Export", `${Math.round(width * exportScale)} × ${Math.round(height * exportScale)}`],
              ["Format", format.toUpperCase()],
              ["Scale", `${exportScale}×`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg border border-line bg-panel px-2.5 py-2">
                <p className="text-[8.5px] font-bold uppercase tracking-wider text-muted">{label}</p>
                <p className="mt-0.5 font-mono text-[10.5px] font-bold">{value}</p>
              </div>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-muted">Text blocks</span>
            {lines.map((line, index) => (
              <button
                key={line.id}
                type="button"
                onClick={() => {
                  setSelectedId(line.id);
                  setTab("content");
                }}
                className={`chip ${line.id === selectedId ? "chip-accent" : ""}`}
              >
                {index + 1}. {line.text.split("\n")[0].slice(0, 18) || "Empty"}
              </button>
            ))}
            <button type="button" className="icon-btn h-7 w-7" onClick={addLine} disabled={lines.length >= 6} aria-label="Add text block">
              <Plus className="h-3 w-3" />
            </button>
          </div>
        </PreviewCard>
      }
      controls={
        <ControlCard title="Post settings" subtitle="Prompt. Drag. Export.">
          <div className="p-3 pb-0">
            <Tabs
              tabs={[
                { value: "size", label: "Size" },
                { value: "content", label: "Content" },
                { value: "background", label: "Backdrop" },
                { value: "extras", label: "Extras" },
              ]}
              value={tab}
              onChange={setTab}
            />
          </div>

          {tab === "size" ? (
            <>
              <ControlSection title="Preset sizes">
                <div className="grid grid-cols-2 gap-1.5">
                  {presets.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      className={`rounded-lg border px-2 py-1.5 text-left text-[10px] font-semibold transition-colors ${
                        activePreset === preset.label
                          ? "border-accent bg-accent-soft text-ink"
                          : "border-line bg-panel-2 text-muted hover:border-line-strong hover:text-ink"
                      }`}
                      onClick={() => {
                        setActivePreset(preset.label);
                        if (preset.width) {
                          setWidth(preset.width);
                          setHeight(preset.height);
                        }
                      }}
                    >
                      <span className="block truncate">{preset.label}</span>
                      {preset.width ? (
                        <span className="mt-0.5 block font-mono text-[8.5px] opacity-70">
                          {preset.width} × {preset.height}
                        </span>
                      ) : null}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <NumberField label="Width" value={width} min={200} max={4000} unit="px" onChange={(value) => { setWidth(value); setActivePreset("Custom"); }} />
                  <NumberField label="Height" value={height} min={200} max={4000} unit="px" onChange={(value) => { setHeight(value); setActivePreset("Custom"); }} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      setWidth(height);
                      setHeight(width);
                      setActivePreset("Custom");
                    }}
                  >
                    <Layers className="h-3.5 w-3.5" /> Swap
                  </button>
                  <button type="button" className="btn btn-sm" onClick={reset}>
                    <RotateCcw className="h-3.5 w-3.5" /> Reset all
                  </button>
                </div>
              </ControlSection>
              <ControlSection title="Export">
                <Segmented
                  value={String(exportScale)}
                  onChange={(value) => setExportScale(Number(value))}
                  options={[
                    { value: "1", label: "1×" },
                    { value: "2", label: "2×" },
                    { value: "3", label: "3×" },
                  ]}
                  ariaLabel="Export scale"
                />
                <SelectField
                  label="Format"
                  value={format}
                  onChange={setFormat}
                  options={[
                    { value: "png", label: "PNG — lossless" },
                    { value: "jpg", label: "JPG — small" },
                    { value: "webp", label: "WebP — modern" },
                    { value: "pdf", label: "PDF — print" },
                  ]}
                />
                {format !== "png" && format !== "pdf" ? (
                  <Slider label="Quality" value={quality} min={30} max={100} unit="%" onChange={setQuality} />
                ) : null}
                <p className="text-[10.5px] text-muted">
                  Output: {Math.round(width * exportScale)} × {Math.round(height * exportScale)} px
                </p>
                <button type="button" className="btn btn-primary w-full" onClick={() => void exportPost()} disabled={exporting}>
                  <Download className="h-4 w-4" /> {exporting ? "Rendering…" : "Download post"}
                </button>
              </ControlSection>
            </>
          ) : null}

          {tab === "content" ? (
            <>
              <ControlSection
                title="Text block"
                action={
                  <div className="flex gap-1">
                    <button type="button" className="icon-btn h-7 w-7" onClick={addLine} disabled={lines.length >= 6} aria-label="Add text block">
                      <Plus className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      className="icon-btn h-7 w-7 hover:!border-red-400 hover:!text-red-500"
                      onClick={() => activeLine && removeLine(activeLine.id)}
                      disabled={lines.length <= 1}
                      aria-label="Remove text block"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                }
              >
                <div className="flex flex-wrap gap-1.5">
                  {lines.map((line, index) => (
                    <button
                      key={line.id}
                      type="button"
                      onClick={() => setSelectedId(line.id)}
                      className={`chip ${line.id === selectedId ? "chip-accent" : ""}`}
                    >
                      Block {index + 1}
                    </button>
                  ))}
                </div>
                {activeLine ? (
                  <>
                    <label className="space-y-1.5">
                      <span className="field-label">Text</span>
                      <textarea
                        className="input min-h-[82px] resize-y"
                        value={activeLine.text}
                        onChange={(event) => updateLine({ text: event.target.value })}
                        rows={3}
                      />
                    </label>
                    <SelectField label="Font" value={activeLine.font} onChange={(font) => updateLine({ font })} options={fonts} />
                    <div className="grid grid-cols-2 gap-2">
                      <SelectField
                        label="Weight"
                        value={String(activeLine.weight)}
                        onChange={(value) => updateLine({ weight: Number(value) })}
                        options={[300, 400, 500, 600, 700, 800, 900].map((value) => ({ value: String(value), label: String(value) }))}
                      />
                      <Segmented
                        value={activeLine.align}
                        onChange={(align) => updateLine({ align })}
                        options={[
                          { value: "left", label: "L" },
                          { value: "center", label: "C" },
                          { value: "right", label: "R" },
                        ]}
                        ariaLabel="Text alignment"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Slider label="Size" value={activeLine.size} min={14} max={190} unit="px" onChange={(size) => updateLine({ size })} compact />
                      <Slider label="Line height" value={activeLine.lineHeight} min={0.85} max={1.8} step={0.02} onChange={(lineHeight) => updateLine({ lineHeight })} compact />
                    </div>
                    <Slider label="Letter spacing" value={activeLine.tracking} min={-10} max={30} unit="px" onChange={(tracking) => updateLine({ tracking })} />
                    <div className="grid grid-cols-2 gap-2">
                      <Slider label="X position" value={activeLine.x} min={0} max={100} unit="%" onChange={(x) => updateLine({ x })} compact />
                      <Slider label="Y position" value={activeLine.y} min={0} max={100} unit="%" onChange={(y) => updateLine({ y })} compact />
                    </div>
                    <Toggle label="Gradient fill" checked={activeLine.gradient} onChange={(gradient) => updateLine({ gradient })} />
                    <div className="grid grid-cols-2 gap-2">
                      <ColorField label={activeLine.gradient ? "Color one" : "Text color"} value={activeLine.colorA} onChange={(colorA) => updateLine({ colorA, color: colorA })} />
                      {activeLine.gradient ? <ColorField label="Color two" value={activeLine.colorB} onChange={(colorB) => updateLine({ colorB })} /> : null}
                    </div>
                    <Toggle label="Soft text shadow" checked={activeLine.shadow} onChange={(shadow) => updateLine({ shadow })} />
                  </>
                ) : null}
              </ControlSection>
            </>
          ) : null}

          {tab === "background" ? (
            <>
              <ControlSection title="Backdrop">
                <Segmented
                  value={bgType}
                  onChange={setBgType}
                  options={[
                    { value: "gradient", label: "Gradient" },
                    { value: "solid", label: "Solid" },
                    { value: "pattern", label: "Pattern" },
                    { value: "image", label: "Image" },
                  ]}
                  ariaLabel="Background type"
                />
                {bgType === "gradient" ? (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <ColorField label="Color one" value={bgA} onChange={setBgA} />
                      <ColorField label="Color two" value={bgB} onChange={setBgB} />
                    </div>
                    <Slider label="Angle" value={bgAngle} min={0} max={360} unit="°" onChange={setBgAngle} />
                    <div className="grid grid-cols-5 gap-1.5">
                      {[
                        ["#241a5c", "#ff6a3d"],
                        ["#0f172a", "#0ea5e9"],
                        ["#3f0d1e", "#f43f5e"],
                        ["#042f2e", "#a3e635"],
                        ["#1c1917", "#78716c"],
                      ].map(([a, b]) => (
                        <button
                          key={a + b}
                          type="button"
                          className="h-8 rounded-md border border-line"
                          style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}
                          onClick={() => {
                            setBgA(a);
                            setBgB(b);
                          }}
                          aria-label="Gradient preset"
                        />
                      ))}
                    </div>
                  </>
                ) : null}
                {bgType === "solid" ? <ColorField label="Background color" value={bgColor} onChange={setBgColor} /> : null}
                {bgType === "pattern" ? (
                  <>
                    <ColorField label="Base color" value={bgColor} onChange={setBgColor} />
                    <SelectField
                      label="Pattern"
                      value={pattern}
                      onChange={(value) => setPattern(value as PatternType)}
                      options={[
                        { value: "dots", label: "Dots" },
                        { value: "grid", label: "Grid" },
                        { value: "diagonal", label: "Diagonal lines" },
                        { value: "rings", label: "Rings" },
                      ]}
                    />
                    <ColorField label="Pattern color" value={patternColor} onChange={setPatternColor} />
                    <Slider label="Pattern opacity" value={patternOpacity} min={0} max={60} unit="%" onChange={setPatternOpacity} />
                    <Slider label="Pattern scale" value={patternScale} min={30} max={220} unit="%" onChange={setPatternScale} />
                  </>
                ) : null}
                {bgType === "image" ? (
                  <>
                    {bgImage ? (
                      <div className="flex items-center gap-3 rounded-xl border border-line bg-panel-2 p-2.5">
                        <span className="h-11 w-11 overflow-hidden rounded-lg border border-line bg-checker">
                          <canvas className="hidden" />
                          <span className="block h-full w-full" style={{ backgroundImage: `url(${bgImage.src})`, backgroundSize: "cover", backgroundPosition: "center" }} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-bold">Backdrop image</p>
                          <p className="text-[9.5px] text-muted">Cropped to fill the canvas</p>
                        </div>
                        <button type="button" className="btn btn-sm" onClick={() => setBgImage(null)}>
                          Remove
                        </button>
                      </div>
                    ) : (
                      <label className="uploader cursor-pointer !px-3 !py-6">
                        <ImageIcon className="h-5 w-5" />
                        <span className="text-[11px] font-bold">Upload a background</span>
                        <span className="text-[9.5px] text-muted">PNG, JPG, WebP</span>
                        <input
                          key={bgInputKey}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(event) => {
                            void pickBgImage(event.target.files?.[0]);
                            setBgInputKey((key) => key + 1);
                          }}
                        />
                      </label>
                    )}
                  </>
                ) : null}
                <Slider label="Dark overlay" value={scrim} min={0} max={80} unit="%" onChange={setScrim} hint="Keeps text readable over photos" />
              </ControlSection>
            </>
          ) : null}

          {tab === "extras" ? (
            <>
              <ControlSection title="Header bar">
                <Toggle label="Show header" checked={headerOn} onChange={setHeaderOn} />
                {headerOn ? (
                  <>
                    <label className="space-y-1.5">
                      <span className="field-label">Header text</span>
                      <input className="input" value={headerText} onChange={(event) => setHeaderText(event.target.value)} />
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <ColorField label="Bar color" value={headerBg} onChange={setHeaderBg} />
                      <ColorField label="Text color" value={headerColor} onChange={setHeaderColor} />
                    </div>
                    <Slider label="Bar height" value={headerHeight} min={36} max={140} unit="px" onChange={setHeaderHeight} />
                  </>
                ) : null}
              </ControlSection>

              <ControlSection title="Footer bar">
                <Toggle label="Show footer" checked={footerOn} onChange={setFooterOn} />
                {footerOn ? (
                  <>
                    <label className="space-y-1.5">
                      <span className="field-label">Footer text</span>
                      <input className="input" value={footerText} onChange={(event) => setFooterText(event.target.value)} />
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <ColorField label="Bar color" value={footerBg} onChange={setFooterBg} />
                      <ColorField label="Text color" value={footerColor} onChange={setFooterColor} />
                    </div>
                    <Slider label="Bar height" value={footerHeight} min={32} max={120} unit="px" onChange={setFooterHeight} />
                  </>
                ) : null}
              </ControlSection>

              <ControlSection title="Foreground image">
                {fgImage ? (
                  <>
                    <div className="flex items-center gap-2 rounded-xl border border-line bg-panel-2 p-2.5">
                      <span className="h-10 w-10 overflow-hidden rounded-lg border border-line">
                        <span className="block h-full w-full" style={{ backgroundImage: `url(${fgImage.src})`, backgroundSize: "cover", backgroundPosition: "center" }} />
                      </span>
                      <span className="flex-1 text-[11px] font-bold">Image layer</span>
                      <button type="button" className="icon-btn h-7 w-7 hover:!border-red-400 hover:!text-red-500" onClick={() => setFgImage(null)} aria-label="Remove image">
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Slider label="X" value={fgX} min={0} max={100} unit="%" onChange={setFgX} compact />
                      <Slider label="Y" value={fgY} min={0} max={100} unit="%" onChange={setFgY} compact />
                    </div>
                    <Slider label="Scale" value={fgScale} min={10} max={150} unit="%" onChange={setFgScale} />
                    <Slider label="Rotation" value={fgRotate} min={-180} max={180} unit="°" onChange={setFgRotate} />
                    <Slider label="Opacity" value={fgOpacity} min={5} max={100} unit="%" onChange={setFgOpacity} />
                  </>
                ) : (
                  <label className="uploader cursor-pointer !px-3 !py-7">
                    <ImageIcon className="h-5 w-5" />
                    <span className="text-[11px] font-bold">Upload an image or logo</span>
                    <span className="text-[9.5px] text-muted">It sits above the backdrop, below text</span>
                    <input
                      key={fgInputKey}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(event) => {
                        void pickFgImage(event.target.files?.[0]);
                        setFgInputKey((key) => key + 1);
                      }}
                    />
                  </label>
                )}
              </ControlSection>

              <ControlSection title="Export">
                <Segmented
                  value={String(exportScale)}
                  onChange={(value) => setExportScale(Number(value))}
                  options={[
                    { value: "1", label: "1×" },
                    { value: "2", label: "2×" },
                    { value: "3", label: "3×" },
                  ]}
                  ariaLabel="Export scale"
                />
                <SelectField
                  label="Format"
                  value={format}
                  onChange={setFormat}
                  options={[
                    { value: "png", label: "PNG" },
                    { value: "jpg", label: "JPG" },
                    { value: "webp", label: "WebP" },
                    { value: "pdf", label: "PDF" },
                  ]}
                />
                {format !== "png" && format !== "pdf" ? (
                  <Slider label="Quality" value={quality} min={30} max={100} unit="%" onChange={setQuality} />
                ) : null}
                <button type="button" className="btn btn-primary w-full" onClick={() => void exportPost()} disabled={exporting}>
                  <Download className="h-4 w-4" /> Download post
                </button>
              </ControlSection>
            </>
          ) : null}
        </ControlCard>
      }
    />
  );
}
