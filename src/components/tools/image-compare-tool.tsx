"use client";

import { Download, RotateCcw, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Segmented, Slider, useToast } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { canvasToBlob, downloadBlob } from "@/lib/image";

type SplitDir = "horizontal" | "vertical";

function makeDemoSvg(variant: "before" | "after"): string {
  const svg =
    variant === "before"
      ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 540"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3f3f46"/><stop offset="100%" stop-color="#18181b"/></linearGradient></defs><rect width="900" height="540" fill="url(#g)"/><rect x="70" y="90" width="760" height="360" rx="24" fill="#27272a" stroke="#52525b" stroke-width="3"/><text x="115" y="185" fill="#d4d4d8" font-family="sans-serif" font-size="38" font-weight="700">Original UI (Before)</text><rect x="115" y="230" width="210" height="150" rx="14" fill="#3f3f46"/><rect x="345" y="230" width="210" height="150" rx="14" fill="#3f3f46"/><rect x="575" y="230" width="210" height="150" rx="14" fill="#3f3f46"/></svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 540"><defs><linearGradient id="g2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ea580c"/><stop offset="100%" stop-color="#f59e0b"/></linearGradient></defs><rect width="900" height="540" fill="url(#g2)"/><rect x="70" y="90" width="760" height="360" rx="24" fill="#111215" stroke="#fb923c" stroke-width="3"/><text x="115" y="185" fill="#ffffff" font-family="sans-serif" font-size="38" font-weight="800">Polished Redesign (After)</text><rect x="115" y="230" width="210" height="150" rx="14" fill="#ea580c"/><rect x="345" y="230" width="210" height="150" rx="14" fill="#1e293b" stroke="#f97316" stroke-width="2"/><rect x="575" y="230" width="210" height="150" rx="14" fill="#1e293b" stroke="#fbbf24" stroke-width="2"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const DEMO_BEFORE = makeDemoSvg("before");
const DEMO_AFTER = makeDemoSvg("after");

export function ImageCompareTool() {
  const toast = useToast();
  const stageRef = useRef<HTMLDivElement>(null);

  const [beforeUrl, setBeforeUrl] = useState(DEMO_BEFORE);
  const [afterUrl, setAfterUrl] = useState(DEMO_AFTER);
  const [beforeLabel, setBeforeLabel] = useState("Before");
  const [afterLabel, setAfterLabel] = useState("After");
  const [split, setSplit] = useState(50);
  const [direction, setDirection] = useState<SplitDir>("horizontal");
  const [dragging, setDragging] = useState(false);
  const [exporting, setExporting] = useState(false);

  const loadLocalUrl = (file: File | undefined, target: "before" | "after") => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        if (target === "before") setBeforeUrl(reader.result);
        else setAfterUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio =
      direction === "horizontal"
        ? (clientX - rect.left) / rect.width
        : (clientY - rect.top) / rect.height;
    setSplit(Math.round(Math.max(0, Math.min(100, ratio * 100))));
  };

  const handleExportPng = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const loadImg = (src: string) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error("Image load failed"));
          img.src = src;
        });

      const [imgA, imgB] = await Promise.all([loadImg(beforeUrl), loadImg(afterUrl)]);
      const w = Math.min(1800, Math.max(imgA.naturalWidth || 900, imgB.naturalWidth || 900));
      const h = Math.min(1200, Math.max(imgA.naturalHeight || 540, imgB.naturalHeight || 540));

      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d")!;

      // Draw After full canvas
      ctx.drawImage(imgB, 0, 0, w, h);

      // Clip & draw Before
      ctx.save();
      ctx.beginPath();
      if (direction === "horizontal") {
        ctx.rect(0, 0, (w * split) / 100, h);
      } else {
        ctx.rect(0, 0, w, (h * split) / 100);
      }
      ctx.clip();
      ctx.drawImage(imgA, 0, 0, w, h);
      ctx.restore();

      // Divider line
      ctx.fillStyle = "#ffffff";
      if (direction === "horizontal") {
        ctx.fillRect((w * split) / 100 - 2, 0, 4, h);
      } else {
        ctx.fillRect(0, (h * split) / 100 - 2, w, 4);
      }

      // Labels
      const drawBadge = (text: string, bx: number, by: number) => {
        if (!text.trim()) return;
        ctx.font = "700 20px Plus Jakarta Sans, sans-serif";
        const tw = ctx.measureText(text).width + 24;
        ctx.fillStyle = "rgba(17,18,21,0.78)";
        ctx.fillRect(bx, by, tw, 36);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(text, bx + 12, by + 24);
      };
      drawBadge(beforeLabel, 18, 18);
      drawBadge(afterLabel, w - 120, 18);

      const blob = await canvasToBlob(canvas, "image/png", 0.95);
      await downloadBlob(blob, "zestbench-before-after.png");
      toast("Downloaded split comparison PNG");
    } catch {
      toast("Failed to export comparison image.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Interactive Before / After slider"
          meta="Drag across the stage to compare two images — export the exact split as a PNG"
          actions={
            <button
              type="button"
              disabled={exporting}
              onClick={handleExportPng}
              className="btn btn-primary btn-sm"
            >
              <Download className="h-3.5 w-3.5" />
              {exporting ? "Exporting…" : "Export Split PNG"}
            </button>
          }
          footer={
            <PreviewFooter>
              Split at {split}% ({direction}) · 100% browser-side Canvas comparison
            </PreviewFooter>
          }
        >
          <div
            ref={stageRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setDragging(true);
              updateFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (dragging) updateFromPointer(e.clientX, e.clientY);
            }}
            onPointerUp={() => setDragging(false)}
            className="relative aspect-[16/10] w-full cursor-ew-resize select-none overflow-hidden rounded-xl border border-line bg-bg touch-none"
          >
            {/* After image (bottom layer) */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={afterUrl}
              alt={afterLabel}
              draggable={false}
              className="absolute inset-0 h-full w-full object-cover"
            />

            {/* Before image (clipped layer) */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={beforeUrl}
              alt={beforeLabel}
              draggable={false}
              style={{
                clipPath:
                  direction === "horizontal"
                    ? `inset(0 ${100 - split}% 0 0)`
                    : `inset(0 0 ${100 - split}% 0)`,
              }}
              className="absolute inset-0 h-full w-full object-cover"
            />

            {/* Labels */}
            {beforeLabel.trim() ? (
              <span className="pointer-events-none absolute left-3 top-3 rounded-lg bg-black/70 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                {beforeLabel}
              </span>
            ) : null}
            {afterLabel.trim() ? (
              <span className="pointer-events-none absolute right-3 top-3 rounded-lg bg-black/70 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                {afterLabel}
              </span>
            ) : null}

            {/* Divider line & knob */}
            {direction === "horizontal" ? (
              <div
                style={{ left: `${split}%` }}
                className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow"
              >
                <span className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-brand-600 font-mono text-xs font-extrabold text-white shadow-lg">
                  ↔
                </span>
              </div>
            ) : (
              <div
                style={{ top: `${split}%` }}
                className="pointer-events-none absolute inset-x-0 h-0.5 -translate-y-1/2 bg-white shadow"
              >
                <span className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-brand-600 font-mono text-xs font-extrabold text-white shadow-lg">
                  ↕
                </span>
              </div>
            )}
          </div>
        </PreviewCard>
      }
      controls={
        <ControlCard
          title="Comparison controls"
          subtitle="Upload images, labels & orientation"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setBeforeUrl(DEMO_BEFORE);
                setAfterUrl(DEMO_AFTER);
                setBeforeLabel("Before");
                setAfterLabel("After");
                setSplit(50);
                setDirection("horizontal");
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Images">
            <div className="grid grid-cols-2 gap-2">
              <label className="btn btn-sm w-full cursor-pointer justify-center">
                <Upload className="h-3.5 w-3.5" /> Before
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    loadLocalUrl(e.target.files?.[0], "before");
                    e.target.value = "";
                  }}
                />
              </label>
              <label className="btn btn-sm w-full cursor-pointer justify-center">
                <Upload className="h-3.5 w-3.5" /> After
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    loadLocalUrl(e.target.files?.[0], "after");
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={beforeLabel}
                onChange={(e) => setBeforeLabel(e.target.value)}
                placeholder="Before"
                className="input text-xs"
              />
              <input
                type="text"
                value={afterLabel}
                onChange={(e) => setAfterLabel(e.target.value)}
                placeholder="After"
                className="input text-xs"
              />
            </div>
          </ControlSection>

          <ControlSection title="Split alignment">
            <Segmented<SplitDir>
              ariaLabel="Split direction"
              value={direction}
              onChange={setDirection}
              options={[
                { value: "horizontal", label: "Left / Right" },
                { value: "vertical", label: "Top / Bottom" },
              ]}
            />
            <Slider label="Split position" value={split} min={0} max={100} unit="%" onChange={setSplit} />
          </ControlSection>

          <ControlSection title="Summary">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Split" value={`${split}%`} />
              <MiniStat label="Axis" value={direction} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
