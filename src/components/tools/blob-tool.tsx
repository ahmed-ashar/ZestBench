"use client";

import { Download, RotateCcw, Shuffle } from "lucide-react";
import { useMemo, useState } from "react";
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
import { clamp, downloadText, round, seededRandom } from "@/lib/utils";
import { canvasToBlob, createCanvas, downloadBlob, svgToDataUrl as imageSvgToDataUrl } from "@/lib/image";

type Point = { x: number; y: number };

function makePoints(count: number, randomness: number, seed: number): Point[] {
  const random = seededRandom(seed);
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
    const jitter = 1 + (random() - 0.5) * 2 * (randomness / 100);
    const radius = 140 * jitter;
    return {
      x: 200 + Math.cos(angle) * radius,
      y: 200 + Math.sin(angle) * radius,
    };
  });
}

function buildPath(points: Point[], smoothness: number): string {
  if (points.length < 3) return "";
  const tension = (0.25 + (smoothness / 100) * 1.15) / 6;
  let path = `M ${round(points[0].x)} ${round(points[0].y)}`;
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index];
    const next = points[(index + 1) % points.length];
    const previous = points[(index - 1 + points.length) % points.length];
    const afterNext = points[(index + 2) % points.length];
    const control1 = {
      x: current.x + (next.x - previous.x) * tension,
      y: current.y + (next.y - previous.y) * tension,
    };
    const control2 = {
      x: next.x - (afterNext.x - current.x) * tension,
      y: next.y - (afterNext.y - current.y) * tension,
    };
    path += ` C ${round(control1.x)} ${round(control1.y)}, ${round(control2.x)} ${round(control2.y)}, ${round(next.x)} ${round(next.y)}`;
  }
  return `${path} Z`;
}

