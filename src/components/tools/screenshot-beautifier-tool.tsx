"use client";

import {
  Clipboard,
  Download,
  RotateCcw,
  Trash2,
  Upload,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ColorField,
  NumberField,
  Segmented,
  Slider,
  Tabs,
  Toggle,
  useToast,
} from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  ImageUploader,
  PreviewCard,
  PreviewFooter,
  SelectedFile,
  ToolLayout,
  useImageFile,
} from "@/components/tools/shared";
import {
  canvasToBlob,
  copyBlobToClipboard,
  createCanvas,
  downloadBlob,
} from "@/lib/image";
import { clamp, cn } from "@/lib/utils";

type TabId = "screenshot" | "layout" | "theme" | "text";
type FrameStyle = "macos-dark" | "macos-light" | "browser" | "glass" | "none";
type PatternStyle = "none" | "dots" | "grid";
type ExportFormat = "png" | "jpg" | "webp" | "pdf";

const canvasPresets = [
  { id: "16:9", label: "16:9", width: 1600, height: 900 },
  { id: "4:3", label: "4:3", width: 1400, height: 1050 },
  { id: "1:1", label: "1:1", width: 1200, height: 1200 },
  { id: "li", label: "LinkedIn", width: 1200, height: 627 },
  { id: "story", label: "Story", width: 1080, height: 1920 },
];

const bgPresets = [
  { name: "Terracotta", c1: "#efa87b", c2: "#c95f2e", angle: 135 },
  { name: "Violet Dusk", c1: "#7c3aed", c2: "#db2777", angle: 130 },
  { name: "Ocean Mist", c1: "#0ea5e9", c2: "#2563eb", angle: 140 },
  { name: "Emerald", c1: "#10b981", c2: "#0f766e", angle: 135 },
  { name: "Sunset", c1: "#f97316", c2: "#e11d48", angle: 125 },
  { name: "Midnight", c1: "#1e293b", c2: "#0f172a", angle: 145 },
  { name: "Peach Silk", c1: "#fff1e6", c2: "#f7cfb5", angle: 135 },
  { name: "Slate Clean", c1: "#f8fafc", c2: "#e2e8f0", angle: 145 },
];

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawSampleApp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x, y, w, h);

  // Sidebar
  const sbW = w * 0.22;
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(x, y, sbW, h);
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(x + sbW, y, 1, h);

  // Sidebar pills
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i === 0 ? "#c95f2e" : "#cbd5e1";
    drawRoundedRect(ctx, x + 20, y + 26 + i * 36, sbW - 40, 14, 7);
    ctx.fill();
  }

  // Main area header
  const mx = x + sbW + 28;
  const mw = w - sbW - 56;
  ctx.fillStyle = "#0f172a";
  ctx.font = "700 22px 'Space Grotesk', system-ui, sans-serif";
  ctx.fillText("Product Analytics", mx, y + 44);
  ctx.fillStyle = "#64748b";
  ctx.font = "500 13px 'DM Sans', system-ui, sans-serif";
  ctx.fillText("Realtime conversion & latency overview · Browser studio", mx, y + 66);

  // Metric cards
  const cardW = (mw - 24) / 3;
  const stats = [
    ["99.98%", "Uptime", "#16a34a"],
    ["14.2 ms", "Avg render", "#c95f2e"],
    ["26 tools", "Client-side", "#7c3aed"],
  ];
  stats.forEach(([val, lbl, col], idx) => {
    const cx = mx + idx * (cardW + 12);
    const cy = y + 90;
    ctx.fillStyle = "#f8fafc";
    drawRoundedRect(ctx, cx, cy, cardW, 82, 12);
    ctx.fill();
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = col;
    ctx.font = "700 22px 'Space Grotesk', system-ui, sans-serif";
    ctx.fillText(val, cx + 16, cy + 38);
    ctx.fillStyle = "#64748b";
    ctx.font = "600 12px 'DM Sans', system-ui, sans-serif";
    ctx.fillText(lbl, cx + 16, cy + 62);
  });

  // Chart panel
  const chY = y + 192;
  const chH = h - 216;
  if (chH > 70) {
    ctx.fillStyle = "#fffaf6";
    drawRoundedRect(ctx, mx, chY, mw, chH, 14);
    ctx.fill();
    ctx.strokeStyle = "#f7cfb5";
    ctx.stroke();

    const grad = ctx.createLinearGradient(mx, chY, mx, chY + chH);
    grad.addColorStop(0, "rgba(201, 95, 46, 0.32)");
    grad.addColorStop(1, "rgba(201, 95, 46, 0.0)");

    const pts = [0.68, 0.55, 0.62, 0.4, 0.45, 0.28, 0.34, 0.18, 0.24, 0.14];
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const px = mx + 24 + (idx / (pts.length - 1)) * (mw - 48);
      const py = chY + 24 + p * (chH - 48);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = "#c95f2e";
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.lineTo(mx + mw - 24, chY + chH - 16);
    ctx.lineTo(mx + 24, chY + chH - 16);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
  }
  ctx.restore();
}

