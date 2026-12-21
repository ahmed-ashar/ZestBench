"use client";

import { Download, RotateCcw, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Segmented, Slider, useToast } from "@/components/ui";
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

type DeviceType = "browser" | "macbook" | "iphone" | "ipad";

const BACKDROPS = [
  { id: "signal", label: "Signal Orange", c1: "#ea580c", c2: "#f59e0b" },
  { id: "obsidian", label: "Obsidian", c1: "#111215", c2: "#27272a" },
  { id: "ocean", label: "Ocean Blue", c1: "#0284c7", c2: "#4f46e5" },
  { id: "emerald", label: "Emerald", c1: "#059669", c2: "#0d9488" },
  { id: "sunset", label: "Sunset", c1: "#e11d48", c2: "#f97316" },
  { id: "clean", label: "Soft Paper", c1: "#f4f4f5", c2: "#e4e4e7" },
];

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawPlaceholderScreen(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = "#111215";
  ctx.fillRect(x, y, w, h);
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, "rgba(234,88,12,0.22)");
  g.addColorStop(1, "rgba(249,115,22,0.04)");
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);

  // Clean demo dashboard cards
  ctx.fillStyle = "#ea580c";
  drawRoundedRect(ctx, x + w * 0.08, y + h * 0.14, w * 0.24, Math.max(12, h * 0.06), 6);
  ctx.fill();

  ctx.fillStyle = "#fafafa";
  ctx.font = `800 ${Math.max(16, Math.round(w * 0.045))}px Outfit, system-ui, sans-serif`;
  ctx.fillText("ZestBench Studio", x + w * 0.08, y + h * 0.34);

  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.font = `500 ${Math.max(11, Math.round(w * 0.022))}px Plus Jakarta Sans, system-ui, sans-serif`;
  ctx.fillText("Drop any app or website screenshot to frame it instantly", x + w * 0.08, y + h * 0.42);

  // 3 Bento preview tiles
  const cardW = (w * 0.84 - 24) / 3;
  const cardH = h * 0.34;
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    drawRoundedRect(ctx, x + w * 0.08 + i * (cardW + 12), y + h * 0.52, cardW, cardH, 10);
    ctx.fill();
  }
}