export function BlobTool() {
  const [count, setCount] = useState(6);
  const [randomness, setRandomness] = useState(38);
  const [smoothness, setSmoothness] = useState(72);
  const [seed, setSeed] = useState(1337);
  const [fillType, setFillType] = useState<"solid" | "gradient">("gradient");
  const [colorA, setColorA] = useState("#4b3bff");
  const [colorB, setColorB] = useState("#ff6a3d");
  const [strokeWidth, setStrokeWidth] = useState(0);
  const [strokeColor, setStrokeColor] = useState("#15140f");
  const [transparent, setTransparent] = useState(false);
  const [width, setWidth] = useState(800);
  const [height, setHeight] = useState(800);
  const [format, setFormat] = useState("png");

  const points = useMemo(() => makePoints(count, randomness, seed), [count, randomness, seed]);
  const path = useMemo(() => buildPath(points, smoothness), [points, smoothness]);
  const gradientId = `blob-${seed}-${count}`;

  const svg = useMemo(() => {
    const fill = fillType === "gradient" ? `url(#${gradientId})` : colorA;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 400 400"><defs><linearGradient id="${gradientId}" x1="0" y1="0" x2="400" y2="400" gradientUnits="userSpaceOnUse"><stop stop-color="${colorA}"/><stop offset="1" stop-color="${colorB}"/></linearGradient></defs><path d="${path}" fill="${fill}"${strokeWidth > 0 ? ` stroke="${strokeColor}" stroke-width="${strokeWidth}"` : ""}/></svg>`;
  }, [colorA, colorB, fillType, gradientId, height, path, strokeColor, strokeWidth, width]);

  const download = async () => {
    if (format === "svg") {
      downloadText(svg, "blob.svg", "image/svg+xml");
      return;
    }
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const next = new Image();
      next.onload = () => resolve(next);
      next.onerror = () => reject(new Error("The blob could not be rendered."));
      next.src = imageSvgToDataUrl(svg);
    });
    const canvas = createCanvas(width, height);
    const context = canvas.getContext("2d");
    if (!context) return;
    if (!transparent) {
      context.fillStyle = "#fff8f1";
      context.fillRect(0, 0, width, height);
    }
    context.drawImage(image, 0, 0, width, height);
    const blob = await canvasToBlob(canvas, format === "jpg" ? "image/jpeg" : "image/png", 0.94);
    await downloadBlob(blob, `blob.${format === "jpg" ? "jpg" : "png"}`);
  };

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            meta={`${count} points · seed ${seed}`}
            actions={
              <>
                <CopyButton text={svg} label="Copy SVG" />
                <button type="button" className="btn btn-primary btn-sm" onClick={() => void download()}>
                  <Download className="h-3.5 w-3.5" /> Download
                </button>
              </>
            }
            footer={<PreviewFooter>Smooth cubic curves, generated from a reproducible seed.</PreviewFooter>}
          >
            <div className={`flex min-h-[300px] items-center justify-center rounded-xl border border-line p-6 ${transparent ? "checker" : "bg-panel-2"}`}>
              <div
                className="aspect-square w-full max-w-[340px]"
                dangerouslySetInnerHTML={{ __html: svg.replace(`width="${width}" height="${height}"`, 'width="100%" height="100%"') }}
              />
            </div>
            <div className="mt-4">
              <CodeBlock label="SVG" code={svg} maxHeight={120} />
            </div>
          </PreviewCard>

          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ["Points", String(count), "Curve anchors"],
              ["Randomness", `${randomness}%`, "Silhouette variance"],
              ["Smoothness", `${smoothness}%`, "Curve tension"],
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
        <ControlCard subtitle="Tune the shape, then export a clean vector.">
          <ControlSection title="Shape">
            <Slider label="Anchor points" value={count} min={3} max={12} onChange={setCount} />
            <Slider label="Randomness" value={randomness} min={0} max={90} unit="%" onChange={setRandomness} />
            <Slider label="Smoothness" value={smoothness} min={0} max={100} unit="%" onChange={setSmoothness} />
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <NumberField label="Seed" value={seed} min={1} max={999999} onChange={setSeed} />
              <button type="button" className="btn btn-sm self-end" onClick={() => setSeed(Math.floor(Math.random() * 999999) + 1)} title="New random seed">
                <Shuffle className="h-3.5 w-3.5" />
              </button>
            </div>
            <button type="button" className="btn btn-sm w-full" onClick={() => setSeed(Math.floor(Math.random() * 999999) + 1)}>
              <Shuffle className="h-3.5 w-3.5" /> Generate new blob
            </button>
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
            <ColorField label={fillType === "gradient" ? "Gradient start" : "Fill color"} value={colorA} onChange={setColorA} />
            {fillType === "gradient" ? <ColorField label="Gradient end" value={colorB} onChange={setColorB} /> : null}
            <Slider label="Outline width" value={strokeWidth} min={0} max={12} unit="px" onChange={setStrokeWidth} />
            {strokeWidth > 0 ? <ColorField label="Outline color" value={strokeColor} onChange={setStrokeColor} /> : null}
            <Toggle label="Transparent canvas" checked={transparent} onChange={setTransparent} hint="PNG/SVG only" />
          </ControlSection>

          <ControlSection title="Export">
            <SelectField
              label="Format"
              value={format}
              onChange={setFormat}
              options={[
                { value: "png", label: "PNG" },
                { value: "jpg", label: "JPG" },
                { value: "svg", label: "SVG — vector" },
              ]}
            />
            <div className="grid grid-cols-2 gap-2">
              <NumberField label="Width" value={width} min={64} max={4000} unit="px" onChange={setWidth} />
              <NumberField label="Height" value={height} min={64} max={4000} unit="px" onChange={setHeight} />
            </div>
            <button type="button" className="btn btn-primary w-full" onClick={() => void download()}>
              <Download className="h-4 w-4" /> Download {format.toUpperCase()}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm w-full"
              onClick={() => {
                setCount(6);
                setRandomness(38);
                setSmoothness(72);
                setSeed(1337);
                setColorA("#4b3bff");
                setColorB("#ff6a3d");
                setStrokeWidth(0);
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
