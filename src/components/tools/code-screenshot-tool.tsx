"use client";

import { Clipboard, Download, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Segmented,
  Slider,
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
import {
  canvasToBlob,
  copyBlobToClipboard,
  createCanvas,
  downloadBlob,
} from "@/lib/image";
import { cn } from "@/lib/utils";

type ThemeId = "obsidian" | "midnight" | "ember" | "light";
type ExportFormat = "png" | "jpg" | "webp" | "pdf";

const sampleCode = `export async function compressImage(file: File, quality = 0.85) {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;

  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0);

  return new Promise<Blob>((resolve) =>
    canvas.toBlob((blob) => resolve(blob!), "image/webp", quality)
  );
}`;

const themes: Record<
  ThemeId,
  {
    name: string;
    bg: string;
    header: string;
    fg: string;
    muted: string;
    kw: string;
    str: string;
    num: string;
    fn: string;
    cmt: string;
  }
> = {
  obsidian: {
    name: "Obsidian",
    bg: "#111215",
    header: "#191b20",
    fg: "#f4f4f5",
    muted: "#71717a",
    kw: "#fb923c",
    str: "#4ade80",
    num: "#facc15",
    fn: "#38bdf8",
    cmt: "#71717a",
  },
  midnight: {
    name: "Midnight",
    bg: "#0f172a",
    header: "#1e293b",
    fg: "#e2e8f0",
    muted: "#64748b",
    kw: "#c084fc",
    str: "#34d399",
    num: "#fbbf24",
    fn: "#60a5fa",
    cmt: "#64748b",
  },
  ember: {
    name: "Ember",
    bg: "#1c120d",
    header: "#291a12",
    fg: "#fff7ed",
    muted: "#a88573",
    kw: "#f97316",
    str: "#fde047",
    num: "#fb7185",
    fn: "#fdba74",
    cmt: "#9a7b6c",
  },
  light: {
    name: "Paper",
    bg: "#ffffff",
    header: "#f4f4f5",
    fg: "#18181b",
    muted: "#a1a1aa",
    kw: "#ea580c",
    str: "#15803d",
    num: "#b45309",
    fn: "#2563eb",
    cmt: "#71717a",
  },
};

const backdrops = [
  { id: "orange", name: "Signal Orange", c1: "#ea580c", c2: "#f59e0b" },
  { id: "sunset", name: "Crimson Dusk", c1: "#e11d48", c2: "#f97316" },
  { id: "ocean", name: "Electric Sky", c1: "#2563eb", c2: "#06b6d4" },
  { id: "violet", name: "Indigo Pulse", c1: "#6366f1", c2: "#a855f7" },
  { id: "emerald", name: "Mint Pine", c1: "#059669", c2: "#14b8a6" },
  { id: "slate", name: "Studio Dark", c1: "#27272a", c2: "#111215" },
];

type Token = { text: string; kind: "plain" | "kw" | "str" | "num" | "fn" | "cmt" };

const KEYWORDS = new Set([
  "export",
  "import",
  "from",
  "async",
  "await",
  "function",
  "const",
  "let",
  "var",
  "return",
  "if",
  "else",
  "for",
  "while",
  "new",
  "type",
  "interface",
  "class",
  "def",
  "SELECT",
  "FROM",
  "WHERE",
  "true",
  "false",
  "null",
  "undefined",
]);

function tokenizeLine(line: string): Token[] {
  const tokens: Token[] = [];
  const regex =
    /(\/\/.*$|#.*$|"(?:\\.|[^"])*"|'(?:\\.|[^'])*'|`(?:\\.|[^`])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][A-Za-z0-9_$]*\b)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(line)) !== null) {
    if (match.index > last) {
      tokens.push({ text: line.slice(last, match.index), kind: "plain" });
    }
    const word = match[0];
    if (word.startsWith("//") || word.startsWith("#")) {
      tokens.push({ text: word, kind: "cmt" });
    } else if (word.startsWith('"') || word.startsWith("'") || word.startsWith("`")) {
      tokens.push({ text: word, kind: "str" });
    } else if (/^\d/.test(word)) {
      tokens.push({ text: word, kind: "num" });
    } else if (KEYWORDS.has(word)) {
      tokens.push({ text: word, kind: "kw" });
    } else if (line[regex.lastIndex] === "(") {
      tokens.push({ text: word, kind: "fn" });
    } else {
      tokens.push({ text: word, kind: "plain" });
    }
    last = regex.lastIndex;
  }
  if (last < line.length) {
    tokens.push({ text: line.slice(last), kind: "plain" });
  }
  return tokens;
}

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

export function CodeScreenshotTool() {
  const toast = useToast();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [code, setCode] = useState(sampleCode);
  const [filename, setFilename] = useState("compress.ts");
  const [themeId, setThemeId] = useState<ThemeId>("obsidian");
  const [backdropId, setBackdropId] = useState("orange");
  const [fontSize, setFontSize] = useState(15);
  const [padding, setPadding] = useState(48);
  const [lineNumbers, setLineNumbers] = useState(true);
  const [windowDots, setWindowDots] = useState(true);
  const [exportFormat, setExportFormat] = useState<ExportFormat>("png");
  const [exportScale, setExportScale] = useState<1 | 2 | 3>(2);

  const theme = themes[themeId];
  const backdrop = backdrops.find((b) => b.id === backdropId) ?? backdrops[0];

  const renderCanvas = useCallback(
    (target: HTMLCanvasElement, mult = 1) => {
      const lines = code.replace(/\t/g, "  ").split("\n");
      const tmp = createCanvas(10, 10);
      const mctx = tmp.getContext("2d")!;
      mctx.font = `500 ${fontSize}px 'JetBrains Mono', ui-monospace, monospace`;

      const maxLinePx = Math.max(
        340,
        ...lines.map((l) => mctx.measureText(l).width),
      );
      const gutterW = lineNumbers ? 42 : 0;
      const winW = Math.min(1100, Math.ceil(maxLinePx + gutterW + 56));
      const lineH = Math.round(fontSize * 1.65);
      const headerH = windowDots || filename ? 42 : 0;
      const winH = headerH + lines.length * lineH + 40;
      const W = winW + padding * 2;
      const H = winH + padding * 2;

      target.width = W * mult;
      target.height = H * mult;
      const ctx = target.getContext("2d")!;
      ctx.scale(mult, mult);

      // Gradient backdrop
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, backdrop.c1);
      grad.addColorStop(1, backdrop.c2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Window shadow
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.42)";
      ctx.shadowBlur = 44;
      ctx.shadowOffsetY = 18;
      ctx.fillStyle = theme.bg;
      drawRoundedRect(ctx, padding, padding, winW, winH, 16);
      ctx.fill();
      ctx.restore();

      // Clip window
      ctx.save();
      drawRoundedRect(ctx, padding, padding, winW, winH, 16);
      ctx.clip();

      ctx.fillStyle = theme.bg;
      ctx.fillRect(padding, padding, winW, winH);

      if (headerH > 0) {
        ctx.fillStyle = theme.header;
        ctx.fillRect(padding, padding, winW, headerH);
        if (windowDots) {
          ["#ff5f56", "#ffbd2e", "#27c93f"].forEach((c, idx) => {
            ctx.fillStyle = c;
            ctx.beginPath();
            ctx.arc(padding + 20 + idx * 18, padding + headerH / 2, 5.5, 0, Math.PI * 2);
            ctx.fill();
          });
        }
        if (filename) {
          ctx.fillStyle = theme.muted;
          ctx.textAlign = "center";
          ctx.font = "600 12px 'Plus Jakarta Sans', system-ui, sans-serif";
          ctx.fillText(filename, padding + winW / 2, padding + headerH / 2 + 4);
          ctx.textAlign = "left";
        }
      }

      // Draw code lines
      ctx.font = `500 ${fontSize}px 'JetBrains Mono', ui-monospace, monospace`;
      lines.forEach((line, idx) => {
        const y = padding + headerH + 28 + idx * lineH;
        if (lineNumbers) {
          ctx.fillStyle = theme.muted;
          ctx.textAlign = "right";
          ctx.fillText(String(idx + 1), padding + 36, y);
          ctx.textAlign = "left";
        }
        let x = padding + 24 + gutterW;
        const toks = tokenizeLine(line);
        toks.forEach((tok) => {
          ctx.fillStyle =
            tok.kind === "kw"
              ? theme.kw
              : tok.kind === "str"
                ? theme.str
                : tok.kind === "num"
                  ? theme.num
                  : tok.kind === "fn"
                    ? theme.fn
                    : tok.kind === "cmt"
                      ? theme.cmt
                      : theme.fg;
          ctx.fillText(tok.text, x, y);
          x += ctx.measureText(tok.text).width;
        });
      });

      ctx.restore();

      // Subtle glass rim
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 1.25;
      drawRoundedRect(ctx, padding, padding, winW, winH, 16);
      ctx.stroke();
    },
    [backdrop, code, filename, fontSize, lineNumbers, padding, theme, windowDots],
  );

  useEffect(() => {
    if (canvasRef.current) renderCanvas(canvasRef.current, 1);
  }, [renderCanvas]);

  const handleCopy = async () => {
    const out = createCanvas(10, 10);
    renderCanvas(out, exportScale);
    const blob = await canvasToBlob(out, "image/png");
    const ok = await copyBlobToClipboard(blob);
    toast(ok ? "Copied PNG to clipboard" : "Clipboard image copy unsupported");
  };

  const handleExport = async () => {
    const out = createCanvas(10, 10);
    renderCanvas(out, exportScale);
    if (exportFormat === "pdf") {
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({
        orientation: out.width >= out.height ? "landscape" : "portrait",
        unit: "px",
        format: [out.width, out.height],
      });
      pdf.addImage(out.toDataURL("image/png"), "PNG", 0, 0, out.width, out.height);
      pdf.save("code-snippet.pdf");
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
    await downloadBlob(blob, `code-snippet.${exportFormat}`);
    toast(`Downloaded ${exportFormat.toUpperCase()} (${exportScale}×)`);
  };

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="Live code graphic"
            meta="WYSIWYG canvas render — exports up to 3× Retina HD"
            actions={
              <div className="flex flex-wrap items-center gap-1.5">
                <button type="button" className="btn btn-sm" onClick={handleCopy}>
                  <Clipboard className="h-3.5 w-3.5" /> Copy image
                </button>
                <button type="button" className="btn btn-accent btn-sm" onClick={handleExport}>
                  <Download className="h-3.5 w-3.5" /> Export {exportFormat.toUpperCase()}
                </button>
              </div>
            }
            footer={<PreviewFooter>Rendered locally via Canvas · Zero uploads</PreviewFooter>}
          >
            <div className="dot-grid flex items-center justify-center overflow-x-auto rounded-xl border border-line bg-stage p-3 sm:p-5">
              <canvas
                ref={canvasRef}
                className="max-h-[58vh] w-auto max-w-full rounded-lg shadow-lg"
                aria-label="Code screenshot preview"
              />
            </div>
          </PreviewCard>

          <PreviewCard title="Source code" meta="Edit directly below — preview updates live">
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              rows={9}
              spellCheck={false}
              aria-label="Code snippet"
              className="input font-mono text-[12.5px] leading-relaxed"
            />
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="Snippet styling"
          subtitle="Theme, backdrop & export"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setCode(sampleCode);
                setFilename("compress.ts");
                setThemeId("obsidian");
                setBackdropId("orange");
                setFontSize(15);
                setPadding(48);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Window & editor">
            <div className="space-y-1.5">
              <label className="field-label">Filename label</label>
              <input
                className="input text-xs"
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                placeholder="app.tsx"
              />
            </div>
            <div className="space-y-1.5">
              <span className="field-label">Syntax theme</span>
              <Segmented
                value={themeId}
                onChange={setThemeId}
                options={[
                  { value: "obsidian", label: "Obsidian" },
                  { value: "midnight", label: "Night" },
                  { value: "ember", label: "Ember" },
                  { value: "light", label: "Light" },
                ]}
              />
            </div>
            <Slider label="Font size" value={fontSize} min={11} max={22} unit="px" onChange={setFontSize} />
            <Slider label="Padding" value={padding} min={16} max={96} unit="px" onChange={setPadding} />
            <Toggle label="Show line numbers" checked={lineNumbers} onChange={setLineNumbers} />
            <Toggle label="macOS window controls" checked={windowDots} onChange={setWindowDots} />
          </ControlSection>

          <ControlSection title="Backdrop gradient">
            <div className="grid grid-cols-3 gap-2">
              {backdrops.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  title={b.name}
                  onClick={() => setBackdropId(b.id)}
                  className={cn(
                    "h-9 rounded-lg border transition hover:scale-105",
                    backdropId === b.id ? "ring-2 ring-accent ring-offset-2 ring-offset-panel" : "border-black/15",
                  )}
                  style={{ background: `linear-gradient(135deg, ${b.c1}, ${b.c2})` }}
                />
              ))}
            </div>
          </ControlSection>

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
            <button type="button" onClick={handleExport} className="btn btn-accent w-full">
              <Download className="h-4 w-4" />
              Download {exportFormat.toUpperCase()} ({exportScale}×)
            </button>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
