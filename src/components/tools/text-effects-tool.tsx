"use client";

import { Download, RotateCcw } from "lucide-react";
import { useRef, useState } from "react";
import {
  CodeBlock,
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
import { canvasToBlob, createCanvas, downloadBlob } from "@/lib/image";

const fonts = [
  { label: "Instrument Serif", value: '"Instrument Serif", Georgia, serif' },
  { label: "Manrope", value: '"Manrope", system-ui, sans-serif' },
  { label: "Georgia", value: 'Georgia, "Times New Roman", serif' },
  { label: "JetBrains Mono", value: '"JetBrains Mono", ui-monospace, monospace' },
  { label: "Arial Black", value: '"Arial Black", Impact, sans-serif' },
  { label: "Trebuchet", value: '"Trebuchet MS", sans-serif' },
];

export function TextEffectsTool() {
  const [text, setText] = useState("Make it loud.");
  const [font, setFont] = useState(fonts[0].value);
  const [size, setSize] = useState(72);
  const [weight, setWeight] = useState(700);
  const [tracking, setTracking] = useState(-2);
  const [lineHeight, setLineHeight] = useState(1);
  const [fillType, setFillType] = useState<"solid" | "gradient">("gradient");
  const [colorA, setColorA] = useState("#4b3bff");
  const [colorB, setColorB] = useState("#ff6a3d");
  const [angle, setAngle] = useState(120);
  const [strokeWidth, setStrokeWidth] = useState(0);
  const [strokeColor, setStrokeColor] = useState("#15140f");
  const [shadowX, setShadowX] = useState(0);
  const [shadowY, setShadowY] = useState(8);
  const [shadowBlur, setShadowBlur] = useState(22);
  const [shadowColor, setShadowColor] = useState("#15140f");
  const [shadowOpacity, setShadowOpacity] = useState(22);
  const [bg, setBg] = useState("#fff8f1");
  const [transparent, setTransparent] = useState(false);
  const [format, setFormat] = useState("png");
  const downloadRef = useRef<HTMLDivElement>(null);

  const gradient = `linear-gradient(${angle}deg, ${colorA}, ${colorB})`;
  const textFill =
    fillType === "gradient"
      ? {
          backgroundImage: gradient,
          WebkitBackgroundClip: "text" as const,
          backgroundClip: "text" as const,
          color: "transparent",
        }
      : { color: colorA };
  const textShadow =
    shadowBlur > 0 || shadowX !== 0 || shadowY !== 0
      ? `${shadowX}px ${shadowY}px ${shadowBlur}px ${shadowColor}${Math.round((shadowOpacity / 100) * 255)
          .toString(16)
          .padStart(2, "0")}`
      : "none";

  const css = `font-family: ${font};
font-size: ${size}px;
font-weight: ${weight};
letter-spacing: ${tracking}px;
line-height: ${lineHeight};
${fillType === "gradient" ? `background-image: ${gradient};\n-webkit-background-clip: text;\nbackground-clip: text;\ncolor: transparent;` : `color: ${colorA};`}
${strokeWidth > 0 ? `-webkit-text-stroke: ${strokeWidth}px ${strokeColor};` : ""}
${textShadow !== "none" ? `text-shadow: ${textShadow};` : ""}`;

  const stageStyle = {
    background: transparent ? "transparent" : bg,
    ...(transparent ? { backgroundImage: "linear-gradient(45deg,#e6e6e6 25%,transparent 25%),linear-gradient(-45deg,#e6e6e6 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#e6e6e6 75%),linear-gradient(-45deg,transparent 75%,#e6e6e6 75%)", backgroundSize: "18px 18px", backgroundPosition: "0 0,0 9px,9px -9px,-9px 0" } : {}),
  } as React.CSSProperties;

  const download = async () => {
    const canvas = createCanvas(1600, 900);
    const context = canvas.getContext("2d");
    if (!context) return;
    if (!transparent) {
      context.fillStyle = bg;
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    const scale = 2;
    context.font = `${weight} ${size * scale}px ${font}`;
    (context as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${tracking * scale}px`;
    const metrics = context.measureText(text || "Text");
    const textWidth = metrics.width;
    const x = canvas.width / 2;
    const y = canvas.height / 2;
    context.textAlign = "center";
    context.textBaseline = "middle";
    if (textShadow !== "none") {
      context.shadowColor = `${shadowColor}${Math.round((shadowOpacity / 100) * 255).toString(16).padStart(2, "0")}`;
      context.shadowBlur = shadowBlur * scale;
      context.shadowOffsetX = shadowX * scale;
      context.shadowOffsetY = shadowY * scale;
    }
    if (fillType === "gradient") {
      const radians = (angle * Math.PI) / 180;
      const half = textWidth / 2;
      const gradientFill = context.createLinearGradient(
        x - Math.cos(radians) * half,
        y - Math.sin(radians) * half,
        x + Math.cos(radians) * half,
        y + Math.sin(radians) * half,
      );
      gradientFill.addColorStop(0, colorA);
      gradientFill.addColorStop(1, colorB);
      context.fillStyle = gradientFill;
    } else {
      context.fillStyle = colorA;
    }
    if (strokeWidth > 0) {
      context.strokeStyle = strokeColor;
      context.lineWidth = strokeWidth * 2 * scale;
      context.strokeText(text || "Text", x, y);
    }
    context.fillText(text || "Text", x, y);
    const blob = await canvasToBlob(
      canvas,
      format === "jpg" ? "image/jpeg" : format === "webp" ? "image/webp" : "image/png",
      0.94,
    );
    await downloadBlob(blob, `text-effect.${format === "jpg" ? "jpg" : format}`);
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          meta={`${fillType} fill · ${strokeWidth > 0 ? `${strokeWidth}px stroke` : "no stroke"}`}
          actions={
            <>
              <CopyButton text={css} label="Copy CSS" />
              <button type="button" className="btn btn-primary btn-sm" onClick={() => void download()}>
                <Download className="h-3.5 w-3.5" /> PNG
              </button>
            </>
          }
          footer={<PreviewFooter>The CSS is real — paste it onto any heading.</PreviewFooter>}
        >
          <div ref={downloadRef} className="flex min-h-[300px] items-center justify-center overflow-hidden rounded-xl border border-line p-6 text-center" style={stageStyle}>
            <div
              style={{
                fontFamily: font,
                fontSize: `clamp(28px, ${size / 12}vw, ${size}px)`,
                fontWeight: weight,
                letterSpacing: `${tracking}px`,
                lineHeight,
                ...textFill,
                WebkitTextStroke: strokeWidth > 0 ? `${strokeWidth}px ${strokeColor}` : undefined,
                textShadow: textShadow === "none" ? undefined : textShadow,
                maxWidth: "100%",
                overflowWrap: "anywhere",
              }}
            >
              {text || "Type something"}
            </div>
          </div>
          <div className="mt-4">
            <CodeBlock label="CSS" code={css} maxHeight={180} />
          </div>
        </PreviewCard>
      }
      controls={
        <ControlCard subtitle="Type that earns the headline.">
          <ControlSection title="Text">
            <label className="space-y-1.5">
              <span className="field-label">Preview text</span>
              <textarea
                className="input min-h-[68px] resize-y"
                value={text}
                onChange={(event) => setText(event.target.value)}
                rows={2}
              />
            </label>
            <SelectField label="Font family" value={font} onChange={setFont} options={fonts.map((item) => ({ value: item.value, label: item.label }))} />
            <Slider label="Font size" value={size} min={16} max={140} unit="px" onChange={setSize} />
            <Slider label="Weight" value={weight} min={100} max={900} step={100} onChange={setWeight} />
            <div className="grid grid-cols-2 gap-2">
              <Slider label="Tracking" value={tracking} min={-12} max={20} unit="px" onChange={setTracking} compact />
              <Slider label="Line height" value={lineHeight} min={0.8} max={2} step={0.05} onChange={setLineHeight} compact />
            </div>
          </ControlSection>

          <ControlSection title="Fill">
            <Segmented
              value={fillType}
              onChange={setFillType}
              options={[
                { value: "gradient", label: "Gradient" },
                { value: "solid", label: "Solid" },
              ]}
              ariaLabel="Fill type"
            />
            <ColorField label={fillType === "gradient" ? "Gradient start" : "Text color"} value={colorA} onChange={setColorA} />
            {fillType === "gradient" ? (
              <>
                <ColorField label="Gradient end" value={colorB} onChange={setColorB} />
                <Slider label="Gradient angle" value={angle} min={0} max={360} unit="°" onChange={setAngle} />
              </>
            ) : null}
          </ControlSection>

          <ControlSection title="Stroke">
            <Slider label="Stroke width" value={strokeWidth} min={0} max={8} unit="px" onChange={setStrokeWidth} />
            {strokeWidth > 0 ? <ColorField label="Stroke color" value={strokeColor} onChange={setStrokeColor} /> : null}
          </ControlSection>

          <ControlSection title="Shadow">
            <div className="grid grid-cols-2 gap-2">
              <Slider label="X" value={shadowX} min={-40} max={40} unit="px" onChange={setShadowX} compact />
              <Slider label="Y" value={shadowY} min={-40} max={40} unit="px" onChange={setShadowY} compact />
            </div>
            <Slider label="Blur" value={shadowBlur} min={0} max={80} unit="px" onChange={setShadowBlur} />
            <ColorField label="Shadow color" value={shadowColor} onChange={setShadowColor} />
            <Slider label="Shadow opacity" value={shadowOpacity} min={0} max={100} unit="%" onChange={setShadowOpacity} />
          </ControlSection>

          <ControlSection title="Canvas">
            <ColorField label="Background" value={bg} onChange={setBg} />
            <Toggle label="Transparent background" checked={transparent} onChange={setTransparent} />
            <SelectField
              label="Format"
              value={format}
              onChange={setFormat}
              options={[
                { value: "png", label: "PNG" },
                { value: "jpg", label: "JPG" },
                { value: "webp", label: "WebP" },
              ]}
            />
            <button type="button" className="btn btn-primary w-full" onClick={() => void download()}>
              <Download className="h-4 w-4" /> Download preview
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm w-full"
              onClick={() => {
                setText("Make it loud.");
                setFont(fonts[0].value);
                setSize(72);
                setWeight(700);
                setTracking(-2);
                setLineHeight(1);
                setFillType("gradient");
                setColorA("#4b3bff");
                setColorB("#ff6a3d");
                setAngle(120);
                setStrokeWidth(0);
                setShadowX(0);
                setShadowY(8);
                setShadowBlur(22);
                setShadowOpacity(22);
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
