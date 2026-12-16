"use client";

import { Check, Download, Image as ImageIcon, RotateCcw, Upload } from "lucide-react";
import JSZip from "jszip";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CodeBlock,
  ColorField,
  CopyButton,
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
  useImageFile,
} from "@/components/tools/shared";
import { buildIco, canvasToBlob, createCanvas, downloadBlob, fileToDataUrl, pngBytes } from "@/lib/image";
import { downloadText, round } from "@/lib/utils";

type Mode = "text" | "emoji" | "image";
type Shape = "app" | "square" | "circle" | "none";
type BgType = "solid" | "gradient" | "transparent";
type SnippetTab = "html" | "next" | "manifest";

const fonts = [
  { label: "Manrope", value: "Manrope" },
  { label: "Instrument Serif", value: "Instrument Serif" },
  { label: "JetBrains Mono", value: "JetBrains Mono" },
  { label: "Georgia", value: "Georgia" },
  { label: "Arial Black", value: "Arial Black" },
  { label: "Trebuchet MS", value: "Trebuchet MS" },
  { label: "Brush Script", value: "Brush Script MT" },
  { label: "Impact", value: "Impact" },
];

const themes = [
  { name: "Indigo", a: "#4b3bff", b: "#8b5cf6", text: "#ffffff" },
  { name: "Brand", a: "#e74669", b: "#ff8b67", text: "#ffffff" },
  { name: "Midnight", a: "#111827", b: "#374151", text: "#f9fafb" },
  { name: "Emerald", a: "#047857", b: "#34d399", text: "#062f24" },
  { name: "Sunset", a: "#f97316", b: "#e11d48", text: "#ffffff" },
  { name: "Ocean", a: "#0e7490", b: "#38bdf8", text: "#041e25" },
  { name: "Rose", a: "#fecdd3", b: "#f43f5e", text: "#4c0519" },
  { name: "Amber", a: "#fde68a", b: "#f59e0b", text: "#451a03" },
  { name: "Slate", a: "#f1f5f9", b: "#94a3b8", text: "#0f172a" },
  { name: "Lime", a: "#d9f24b", b: "#84cc16", text: "#14200a" },
];

const displaySizes = [
  { size: 16, label: "Browser tab" },
  { size: 32, label: "Retina tab" },
  { size: 48, label: "Desktop shortcut" },
  { size: 180, label: "Apple Touch" },
  { size: 192, label: "Android icon" },
  { size: 512, label: "PWA splash" },
];

