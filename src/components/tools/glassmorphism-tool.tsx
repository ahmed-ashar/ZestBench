"use client";

import { Image as ImageIcon, RotateCcw, Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import {
  CodeBlock,
  ColorField,
  CopyButton,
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
import { hexWithAlpha } from "@/lib/utils";

const backdrops = [
  "linear-gradient(135deg,#4b3bff 0%,#a855f7 45%,#ff6a3d 100%)",
  "linear-gradient(135deg,#0f172a 0%,#0d9488 55%,#a3e635 100%)",
  "linear-gradient(135deg,#fdf2f8 0%,#f472b6 50%,#6d28d9 100%)",
  "radial-gradient(circle at 20% 20%,#f97316,transparent 50%),radial-gradient(circle at 80% 70%,#22d3ee,transparent 50%),#0f172a",
  "linear-gradient(120deg,#fef3c7 0%,#f59e0b 35%,#dc2626 75%,#4c1d95 100%)",
  "linear-gradient(160deg,#0f766e,#0ea5e9 55%,#c084fc)",
];

export function GlassmorphismTool() {
  const [backdrop, setBackdrop] = useState(backdrops[0]);
  const [uploaded, setUploaded] = useState("");
  const [blur, setBlur] = useState(16);
  const [saturation, setSaturation] = useState(160);
  const [brightness, setBrightness] = useState(105);
  const [tint, setTint] = useState("#ffffff");
  const [opacity, setOpacity] = useState(18);
  const [borderWidth, setBorderWidth] = useState(1);
  const [borderColor, setBorderColor] = useState("#ffffff");
  const [borderAlpha, setBorderAlpha] = useState(45);
  const [radius, setRadius] = useState(22);
  const [shadowBlur, setShadowBlur] = useState(40);
  const [shadowAlpha, setShadowAlpha] = useState(24);
  const [highlight, setHighlight] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);

  const background = uploaded ? `url(${uploaded}) center/cover no-repeat` : backdrop;
  const glassBackground = hexWithAlpha(tint, opacity / 100);
  const border = `${borderWidth}px solid ${hexWithAlpha(borderColor, borderAlpha / 100)}`;
  const backdropFilter = `blur(${blur}px) saturate(${saturation}%) brightness(${brightness}%)`;

  const css = `background: ${glassBackground};
backdrop-filter: ${backdropFilter};
-webkit-backdrop-filter: ${backdropFilter};
border: ${border};
border-radius: ${radius}px;
box-shadow: 0 ${Math.round(shadowBlur / 2)}px ${shadowBlur}px rgba(0, 0, 0, ${(shadowAlpha / 100).toFixed(2)});${highlight ? `\nbox-shadow: inset 0 1px 0 rgba(255,255,255,0.35), 0 ${Math.round(shadowBlur / 2)}px ${shadowBlur}px rgba(0,0,0,${(shadowAlpha / 100).toFixed(2)});` : ""}`;

  const onFile = (file: File | undefined) => {
    if (!file) return;
    if (uploaded) URL.revokeObjectURL(uploaded);
    setUploaded(URL.createObjectURL(file));
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          meta={`blur ${blur}px · saturate ${saturation}% · tint ${opacity}%`}
          actions={<CopyButton text={css} label="Copy CSS" />}
          footer={<PreviewFooter>backdrop-filter works in all current browsers.</PreviewFooter>}
        >
          <div className="relative overflow-hidden rounded-xl border border-line" style={{ background }}>
            <div className="absolute inset-0 bg-black/10" />
            <div className="relative flex min-h-[360px] items-center justify-center p-6 sm:p-10">
              <div
                className="w-full max-w-sm p-6 text-white"
                style={{
                  background: glassBackground,
                  backdropFilter,
                  WebkitBackdropFilter: backdropFilter,
                  border,
                  borderRadius: radius,
                  boxShadow: highlight
                    ? `inset 0 1px 0 rgba(255,255,255,0.35), 0 ${Math.round(shadowBlur / 2)}px ${shadowBlur}px rgba(0,0,0,${shadowAlpha / 100})`
                    : `0 ${Math.round(shadowBlur / 2)}px ${shadowBlur}px rgba(0,0,0,${shadowAlpha / 100})`,
                }}
              >
                <span className="inline-flex rounded-full border border-white/30 bg-white/15 px-2.5 py-1 text-[9px] font-bold uppercase tracking-widest">
                  Glass card
                </span>
                <h3 className="mt-4 text-2xl font-extrabold tracking-tight">Frosted, not fuzzy.</h3>
                <p className="mt-2 text-[12px] leading-relaxed text-white/75">
                  A translucent surface with a real backdrop blur. Tune the tint, edge highlight, and
                  shadow until the panel sits naturally over the content behind it.
                </p>
                <div className="mt-5 flex items-center gap-3">
                  <div className="h-9 w-9 rounded-full bg-gradient-to-br from-lime to-white/40" />
                  <div>
                    <p className="text-[11px] font-bold">ZestBench</p>
                    <p className="text-[9px] text-white/60">UI toolbench</p>
                  </div>
                  <span className="ml-auto rounded-lg border border-white/25 bg-white/15 px-2.5 py-1.5 text-[10px] font-bold">
                    Open tool
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4">
            <CodeBlock label="CSS" code={css} maxHeight={180} />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {backdrops.map((preset, index) => (
              <button
                key={index}
                type="button"
                className="h-9 w-12 rounded-md border border-line transition-transform hover:scale-105"
                style={{ background: preset }}
                onClick={() => {
                  setBackdrop(preset);
                  if (uploaded) {
                    URL.revokeObjectURL(uploaded);
                    setUploaded("");
                  }
                }}
                aria-label={`Backdrop ${index + 1}`}
              />
            ))}
            <button type="button" className="btn btn-sm" onClick={() => inputRef.current?.click()}>
              <Upload className="h-3.5 w-3.5" /> Photo
            </button>
            {uploaded ? (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  URL.revokeObjectURL(uploaded);
                  setUploaded("");
                }}
              >
                <X className="h-3.5 w-3.5" /> Remove
              </button>
            ) : null}
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                onFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </div>
        </PreviewCard>
      }
      controls={
        <ControlCard subtitle="Frosted glass in one stylesheet.">
          <ControlSection title="Glass surface">
            <Slider label="Backdrop blur" value={blur} min={0} max={40} unit="px" onChange={setBlur} />
            <Slider label="Saturation" value={saturation} min={50} max={250} unit="%" onChange={setSaturation} />
            <Slider label="Brightness" value={brightness} min={50} max={150} unit="%" onChange={setBrightness} />
            <ColorField label="Tint color" value={tint} onChange={setTint} />
            <Slider label="Tint opacity" value={opacity} min={0} max={80} unit="%" onChange={setOpacity} />
          </ControlSection>

          <ControlSection title="Edge & depth">
            <Slider label="Border width" value={borderWidth} min={0} max={6} unit="px" onChange={setBorderWidth} />
            {borderWidth > 0 ? (
              <>
                <ColorField label="Border color" value={borderColor} onChange={setBorderColor} />
                <Slider label="Border opacity" value={borderAlpha} min={0} max={100} unit="%" onChange={setBorderAlpha} />
              </>
            ) : null}
            <Slider label="Corner radius" value={radius} min={0} max={60} unit="px" onChange={setRadius} />
            <Slider label="Shadow blur" value={shadowBlur} min={0} max={100} unit="px" onChange={setShadowBlur} />
            <Slider label="Shadow opacity" value={shadowAlpha} min={0} max={80} unit="%" onChange={setShadowAlpha} />
            <Toggle label="Inner highlight" checked={highlight} onChange={setHighlight} hint="A 1px light edge at the top" />
          </ControlSection>

          <ControlSection title="Backdrop">
            <p className="text-[11px] leading-relaxed text-muted">
              Pick a gradient or upload a photo to see how the glass behaves over real content.
            </p>
            <div className="grid grid-cols-3 gap-2">
              {backdrops.map((preset, index) => (
                <button
                  key={index}
                  type="button"
                  className="h-12 rounded-md border border-line"
                  style={{ background: preset }}
                  onClick={() => {
                    setBackdrop(preset);
                    if (uploaded) {
                      URL.revokeObjectURL(uploaded);
                      setUploaded("");
                    }
                  }}
                  aria-label={`Backdrop ${index + 1}`}
                />
              ))}
            </div>
            <button type="button" className="btn btn-sm w-full" onClick={() => inputRef.current?.click()}>
              <ImageIcon className="h-3.5 w-3.5" /> Upload a backdrop
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm w-full"
              onClick={() => {
                setBlur(16);
                setSaturation(160);
                setBrightness(105);
                setTint("#ffffff");
                setOpacity(18);
                setBorderWidth(1);
                setBorderColor("#ffffff");
                setBorderAlpha(45);
                setRadius(22);
                setShadowBlur(40);
                setShadowAlpha(24);
                setHighlight(true);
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