export function DeviceMockupTool() {
  const toast = useToast();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { file, image, load, reset } = useImageFile();

  const [device, setDevice] = useState<DeviceType>("browser");
  const [backdropId, setBackdropId] = useState("signal");
  const [padding, setPadding] = useState(64);
  const [urlLabel, setUrlLabel] = useState("zestbench.vercel.app");
  const [busy, setBusy] = useState(false);

  const backdrop = BACKDROPS.find((b) => b.id === backdropId) ?? BACKDROPS[0];

  const renderToCanvas = (canvas: HTMLCanvasElement, scale = 1) => {
    const baseW = device === "iphone" ? 720 : 1200;
    const baseH = device === "iphone" ? 960 : 760;
    canvas.width = baseW * scale;
    canvas.height = baseH * scale;
    const ctx = canvas.getContext("2d")!;
    ctx.scale(scale, scale);

    // Backdrop gradient
    const bg = ctx.createLinearGradient(0, 0, baseW, baseH);
    bg.addColorStop(0, backdrop.c1);
    bg.addColorStop(1, backdrop.c2);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, baseW, baseH);

    // Device geometry
    const pad = padding;
    let fx = pad;
    let fy = pad;
    let fw = baseW - pad * 2;
    let fh = baseH - pad * 2;
    let outerRadius = 18;
    let sx = fx;
    let sy = fy;
    let sw = fw;
    let sh = fh;

    if (device === "iphone") {
      fw = Math.min(fw, 390);
      fh = Math.min(fh, 780);
      fx = (baseW - fw) / 2;
      fy = (baseH - fh) / 2;
      outerRadius = 48;
      sx = fx + 14;
      sy = fy + 14;
      sw = fw - 28;
      sh = fh - 28;
    } else if (device === "ipad") {
      fw = Math.min(fw, 920);
      fh = Math.min(fh, 640);
      fx = (baseW - fw) / 2;
      fy = (baseH - fh) / 2;
      outerRadius = 32;
      sx = fx + 22;
      sy = fy + 22;
      sw = fw - 44;
      sh = fh - 44;
    } else if (device === "macbook") {
      fw = Math.min(fw, 960);
      fh = Math.min(fh, 590);
      fx = (baseW - fw) / 2;
      fy = (baseH - fh) / 2 - 14;
      outerRadius = 20;
      sx = fx + 18;
      sy = fy + 22;
      sw = fw - 36;
      sh = fh - 38;
    } else {
      // Browser window
      outerRadius = 16;
      sx = fx;
      sy = fy + 40;
      sw = fw;
      sh = fh - 40;
    }

    // Drop shadow + Frame body
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.34)";
    ctx.shadowBlur = 46;
    ctx.shadowOffsetY = 24;
    ctx.fillStyle = device === "browser" ? "#1b1d22" : "#0e0f12";
    drawRoundedRect(ctx, fx, fy, fw, fh, outerRadius);
    ctx.fill();
    ctx.restore();

    // Subtle metallic rim
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, fx, fy, fw, fh, outerRadius);
    ctx.stroke();

    // Browser title bar
    if (device === "browser") {
      const dots = ["#ef4444", "#f59e0b", "#10b981"];
      dots.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(fx + 22 + i * 18, fy + 20, 5.5, 0, Math.PI * 2);
        ctx.fill();
      });
      // Address pill
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      drawRoundedRect(ctx, fx + fw * 0.25, fy + 8, fw * 0.5, 24, 8);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.72)";
      ctx.font = "600 12px JetBrains Mono, monospace";
      ctx.textAlign = "center";
      ctx.fillText(urlLabel || "zestbench.vercel.app", fx + fw / 2, fy + 24);
      ctx.textAlign = "left";
    }

    // Screen clip & content
    ctx.save();
    drawRoundedRect(
      ctx,
      sx,
      sy,
      sw,
      sh,
      device === "iphone" ? 36 : device === "ipad" ? 16 : device === "browser" ? 0 : 8,
    );
    ctx.clip();

    if (image) {
      // Cover-fit uploaded image nicely
      const imgAspect = image.naturalWidth / image.naturalHeight;
      const boxAspect = sw / sh;
      let dw = sw;
      let dh = sh;
      let dx = sx;
      let dy = sy;
      if (imgAspect > boxAspect) {
        dh = sh;
        dw = sh * imgAspect;
        dx = sx - (dw - sw) / 2;
      } else {
        dw = sw;
        dh = sw / imgAspect;
        dy = sy;
      }
      ctx.fillStyle = "#111215";
      ctx.fillRect(sx, sy, sw, sh);
      ctx.drawImage(image, dx, dy, dw, dh);
    } else {
      drawPlaceholderScreen(ctx, sx, sy, sw, sh);
    }
    ctx.restore();

    // iPhone Dynamic Island
    if (device === "iphone") {
      ctx.fillStyle = "#09090b";
      drawRoundedRect(ctx, fx + fw / 2 - 48, sy + 12, 96, 24, 12);
      ctx.fill();
    }

    // MacBook aluminum base deck
    if (device === "macbook") {
      const baseDeckW = fw + 110;
      const baseDeckX = (baseW - baseDeckW) / 2;
      const baseDeckY = fy + fh - 2;
      const metal = ctx.createLinearGradient(baseDeckX, baseDeckY, baseDeckX + baseDeckW, baseDeckY);
      metal.addColorStop(0, "#71717a");
      metal.addColorStop(0.5, "#d4d4d8");
      metal.addColorStop(1, "#71717a");
      ctx.fillStyle = metal;
      drawRoundedRect(ctx, baseDeckX, baseDeckY, baseDeckW, 18, 8);
      ctx.fill();
      ctx.fillStyle = "#52525b";
      drawRoundedRect(ctx, baseW / 2 - 54, baseDeckY, 108, 6, 3);
      ctx.fill();
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderToCanvas(canvas, 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backdropId, device, image, padding, urlLabel]);

  const handleExport = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const out = document.createElement("canvas");
      renderToCanvas(out, 2);
      const blob = await canvasToBlob(out, "image/png", 1);
      await downloadBlob(blob, `zestbench-${device}-mockup-2x.png`);
      toast("Downloaded 2× HD mockup PNG");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Device mockup studio"
          meta="Frame screenshots in MacBook, iPhone, iPad, or Browser chrome with 2× HD PNG export"
          actions={
            <div className="flex flex-wrap items-center gap-1.5">
              <label className="btn btn-sm cursor-pointer">
                <Upload className="h-3.5 w-3.5" /> {file ? "Replace screenshot" : "Upload screenshot"}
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
                disabled={busy}
                onClick={handleExport}
                className="btn btn-primary btn-sm"
              >
                <Download className="h-3.5 w-3.5" />
                {busy ? "Exporting…" : "Export 2× PNG"}
              </button>
            </div>
          }
          footer={
            <PreviewFooter>
              {device.toUpperCase()} frame · 2× retina PNG · Zero watermarks · 100% browser-side
            </PreviewFooter>
          }
        >
          <div className="dot-grid flex items-center justify-center overflow-hidden rounded-xl border border-line bg-bg p-3 sm:p-5">
            <canvas
              ref={canvasRef}
              className="max-h-[480px] w-auto max-w-full rounded-xl shadow-soft"
            />
          </div>
        </PreviewCard>
      }
      controls={
        <ControlCard
          title="Mockup controls"
          subtitle="Device frame, backdrop & spacing"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                reset();
                setDevice("browser");
                setBackdropId("signal");
                setPadding(64);
                setUrlLabel("zestbench.vercel.app");
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Device frame">
            <Segmented<DeviceType>
              ariaLabel="Device mockup frame"
              value={device}
              onChange={setDevice}
              className="grid grid-cols-2"
              options={[
                { value: "browser", label: "Browser" },
                { value: "macbook", label: "MacBook" },
                { value: "iphone", label: "iPhone" },
                { value: "ipad", label: "iPad" },
              ]}
            />
          </ControlSection>

          <ControlSection title="Studio backdrop">
            <div className="grid grid-cols-3 gap-1.5">
              {BACKDROPS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBackdropId(b.id)}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-xl border p-1.5 transition",
                    backdropId === b.id ? "border-accent ring-1 ring-accent" : "border-line hover:border-line-strong",
                  )}
                >
                  <span
                    className="h-6 w-full rounded-md"
                    style={{ background: `linear-gradient(135deg, ${b.c1}, ${b.c2})` }}
                  />
                  <span className="text-[10px] font-bold text-muted">{b.label}</span>
                </button>
              ))}
            </div>
            <Slider label="Outer padding" value={padding} min={24} max={120} step={4} unit="px" onChange={setPadding} />
          </ControlSection>

          {device === "browser" ? (
            <ControlSection title="Address bar text">
              <input
                type="text"
                value={urlLabel}
                onChange={(e) => setUrlLabel(e.target.value)}
                placeholder="zestbench.vercel.app"
                className="input font-mono text-xs"
              />
            </ControlSection>
          ) : null}

          <ControlSection title="Output">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Frame" value={device} />
              <MiniStat label="Resolution" value={device === "iphone" ? "1440×1920" : "2400×1520"} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