export function FaviconTool() {
  const toast = useToast();
  const [mode, setMode] = useState<Mode>("text");
  const [text, setText] = useState("FB");
  const [emoji, setEmoji] = useState("⚡");
  const [font, setFont] = useState("Manrope");
  const [weight, setWeight] = useState(800);
  const [fontSize, setFontSize] = useState(52);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [shape, setShape] = useState<Shape>("app");
  const [radius, setRadius] = useState(24);
  const [bgType, setBgType] = useState<BgType>("gradient");
  const [colorA, setColorA] = useState("#4b3bff");
  const [colorB, setColorB] = useState("#8b5cf6");
  const [textColor, setTextColor] = useState("#ffffff");
  const [borderEnabled, setBorderEnabled] = useState(false);
  const [borderWidth, setBorderWidth] = useState(2);
  const [borderColor, setBorderColor] = useState("#ffffff");
  const [appName, setAppName] = useState("ZestBench App");
  const [shortName, setShortName] = useState("ZestBench");
  const [snippetTab, setSnippetTab] = useState<SnippetTab>("html");
  const [masterUrl, setMasterUrl] = useState("");
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [imageDataUrl, setImageDataUrl] = useState("");
  const imageState = useImageFile();
  const imageRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    imageRef.current = imageState.image;
  }, [imageState.image]);

  useEffect(() => {
    let cancelled = false;
    if (!imageState.file) {
      setImageDataUrl("");
      return;
    }
    void fileToDataUrl(imageState.file).then((data) => {
      if (!cancelled) setImageDataUrl(data);
    });
    return () => {
      cancelled = true;
    };
  }, [imageState.file]);

  const rounded = shape === "circle" || shape === "app" || (shape === "square" && radius > 0);
  const shapePath = useCallback(
    (context: CanvasRenderingContext2D, size: number) => {
      context.beginPath();
      if (shape === "none") return false;
      if (shape === "circle") {
        context.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
        return true;
      }
      const r = shape === "square" ? 0 : (size * Math.min(50, radius)) / 100;
      if (r <= 0) {
        context.rect(0, 0, size, size);
      } else {
        context.moveTo(r, 0);
        context.lineTo(size - r, 0);
        context.quadraticCurveTo(size, 0, size, r);
        context.lineTo(size, size - r);
        context.quadraticCurveTo(size, size, size - r, size);
        context.lineTo(r, size);
        context.quadraticCurveTo(0, size, 0, size - r);
        context.lineTo(0, r);
        context.quadraticCurveTo(0, 0, r, 0);
      }
      return true;
    },
    [radius, shape],
  );

  const renderIcon = useCallback(
    (size: number): HTMLCanvasElement => {
      const canvas = createCanvas(size, size);
      const context = canvas.getContext("2d");
      if (!context) return canvas;
      context.clearRect(0, 0, size, size);

      const hasShape = shape !== "none";
      if (hasShape) {
        if (bgType === "gradient") {
          const gradient = context.createLinearGradient(0, 0, size, size);
          gradient.addColorStop(0, colorA);
          gradient.addColorStop(1, colorB);
          context.fillStyle = gradient;
        } else if (bgType === "solid") {
          context.fillStyle = colorA;
        } else {
          context.fillStyle = "transparent";
        }
        if (bgType !== "transparent") {
          shapePath(context, size);
          context.fill();
        }
      }

      if (hasShape && borderEnabled && borderWidth > 0) {
        const line = Math.max(1, (borderWidth * size) / 512);
        shapePath(context, size);
        context.strokeStyle = borderColor;
        context.lineWidth = line;
        context.stroke();
      }

      context.save();
      if (hasShape) {
        shapePath(context, size);
        context.clip();
      }
      const x = size / 2 + (size * offsetX) / 100;
      const y = size / 2 + (size * offsetY) / 100;
      if (mode === "image") {
        if (imageRef.current) {
          const padding = size * 0.1;
          const avail = size - padding * 2;
          const scale = Math.min(avail / imageRef.current.width, avail / imageRef.current.height);
          const width = imageRef.current.width * scale;
          const height = imageRef.current.height * scale;
          context.drawImage(imageRef.current, x - width / 2, y - height / 2, width, height);
        } else {
          context.fillStyle = textColor;
          context.font = `800 ${size * 0.4}px Manrope, sans-serif`;
          context.textAlign = "center";
          context.textBaseline = "middle";
          context.fillText("?", x, y);
        }
      } else if (mode === "emoji") {
        context.font = `${size * 0.6}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText(emoji || "⚡", x, y);
      } else {
        const label = (text || "F").slice(0, 4);
        let px = (size * fontSize) / 100;
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillStyle = textColor;
        context.font = `${weight} ${px}px "${font}", sans-serif`;
        const maxWidth = size * 0.84;
        while (context.measureText(label).width > maxWidth && px > size * 0.12) {
          px *= 0.94;
          context.font = `${weight} ${px}px "${font}", sans-serif`;
        }
        context.fillText(label, x, y, maxWidth);
      }
      context.restore();
      return canvas;
    },
    [bgType, borderColor, borderEnabled, borderWidth, colorA, colorB, emoji, font, fontSize, imageState.image, mode, offsetX, offsetY, shape, shapePath, text, textColor, weight],
  );

  useEffect(() => {
    let cancelled = false;
    const renderAll = () => {
      if (cancelled) return;
      const master = renderIcon(512);
      setMasterUrl(master.toDataURL("image/png"));
      const next: Record<number, string> = {};
      for (const item of displaySizes) {
        next[item.size] = renderIcon(item.size).toDataURL("image/png");
      }
      setThumbs(next);
    };
    renderAll();
    if (document.fonts?.ready) {
      void document.fonts.ready.then(renderAll);
    }
    return () => {
      cancelled = true;
    };
  }, [renderIcon]);

  const htmlSnippet = `<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" sizes="any" type="image/svg+xml">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">`;

  const nextSnippet = `import type { Metadata } from "next";

export const metadata: Metadata = {
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
    other: [{ rel: "manifest", url: "/site.webmanifest" }],
  },
};`;

  const manifest = useMemo(
    () =>
      JSON.stringify(
        {
          name: appName || "My App",
          short_name: shortName || "App",
          description: "Generated with the ZestBench Favicon Generator",
          start_url: "/",
          display: "standalone",
          background_color: "#ffffff",
          theme_color: colorA,
          icons: [
            { src: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
            { src: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
          ],
        },
        null,
        2,
      ),
    [appName, colorA, shortName],
  );

  const snippet = snippetTab === "html" ? htmlSnippet : snippetTab === "next" ? nextSnippet : manifest;

  const buildSvg = useCallback(() => {
    const size = 512;
    const clipId = "icon-shape";
    let shapeMarkup = "";
    if (shape === "circle") {
      shapeMarkup = `<circle cx="256" cy="256" r="256" fill="${bgType === "transparent" ? "none" : bgType === "gradient" ? "url(#g)" : colorA}"/>`;
    } else if (shape === "app" || shape === "square") {
      const r = shape === "square" ? 0 : (size * Math.min(50, radius)) / 100;
      shapeMarkup = `<rect width="512" height="512" rx="${round(r, 1)}" fill="${bgType === "transparent" ? "none" : bgType === "gradient" ? "url(#g)" : colorA}"/>`;
    }
    const clipShape =
      shape === "circle"
        ? `<circle cx="256" cy="256" r="256"/>`
        : shape === "none"
          ? ""
          : `<rect width="512" height="512" rx="${shape === "square" ? 0 : round((size * Math.min(50, radius)) / 100, 1)}"/>`;
    const x = 256 + (512 * offsetX) / 100;
    const y = 256 + (512 * offsetY) / 100;
    let content = "";
    if (mode === "image" && imageDataUrl) {
      content = `<image href="${imageDataUrl}" x="51" y="51" width="410" height="410" preserveAspectRatio="xMidYMid meet"/>`;
    } else if (mode === "emoji") {
      content = `<text x="${x}" y="${y}" font-family="Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, sans-serif" font-size="307" text-anchor="middle" dominant-baseline="central">${escapeXml(emoji || "⚡")}</text>`;
    } else {
      content = `<text x="${x}" y="${y}" font-family="${font}, sans-serif" font-weight="${weight}" font-size="${round((512 * fontSize) / 100, 1)}" fill="${textColor}" text-anchor="middle" dominant-baseline="central">${escapeXml(text || "F")}</text>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><defs><linearGradient id="g" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse"><stop stop-color="${colorA}"/><stop offset="1" stop-color="${colorB}"/></linearGradient>${clipShape ? `<clipPath id="${clipId}">${clipShape}</clipPath>` : ""}</defs>${shapeMarkup}${borderEnabled && shape !== "none" ? `<g clip-path="url(#${clipId})" fill="none" stroke="${borderColor}" stroke-width="${borderWidth}"><rect width="512" height="512"/></g>` : ""}<g${clipShape ? ` clip-path="url(#${clipId})"` : ""}>${content}</g></svg>`;
  }, [bgType, borderColor, borderEnabled, borderWidth, colorA, colorB, emoji, font, fontSize, imageDataUrl, mode, offsetX, offsetY, radius, shape, text, textColor, weight]);

  const downloadPack = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const zip = new JSZip();
      const frames = await Promise.all(
        [16, 32, 48].map(async (size) => ({ size, png: await pngBytes(renderIcon(size)) })),
      );
      zip.file("favicon.ico", buildIco(frames));
      for (const frame of frames) {
        zip.file(`favicon-${frame.size}x${frame.size}.png`, frame.png);
      }
      for (const size of [180, 192, 512]) {
        const blob = await canvasToBlob(renderIcon(size), "image/png");
        zip.file(size === 180 ? "apple-touch-icon.png" : `android-chrome-${size}x${size}.png`, blob);
      }
      zip.file("favicon.svg", buildSvg());
      zip.file("site.webmanifest", manifest);
      zip.file("head-snippet.html", htmlSnippet);
      zip.file("next-metadata.ts", nextSnippet);
      zip.file("README.txt", `Favicon pack for ${appName}\n\nFiles:\n- favicon.ico (16, 32, 48)\n- favicon-16x16.png\n- favicon-32x32.png\n- favicon.svg\n- apple-touch-icon.png\n- android-chrome-192x192.png\n- android-chrome-512x512.png\n- site.webmanifest\n\nGenerated in the browser with ZestBench.`);
      const blob = await zip.generateAsync({ type: "blob" });
      await downloadBlob(blob, "favicon-pack.zip");
      toast("Favicon pack downloaded");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            meta={`${mode} mode · ${shape} shape · ${bgType}`}
            actions={
              <>
                <button type="button" className="btn btn-sm" onClick={() => downloadText(buildSvg(), "favicon.svg", "image/svg+xml")}>
                  <Download className="h-3.5 w-3.5" /> SVG
                </button>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => void downloadPack()} disabled={busy}>
                  <Download className="h-3.5 w-3.5" /> {busy ? "Packing…" : "Download pack"}
                </button>
              </>
            }
            footer={<PreviewFooter>ICO · PNG · SVG · Web manifest · generated locally.</PreviewFooter>}
          >
            <div className="grid gap-4 sm:grid-cols-[1fr_1.15fr]">
              <div className="flex items-center justify-center rounded-xl border border-line bg-panel-2 p-5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {masterUrl ? <img src={masterUrl} alt="Master favicon preview" className="h-36 w-36 rounded-2xl shadow-lg" /> : <div className="h-36 w-36 rounded-2xl bg-line" />}
                <div className="ml-5">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-muted">Master icon</p>
                  <p className="mt-1 font-mono text-sm font-bold">512 × 512</p>
                  <p className="mt-2 max-w-[16ch] text-[10.5px] leading-relaxed text-muted">
                    {rounded ? "Rounded shape" : "Sharp shape"} · {bgType} background
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                <div className="overflow-hidden rounded-lg border border-line">
                  <div className="flex items-center gap-2 border-b border-line bg-panel-2 px-3 py-2">
                    <span className="h-2 w-2 rounded-full bg-red-400" />
                    <span className="h-2 w-2 rounded-full bg-amber-400" />
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  </div>
                  <div className="flex items-center gap-2 bg-white px-3 py-2 text-[#202124]">
                    <span className="flex h-5 w-5 items-center justify-center overflow-hidden rounded">
                      {thumbs[16] ? <img src={thumbs[16]} alt="" className="h-full w-full" /> : null}
                    </span>
                    <span className="h-2 w-28 rounded-full bg-[#dfe1e5]" />
                    <span className="ml-auto truncate text-[9px]">{appName || "Your site"}</span>
                  </div>
                </div>
                <div className="overflow-hidden rounded-lg border border-line">
                  <div className="flex items-center gap-2 bg-[#202124] px-3 py-2">
                    <span className="h-2 w-2 rounded-full bg-red-400" />
                    <span className="h-2 w-2 rounded-full bg-amber-400" />
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  </div>
                  <div className="flex items-center gap-2 bg-[#35363a] px-3 py-2 text-white">
                    <span className="flex h-5 w-5 items-center justify-center overflow-hidden rounded">
                      {thumbs[16] ? <img src={thumbs[16]} alt="" className="h-full w-full" /> : null}
                    </span>
                    <span className="h-2 w-28 rounded-full bg-white/20" />
                    <span className="ml-auto truncate text-[9px] text-white/80">{appName || "Your site"}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
              {displaySizes.map((item) => (
                <div key={item.size} className="flex flex-col items-center gap-1 rounded-lg border border-line bg-panel px-1.5 py-2">
                  <span className="checker flex h-11 w-11 items-center justify-center overflow-hidden rounded">
                    {thumbs[item.size] ? <img src={thumbs[item.size]} alt="" className="h-full w-full" /> : null}
                  </span>
                  <span className="font-mono text-[9px] font-bold">{item.size}px</span>
                  <span className="text-center text-[8px] leading-tight text-muted">{item.label}</span>
                </div>
              ))}
            </div>
          </PreviewCard>

          <PreviewCard
            title="Integration snippets"
            meta="Paste into your project"
            actions={<CopyButton text={snippet} label="Copy snippet" />}
          >
            <Tabs
              tabs={[
                { value: "html", label: "HTML <head>" },
                { value: "next", label: "Next.js" },
                { value: "manifest", label: "Manifest" },
              ]}
              value={snippetTab}
              onChange={setSnippetTab}
              className="!border-0 !pb-2"
            />
            <CodeBlock
              label={snippetTab === "html" ? "HTML" : snippetTab === "next" ? "metadata.ts" : "JSON"}
              language={snippetTab === "manifest" ? "json" : "html"}
              code={snippet}
              maxHeight={220}
              className="mt-2"
            />
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard subtitle="One image, every size your site needs.">
          <ControlSection title="Source">
            <Segmented
              value={mode}
              onChange={setMode}
              options={[
                { value: "text", label: "Text" },
                { value: "emoji", label: "Emoji" },
                { value: "image", label: "Image" },
              ]}
              ariaLabel="Icon source"
            />
            {mode === "text" ? (
              <>
                <label className="space-y-1.5">
                  <span className="field-label">Text / initials</span>
                  <input className="input" value={text} onChange={(event) => setText(event.target.value.slice(0, 4))} maxLength={4} />
                </label>
                <SelectField label="Font family" value={font} onChange={setFont} options={fonts.map((item) => ({ value: item.value, label: item.label }))} />
                <div className="grid grid-cols-2 gap-2">
                  <SelectField label="Weight" value={String(weight)} onChange={(value) => setWeight(Number(value))} options={[400, 500, 600, 700, 800].map((value) => ({ value: String(value), label: String(value) }))} />
                  <Slider label="Text size" value={fontSize} min={24} max={90} unit="%" onChange={setFontSize} compact />
                </div>
              </>
            ) : null}
            {mode === "emoji" ? (
              <label className="space-y-1.5">
                <span className="field-label">Emoji</span>
                <input className="input text-center text-2xl" value={emoji} onChange={(event) => setEmoji(event.target.value.slice(0, 4))} maxLength={4} />
                <span className="field-hint">Paste any emoji. It renders with the system emoji font.</span>
              </label>
            ) : null}
            {mode === "image" ? (
              <>
                {imageState.image ? (
                  <div className="flex items-center gap-3 rounded-xl border border-line bg-panel-2 p-2.5">
                    <span className="checker flex h-11 w-11 items-center justify-center overflow-hidden rounded-lg border border-line">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={imageState.image.src} alt="" className="h-full w-full object-contain" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-bold">{imageState.file?.name}</p>
                      <p className="text-[9.5px] text-muted">Centered and scaled to fit</p>
                    </div>
                    <button type="button" className="btn btn-sm" onClick={imageState.reset}>Remove</button>
                  </div>
                ) : (
                  <label className="uploader cursor-pointer !px-3 !py-6">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-panel">
                      <ImageIcon className="h-4 w-4" />
                    </span>
                    <span className="text-[11px] font-bold">Upload a logo</span>
                    <span className="text-[9.5px] text-muted">PNG, JPG, WebP, SVG</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(event) => {
                        if (event.target.files?.length) imageState.load(Array.from(event.target.files));
                        event.target.value = "";
                      }}
                    />
                  </label>
                )}
                {imageState.error ? <p className="text-[10px] text-red-500">{imageState.error}</p> : null}
              </>
            ) : null}
            <div className="grid grid-cols-2 gap-2">
              <Slider label="Offset X" value={offsetX} min={-25} max={25} unit="%" onChange={setOffsetX} compact />
              <Slider label="Offset Y" value={offsetY} min={-25} max={25} unit="%" onChange={setOffsetY} compact />
            </div>
          </ControlSection>

          <ControlSection title="Shape & border">
            <Segmented
              value={shape}
              onChange={setShape}
              options={[
                { value: "app", label: "App" },
                { value: "square", label: "Square" },
                { value: "circle", label: "Circle" },
                { value: "none", label: "None" },
              ]}
              ariaLabel="Icon shape"
            />
            {shape === "app" || shape === "square" ? (
              <Slider label="Corner radius" value={radius} min={0} max={50} unit="%" onChange={setRadius} />
            ) : null}
            <Toggle label="Icon border" checked={borderEnabled} onChange={setBorderEnabled} hint="A crisp inner stroke" />
            {borderEnabled ? (
              <>
                <Slider label="Border width" value={borderWidth} min={1} max={16} unit="px" onChange={setBorderWidth} />
                <ColorField label="Border color" value={borderColor} onChange={setBorderColor} />
              </>
            ) : null}
          </ControlSection>

          <ControlSection title="Colors">
            <Segmented
              value={bgType}
              onChange={setBgType}
              options={[
                { value: "solid", label: "Solid" },
                { value: "gradient", label: "Gradient" },
                { value: "transparent", label: "Clear" },
              ]}
              ariaLabel="Background type"
            />
            {bgType !== "transparent" ? (
              <ColorField label={bgType === "gradient" ? "Gradient start" : "Background"} value={colorA} onChange={setColorA} />
            ) : null}
            {bgType === "gradient" ? <ColorField label="Gradient end" value={colorB} onChange={setColorB} /> : null}
            <ColorField label="Text / icon color" value={textColor} onChange={setTextColor} />
            <div className="grid grid-cols-5 gap-2">
              {themes.map((theme) => (
                <button
                  key={theme.name}
                  type="button"
                  className="group space-y-1"
                  onClick={() => {
                    setColorA(theme.a);
                    setColorB(theme.b);
                    setTextColor(theme.text);
                    if (bgType === "transparent") setBgType("gradient");
                  }}
                  title={theme.name}
                >
                  <span className="block h-7 w-full rounded-md border border-line" style={{ background: `linear-gradient(135deg, ${theme.a}, ${theme.b})` }} />
                  <span className="block truncate text-[8px] font-semibold text-muted">{theme.name}</span>
                </button>
              ))}
            </div>
          </ControlSection>

          <ControlSection title="App details">
            <label className="space-y-1.5">
              <span className="field-label">Website / app name</span>
              <input className="input" value={appName} onChange={(event) => setAppName(event.target.value)} />
            </label>
            <label className="space-y-1.5">
              <span className="field-label">Short name</span>
              <input className="input" value={shortName} onChange={(event) => setShortName(event.target.value)} />
            </label>
          </ControlSection>

          <ControlSection title="Pack">
            <button type="button" className="btn btn-primary w-full" onClick={() => void downloadPack()} disabled={busy}>
              <Download className="h-4 w-4" /> {busy ? "Packing…" : "Download .ZIP pack"}
            </button>
            <p className="text-[10px] leading-relaxed text-muted">
              Includes favicon.ico (16/32/48), PNGs, SVG, Apple touch icon, Android icons, manifest, and a README.
            </p>
            <button
              type="button"
              className="btn btn-ghost btn-sm w-full"
              onClick={() => {
                setMode("text");
                setText("FB");
                setEmoji("⚡");
                setFont("Manrope");
                setWeight(800);
                setFontSize(52);
                setOffsetX(0);
                setOffsetY(0);
                setShape("app");
                setRadius(24);
                setBgType("gradient");
                setColorA("#4b3bff");
                setColorB("#8b5cf6");
                setTextColor("#ffffff");
                setBorderEnabled(false);
                setAppName("ZestBench App");
                setShortName("ZestBench");
                imageState.reset();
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

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
