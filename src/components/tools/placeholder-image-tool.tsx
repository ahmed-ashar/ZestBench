"use client";

import { Copy, Download, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ColorField,
  CopyButton,
  NumberField,
  Segmented,
  SelectField,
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
import { canvasToBlob, copyBlobToClipboard, createCanvas, downloadBlob } from "@/lib/image";

const fonts = [
  { label: "Manrope", value: '"Manrope", system-ui, sans-serif' },
  { label: "Instrument Serif", value: '"Instrument Serif", Georgia, serif' },
  { label: "JetBrains Mono", value: '"JetBrains Mono", monospace' },
  { label: "Georgia", value: "Georgia, serif" },
  { label: "Arial Black", value: '"Arial Black", Impact, sans-serif' },
];

const sizes = [
  { label: "OG 1200×630", width: 1200, height: 630 },
  { label: "Square 1080", width: 1080, height: 1080 },
  { label: "HD 1920×1080", width: 1920, height: 1080 },
  { label: "Story 1080×1920", width: 1080, height: 1920 },
  { label: "Card 800×600", width: 800, height: 600 },
  { label: "Thumb 300×300", width: 300, height: 300 },
];

export function PlaceholderImageTool() {
  const [width, setWidth] = useState(1200);
  const [height, setHeight] = useState(630);
  const [bgType, setBgType] = useState<"solid" | "gradient">("gradient");
  const [colorA, setColorA] = useState("#4b3bff");
  const [colorB, setColorB] = useState("#ff6a3d");
  const [text, setText] = useState("1200 × 630");
  const [subtext, setSubtext] = useState("Placeholder image");
  const [font, setFont] = useState(fonts[0].value);
  const [fontSize, setFontSize] = useState(72);
  const [weight, setWeight] = useState(700);
  const [textColor, setTextColor] = useState("#ffffff");
  const [transparent, setTransparent] = useState(false);
  const [format, setFormat] = useState("png");
  const [quality, setQuality] = useState(92);
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = Math.max(16, Math.round(width));
    canvas.height = Math.max(16, Math.round(height));
    const context = canvas.getContext("2d");
    if (!context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (!transparent) {
      if (bgType === "gradient") {
        const gradient = context.createLinearGradient(0, 0, canvas.width, canvas.height);
        gradient.addColorStop(0, colorA);
        gradient.addColorStop(1, colorB);
        context.fillStyle = gradient;
      } else {
        context.fillStyle = colorA;
      }
      context.fillRect(0, 0, canvas.width, canvas.height);
    }

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const maxWidth = canvas.width * 0.86;
    let size = fontSize * (Math.min(canvas.width, canvas.height) / 630);
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = textColor;
    do {
      context.font = `${weight} ${size}px ${font}`;
      size *= 0.94;
    } while (context.measureText(text || " ").width > maxWidth && size > 10);
    context.fillText(text, centerX, centerY - (subtext ? size * 0.24 : 0), maxWidth);
    if (subtext) {
      context.globalAlpha = 0.68;
      context.font = `600 ${Math.max(10, size * 0.22)}px ${font}`;
      context.fillText(subtext, centerX, centerY + size * 0.7, maxWidth);
      context.globalAlpha = 1;
    }
  }, [bgType, colorA, colorB, font, fontSize, height, subtext, text, textColor, transparent, weight, width]);

  useEffect(() => {
    draw();
    if (document.fonts?.ready) {
      void document.fonts.ready.then(draw);
    }
  }, [draw]);

  const exportImage = async (copy = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const mime = format === "jpg" ? "image/jpeg" : format === "webp" ? "image/webp" : "image/png";
    let target = canvas;
    if (!copy && format === "jpg") {
      target = createCanvas(canvas.width, canvas.height);
      const context = target.getContext("2d");
      if (context) {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, target.width, target.height);
        context.drawImage(canvas, 0, 0);
      }
    }
    const blob = await canvasToBlob(copy ? canvas : target, copy ? "image/png" : mime, quality / 100);
    if (copy) {
      const ok = await copyBlobToClipboard(blob);
      setCopied(ok);
      setTimeout(() => setCopied(false), 1500);
      return;
    }
    await downloadBlob(blob, `placeholder-${width}x${height}.${format === "jpg" ? "jpg" : format}`);
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          meta={`${width} × ${height}px · ${format.toUpperCase()} · ${transparent ? "transparent" : bgType}`}
          actions={
            <>
              <button type="button" className="btn btn-sm" onClick={() => void exportImage(true)}>
                <Copy className="h-3.5 w-3.5" /> {copied ? "Copied" : "Copy image"}
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => void exportImage()}>
                <Download className="h-3.5 w-3.5" /> Download
              </button>
            </>
          }
          footer={<PreviewFooter>Rendered at full resolution on a local canvas.</PreviewFooter>}
        >
          <div className={`flex min-h-[320px] items-center justify-center overflow-hidden rounded-xl border border-line p-3 ${transparent ? "checker" : "bg-panel-2"}`}>
            <canvas ref={canvasRef} className="h-auto max-h-[430px] w-auto max-w-full rounded-md shadow-sm" aria-label="Placeholder preview" />
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[
              ["Width", `${width}px`],
              ["Height", `${height}px`],
              ["Ratio", `${(width / height).toFixed(2)}:1`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg border border-line bg-panel px-2.5 py-2">
                <p className="text-[8.5px] font-bold uppercase tracking-wider text-muted">{label}</p>
                <p className="mt-0.5 font-mono text-[11px] font-bold">{value}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {sizes.map((preset) => (
              <button
                key={preset.label}
                type="button"
                className="chip hover:border-line-strong hover:text-ink"
                onClick={() => {
                  setWidth(preset.width);
                  setHeight(preset.height);
                  setText(`${preset.width} × ${preset.height}`);
                }}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </PreviewCard>
      }
      controls={
        <ControlCard subtitle="Exact-size images for layouts and mockups.">
          <ControlSection title="Dimensions">
            <div className="grid grid-cols-2 gap-2">
              <NumberField label="Width" value={width} min={16} max={5000} unit="px" onChange={setWidth} />
              <NumberField label="Height" value={height} min={16} max={5000} unit="px" onChange={setHeight} />
            </div>
            <button
              type="button"
              className="btn btn-sm w-full"
              onClick={() => setText(`${width} × ${height}`)}
            >
              Use dimensions as label
            </button>
          </ControlSection>

          <ControlSection title="Background">
            <Segmented
              value={bgType}
              onChange={setBgType}
              options={[
                { value: "gradient", label: "Gradient" },
                { value: "solid", label: "Solid" },
              ]}
              ariaLabel="Background type"
            />
            <ColorField label={bgType === "gradient" ? "Gradient start" : "Background color"} value={colorA} onChange={setColorA} />
            {bgType === "gradient" ? <ColorField label="Gradient end" value={colorB} onChange={setColorB} /> : null}
            <Toggle label="Transparent background" checked={transparent} onChange={setTransparent} hint="PNG and WebP only" />
          </ControlSection>

          <ControlSection title="Text">
            <label className="space-y-1.5">
              <span className="field-label">Main label</span>
              <input className="input" value={text} onChange={(event) => setText(event.target.value)} />
            </label>
            <label className="space-y-1.5">
              <span className="field-label">Subtext</span>
              <input className="input" value={subtext} onChange={(event) => setSubtext(event.target.value)} placeholder="Optional" />
            </label>
            <SelectField label="Font" value={font} onChange={setFont} options={fonts.map((item) => ({ value: item.value, label: item.label }))} />
            <div className="grid grid-cols-2 gap-2">
              <Slider label="Size" value={fontSize} min={16} max={180} unit="px" onChange={setFontSize} compact />
              <Slider label="Weight" value={weight} min={300} max={900} step={100} onChange={setWeight} compact />
            </div>
            <ColorField label="Text color" value={textColor} onChange={setTextColor} />
          </ControlSection>

          <ControlSection title="Export">
            <SelectField
              label="Format"
              value={format}
              onChange={setFormat}
              options={[
                { value: "png", label: "PNG — supports transparency" },
                { value: "jpg", label: "JPG — smaller" },
                { value: "webp", label: "WebP — web-ready" },
              ]}
            />
            {format !== "png" ? (
              <Slider label="Quality" value={quality} min={20} max={100} unit="%" onChange={setQuality} />
            ) : null}
            <button type="button" className="btn btn-primary w-full" onClick={() => void exportImage()}>
              <Download className="h-4 w-4" /> Download {format.toUpperCase()}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm w-full"
              onClick={() => {
                setWidth(1200);
                setHeight(630);
                setBgType("gradient");
                setColorA("#4b3bff");
                setColorB("#ff6a3d");
                setText("1200 × 630");
                setSubtext("Placeholder image");
                setFontSize(72);
                setTransparent(false);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