export function ScreenshotBeautifierTool() {
  const toast = useToast();
  const { file, image, load, reset } = useImageFile();
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  const [tab, setTab] = useState<TabId>("screenshot");
  const [frame, setFrame] = useState<FrameStyle>("macos-dark");
  const [frameTitle, setFrameTitle] = useState("zestbench.vercel.app");
  const [scalePct, setScalePct] = useState(82);
  const [innerRadius, setInnerRadius] = useState(16);
  const [shadowPct, setShadowPct] = useState(55);
  const [tiltDeg, setTiltDeg] = useState(0);

  const [canvasW, setCanvasW] = useState(1600);
  const [canvasH, setCanvasH] = useState(900);
  const [outerRadius, setOuterRadius] = useState(0);

  const [bgColor1, setBgColor1] = useState(bgPresets[0].c1);
  const [bgColor2, setBgColor2] = useState(bgPresets[0].c2);
  const [bgAngle, setBgAngle] = useState(bgPresets[0].angle);
  const [pattern, setPattern] = useState<PatternStyle>("dots");

  const [showText, setShowText] = useState(false);
  const [headline, setHeadline] = useState("Ship crisp mockups in seconds");
  const [subtitle, setSubtitle] = useState("100% browser-based screenshot studio");
  const [textColor, setTextColor] = useState("#ffffff");

  const [exportFormat, setExportFormat] = useState<ExportFormat>("png");
  const [exportScale, setExportScale] = useState<1 | 2 | 3>(1);

  // Paste screenshot from clipboard anywhere on page
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const blob = item.getAsFile();
          if (blob) {
            load([blob]);
            toast("Pasted screenshot from clipboard");
          }
          break;
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [load, toast]);

  const renderToCanvas = useCallback(
    (targetCanvas: HTMLCanvasElement, mult = 1) => {
      const W = canvasW * mult;
      const H = canvasH * mult;
      targetCanvas.width = W;
      targetCanvas.height = H;
      const ctx = targetCanvas.getContext("2d");
      if (!ctx) return;

      ctx.save();
      if (outerRadius > 0) {
        drawRoundedRect(ctx, 0, 0, W, H, outerRadius * mult);
        ctx.clip();
      }

      // Background gradient
      const rad = (bgAngle * Math.PI) / 180;
      const cx = W / 2;
      const cy = H / 2;
      const len = Math.sqrt(W * W + H * H) / 2;
      const grad = ctx.createLinearGradient(
        cx - Math.cos(rad) * len,
        cy - Math.sin(rad) * len,
        cx + Math.cos(rad) * len,
        cy + Math.sin(rad) * len,
      );
      grad.addColorStop(0, bgColor1);
      grad.addColorStop(1, bgColor2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Subtle texture pattern
      if (pattern === "dots") {
        ctx.fillStyle = "rgba(255,255,255,0.22)";
        const step = 28 * mult;
        for (let py = step / 2; py < H; py += step) {
          for (let px = step / 2; px < W; px += step) {
            ctx.beginPath();
            ctx.arc(px, py, 1.5 * mult, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (pattern === "grid") {
        ctx.strokeStyle = "rgba(255,255,255,0.16)";
        ctx.lineWidth = 1 * mult;
        const step = 44 * mult;
        for (let px = 0; px < W; px += step) {
          ctx.beginPath();
          ctx.moveTo(px, 0);
          ctx.lineTo(px, H);
          ctx.stroke();
        }
        for (let py = 0; py < H; py += step) {
          ctx.beginPath();
          ctx.moveTo(0, py);
          ctx.lineTo(W, py);
          ctx.stroke();
        }
      }

      // Optional header text
      const textOffset = showText ? 110 * mult : 0;
      if (showText) {
        ctx.fillStyle = textColor;
        ctx.textAlign = "center";
        ctx.font = `700 ${Math.round(38 * mult)}px 'Space Grotesk', system-ui, sans-serif`;
        ctx.fillText(headline, W / 2, 68 * mult);
        ctx.globalAlpha = 0.84;
        ctx.font = `500 ${Math.round(20 * mult)}px 'DM Sans', system-ui, sans-serif`;
        ctx.fillText(subtitle, W / 2, 102 * mult);
        ctx.globalAlpha = 1;
      }

      // Compute frame box
      const srcW = image ? image.naturalWidth : 960;
      const srcH = image ? image.naturalHeight : 580;
      const barH = frame === "none" ? 0 : (frame === "browser" ? 44 : 38) * mult;
      const availW = W * (scalePct / 100);
      const availH = (H - textOffset) * (scalePct / 100) - barH;
      const imgScale = Math.min(availW / srcW, availH / srcH);
      const drawW = srcW * imgScale;
      const drawH = srcH * imgScale;
      const totalH = drawH + barH;

      ctx.save();
      ctx.translate(W / 2, textOffset + (H - textOffset) / 2);
      ctx.rotate((tiltDeg * Math.PI) / 180);

      const bx = -drawW / 2;
      const by = -totalH / 2;
      const r = innerRadius * mult;

      // Shadow
      if (shadowPct > 0) {
        ctx.save();
        ctx.shadowColor = `rgba(15, 23, 42, ${(shadowPct / 100) * 0.55})`;
        ctx.shadowBlur = (shadowPct * 0.8 + 10) * mult;
        ctx.shadowOffsetY = (shadowPct * 0.36) * mult;
        ctx.fillStyle = frame === "glass" ? "rgba(255,255,255,0.2)" : "#0f172a";
        drawRoundedRect(ctx, bx, by, drawW, totalH, r);
        ctx.fill();
        ctx.restore();
      }

      // Outer glass/frame clip
      ctx.save();
      drawRoundedRect(ctx, bx, by, drawW, totalH, r);
      ctx.clip();

      // Top bar chrome
      if (frame !== "none") {
        const isDark = frame === "macos-dark" || frame === "glass";
        ctx.fillStyle =
          frame === "macos-dark"
            ? "#1e293b"
            : frame === "glass"
              ? "rgba(15,23,42,0.72)"
              : "#f8fafc";
        ctx.fillRect(bx, by, drawW, barH);

        const dotY = by + barH / 2;
        const dotX0 = bx + 18 * mult;
        const dotR = 5.5 * mult;
        ["#ff5f56", "#ffbd2e", "#27c93f"].forEach((c, idx) => {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.arc(dotX0 + idx * 18 * mult, dotY, dotR, 0, Math.PI * 2);
          ctx.fill();
        });

        if (frame === "browser") {
          const urlW = Math.min(drawW * 0.45, 320 * mult);
          const urlH = 24 * mult;
          ctx.fillStyle = "#e2e8f0";
          drawRoundedRect(ctx, -urlW / 2, by + (barH - urlH) / 2, urlW, urlH, 7 * mult);
          ctx.fill();
          ctx.fillStyle = "#475569";
          ctx.textAlign = "center";
          ctx.font = `600 ${Math.round(11 * mult)}px 'DM Sans', system-ui, sans-serif`;
          ctx.fillText(frameTitle, 0, by + barH / 2 + 4 * mult);
        } else if (frameTitle) {
          ctx.fillStyle = isDark ? "rgba(255,255,255,0.65)" : "#64748b";
          ctx.textAlign = "center";
          ctx.font = `600 ${Math.round(12 * mult)}px 'DM Sans', system-ui, sans-serif`;
          ctx.fillText(frameTitle, 0, by + barH / 2 + 4 * mult);
        }
      }

      // Screenshot content
      if (image) {
        ctx.drawImage(image, bx, by + barH, drawW, drawH);
      } else {
        // Built-in sample UI so tool looks awesome right away
        const sample = createCanvas(960, 580);
        const sctx = sample.getContext("2d");
        if (sctx) {
          drawSampleApp(sctx, 0, 0, 960, 580);
          ctx.drawImage(sample, bx, by + barH, drawW, drawH);
        }
      }
      ctx.restore();

      // Crisp frame border
      ctx.strokeStyle =
        frame === "glass"
          ? "rgba(255,255,255,0.55)"
          : "rgba(255,255,255,0.22)";
      ctx.lineWidth = (frame === "glass" ? 3 : 1.5) * mult;
      drawRoundedRect(ctx, bx, by, drawW, totalH, r);
      ctx.stroke();

      ctx.restore();
      ctx.restore();
    },
    [
      bgAngle,
      bgColor1,
      bgColor2,
      canvasH,
      canvasW,
      frame,
      frameTitle,
      headline,
      image,
      innerRadius,
      outerRadius,
      pattern,
      scalePct,
      shadowPct,
      showText,
      subtitle,
      textColor,
      tiltDeg,
    ],
  );

  useEffect(() => {
    if (previewCanvasRef.current) {
      renderToCanvas(previewCanvasRef.current, 1);
    }
  }, [renderToCanvas]);

  const handleCopyImage = async () => {
    const out = createCanvas(canvasW, canvasH);
    renderToCanvas(out, exportScale);
    const blob = await canvasToBlob(out, "image/png");
    const ok = await copyBlobToClipboard(blob);
    toast(ok ? "Copied PNG to clipboard" : "Clipboard image copy not supported here");
  };

  const handleDownload = async () => {
    const out = createCanvas(canvasW, canvasH);
    renderToCanvas(out, exportScale);
    if (exportFormat === "pdf") {
      const { jsPDF } = await import("jspdf");
      const dataUrl = out.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: canvasW >= canvasH ? "landscape" : "portrait",
        unit: "px",
        format: [canvasW * exportScale, canvasH * exportScale],
      });
      pdf.addImage(dataUrl, "PNG", 0, 0, canvasW * exportScale, canvasH * exportScale);
      pdf.save("screenshot-mockup.pdf");
      toast(`Downloaded PDF (${exportScale}×)`);
      return;
    }
    const mime =
      exportFormat === "jpg"
        ? "image/jpeg"
        : exportFormat === "webp"
          ? "image/webp"
          : "image/png";
    const blob = await canvasToBlob(out, mime, 0.94);
    await downloadBlob(blob, `screenshot-mockup.${exportFormat}`);
    toast(`Downloaded ${exportFormat.toUpperCase()} (${exportScale}×)`);
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Screenshot studio"
          meta="Tip: Press Ctrl+V / ⌘V anywhere to paste a screenshot"
          actions={
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="chip font-mono">
                {canvasW} × {canvasH} px
              </span>
              <button type="button" className="btn btn-sm" onClick={handleCopyImage}>
                <Clipboard className="h-3.5 w-3.5" /> Copy image
              </button>
              <button type="button" className="btn btn-accent btn-sm" onClick={handleDownload}>
                <Download className="h-3.5 w-3.5" /> Export {exportFormat.toUpperCase()}
              </button>
            </div>
          }
          footer={
            <PreviewFooter>
              {file ? `${file.name} loaded` : "Showing sample UI · upload or paste your screenshot"}
            </PreviewFooter>
          }
        >
          <div className="dot-grid flex items-center justify-center overflow-hidden rounded-xl border border-line bg-stage p-3 sm:p-5">
            <canvas
              ref={previewCanvasRef}
              className="max-h-[62vh] w-auto max-w-full rounded-lg shadow-md"
              aria-label="Screenshot mockup preview"
            />
          </div>
          {!file ? (
            <div className="mt-4">
              <ImageUploader
                compact
                title="Drop a screenshot or press Ctrl+V / ⌘V"
                hint="PNG, JPG, WebP · stays 100% in your browser"
                onFiles={load}
              />
            </div>
          ) : null}
        </PreviewCard>
      }
      controls={
        <ControlCard
          title="Mockup settings"
          subtitle="Frame, canvas, theme & text"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                reset();
                setFrame("macos-dark");
                setScalePct(82);
                setInnerRadius(16);
                setShadowPct(55);
                setTiltDeg(0);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <div className="px-3 pt-2">
            <Tabs
              value={tab}
              onChange={setTab}
              tabs={[
                { value: "screenshot", label: "Frame" },
                { value: "layout", label: "Layout" },
                { value: "theme", label: "Theme" },
                { value: "text", label: "Text" },
              ]}
            />
          </div>

          {tab === "screenshot" ? (
            <ControlSection>
              {file ? (
                <SelectedFile file={file} image={image} onReplace={load} onRemove={reset} />
              ) : (
                <label className="btn btn-sm w-full cursor-pointer">
                  <Upload className="h-3.5 w-3.5" /> Upload screenshot
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => e.target.files && load(Array.from(e.target.files))}
                  />
                </label>
              )}
              {file ? (
                <button type="button" className="btn btn-ghost btn-sm w-full" onClick={reset}>
                  <Trash2 className="h-3.5 w-3.5" /> Revert to sample UI
                </button>
              ) : null}

              <div className="space-y-1.5">
                <span className="field-label">Window style</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    ["macos-dark", "macOS Dark"],
                    ["macos-light", "macOS Light"],
                    ["browser", "Browser"],
                    ["glass", "Glass"],
                    ["none", "None"],
                  ].map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setFrame(val as FrameStyle)}
                      className={cn(
                        "rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition",
                        frame === val
                          ? "border-accent bg-accent-soft text-accent"
                          : "border-line bg-panel text-muted hover:border-line-strong",
                      )}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              {frame !== "none" ? (
                <div className="space-y-1.5">
                  <label className="field-label">Window title / URL</label>
                  <input
                    className="input"
                    value={frameTitle}
                    onChange={(e) => setFrameTitle(e.target.value)}
                    placeholder="zestbench.vercel.app"
                  />
                </div>
              ) : null}

              <Slider label="Scale" value={scalePct} min={55} max={96} unit="%" onChange={setScalePct} />
              <Slider
                label="Corner radius"
                value={innerRadius}
                min={0}
                max={32}
                unit="px"
                onChange={setInnerRadius}
              />
              <Slider label="Shadow" value={shadowPct} min={0} max={100} unit="%" onChange={setShadowPct} />
              <Slider label="Tilt" value={tiltDeg} min={-8} max={8} unit="°" onChange={setTiltDeg} />
            </ControlSection>
          ) : null}

          {tab === "layout" ? (
            <ControlSection>
              <div className="space-y-1.5">
                <span className="field-label">Canvas presets</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {canvasPresets.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setCanvasW(p.width);
                        setCanvasH(p.height);
                      }}
                      className={cn(
                        "rounded-lg border px-2 py-1.5 text-center text-[11px] font-semibold transition",
                        canvasW === p.width && canvasH === p.height
                          ? "border-accent bg-accent-soft text-accent"
                          : "border-line bg-panel text-muted hover:border-line-strong",
                      )}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <NumberField label="Width" value={canvasW} min={400} max={3840} unit="px" onChange={setCanvasW} />
                <NumberField label="Height" value={canvasH} min={400} max={3840} unit="px" onChange={setCanvasH} />
              </div>
              <Slider
                label="Outer corners"
                value={outerRadius}
                min={0}
                max={48}
                unit="px"
                onChange={setOuterRadius}
              />
            </ControlSection>
          ) : null}

          {tab === "theme" ? (
            <ControlSection>
              <span className="field-label">Backdrop presets</span>
              <div className="grid grid-cols-4 gap-2">
                {bgPresets.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    title={p.name}
                    onClick={() => {
                      setBgColor1(p.c1);
                      setBgColor2(p.c2);
                      setBgAngle(p.angle);
                    }}
                    className="h-9 rounded-lg border border-black/10 shadow-sm transition hover:scale-105"
                    style={{ background: `linear-gradient(${p.angle}deg, ${p.c1}, ${p.c2})` }}
                  />
                ))}
              </div>
              <ColorField label="Color A" value={bgColor1} onChange={setBgColor1} />
              <ColorField label="Color B" value={bgColor2} onChange={setBgColor2} />
              <Slider label="Angle" value={bgAngle} min={0} max={360} unit="°" onChange={setBgAngle} />
              <div className="space-y-1.5">
                <span className="field-label">Pattern</span>
                <Segmented
                  value={pattern}
                  onChange={setPattern}
                  options={[
                    { value: "none", label: "None" },
                    { value: "dots", label: "Dots" },
                    { value: "grid", label: "Grid" },
                  ]}
                />
              </div>
            </ControlSection>
          ) : null}

          {tab === "text" ? (
            <ControlSection>
              <Toggle label="Show caption above frame" checked={showText} onChange={setShowText} />
              {showText ? (
                <>
                  <div className="space-y-1.5">
                    <label className="field-label">Headline</label>
                    <input
                      className="input"
                      value={headline}
                      onChange={(e) => setHeadline(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="field-label">Subtitle</label>
                    <input
                      className="input"
                      value={subtitle}
                      onChange={(e) => setSubtitle(e.target.value)}
                    />
                  </div>
                  <ColorField label="Text color" value={textColor} onChange={setTextColor} />
                </>
              ) : null}
            </ControlSection>
          ) : null}

          <ControlSection title="Export options">
            <Segmented
              value={exportFormat}
              onChange={setExportFormat}
              options={[
                { value: "png", label: "PNG" },
                { value: "jpg", label: "JPG" },
                { value: "webp", label: "WebP" },
                { value: "pdf", label: "PDF" },
              ]}
            />
            <div className="grid grid-cols-3 gap-1.5">
              {([1, 2, 3] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setExportScale(s)}
                  className={cn(
                    "rounded-lg border py-1.5 font-mono text-xs font-bold transition",
                    exportScale === s
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-line bg-panel text-muted hover:border-line-strong",
                  )}
                >
                  {s}×
                </button>
              ))}
            </div>
            <button type="button" onClick={handleDownload} className="btn btn-accent w-full">
              <Download className="h-4 w-4" />
              Download {exportFormat.toUpperCase()} ({exportScale}×)
            </button>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
