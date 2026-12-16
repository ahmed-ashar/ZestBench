"use client";

import { RotateCcw, Shuffle } from "lucide-react";
import { useState } from "react";
import {
  CodeBlock,
  ColorField,
  CopyButton,
  Segmented,
  Slider,
} from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { clamp, hexToRgb, rgbToHex } from "@/lib/utils";

type Surface = "raised" | "pressed" | "flat" | "concave";

function mix(hex: string, target: number, amount: number): string {
  const { r, g, b } = hexToRgb(hex);
  const blend = (channel: number) => channel + (target - channel) * clamp(amount, 0, 1);
  return rgbToHex(blend(r), blend(g), blend(b));
}

export function NeumorphismTool() {
  const [base, setBase] = useState("#e6e9ef");
  const [distance, setDistance] = useState(12);
  const [blur, setBlur] = useState(24);
  const [intensity, setIntensity] = useState(45);
  const [surface, setSurface] = useState<Surface>("raised");
  const [radius, setRadius] = useState(28);
  const [size, setSize] = useState(180);

  const light = mix(base, 255, 0.15 + (intensity / 100) * 0.55);
  const dark = mix(base, 0, 0.12 + (intensity / 100) * 0.45);
  const mainShadow = `${distance}px ${distance}px ${blur}px ${dark}, -${distance}px -${distance}px ${blur}px ${light}`;
  const regularShadow = surface === "raised" ? mainShadow : surface === "flat" ? "none" : mainShadow;
  const boxShadow =
    surface === "pressed" || surface === "concave"
      ? `inset ${distance}px ${distance}px ${blur}px ${dark}, inset -${distance}px -${distance}px ${blur}px ${light}`
      : surface === "flat"
        ? "none"
        : mainShadow;

  const css = `background: ${base};
border-radius: ${radius}px;
box-shadow: ${surface === "flat" ? "none" : boxShadow};`;

  const randomize = () => {
    const hue = Math.floor(Math.random() * 360);
    const value = rgbToHex(
      Math.round(215 + Math.random() * 25),
      Math.round(215 + Math.random() * 25),
      Math.round(215 + Math.random() * 25),
    );
    setBase(value);
    setDistance(6 + Math.round(Math.random() * 14));
    setBlur(12 + Math.round(Math.random() * 26));
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          meta={`${surface} · ${distance}px depth · ${blur}px blur`}
          actions={<CopyButton text={css} label="Copy CSS" />}
          footer={<PreviewFooter>A light and a dark shadow, tuned against one surface color.</PreviewFooter>}
        >
          <div className="flex min-h-[360px] items-center justify-center rounded-xl border border-line p-6" style={{ background: base }}>
            <div className="grid gap-5 text-center">
              <div
                className="mx-auto flex items-center justify-center"
                style={{
                  width: size,
                  height: size,
                  borderRadius: radius * 1.6,
                  background: base,
                  boxShadow,
                }}
              >
                <div
                  className="flex h-16 w-16 items-center justify-center rounded-full"
                  style={{
                    background: base,
                    boxShadow:
                      surface === "pressed"
                        ? `inset 4px 4px 10px ${dark}, inset -4px -4px 10px ${light}`
                        : `4px 4px 10px ${dark}, -4px -4px 10px ${light}`,
                  }}
                >
                  <span className="text-2xl" style={{ color: mix(base, 0, 0.55) }}>
                    ✳
                  </span>
                </div>
              </div>
              <div className="mx-auto flex items-center gap-3">
                {["Music", "Focus", "Sleep"].map((label, index) => (
                  <span
                    key={label}
                    className="rounded-full px-3.5 py-2 text-[10px] font-bold"
                    style={{
                      background: base,
                      color: mix(base, 0, 0.58),
                      boxShadow:
                        index === 0
                          ? `inset 3px 3px 7px ${dark}, inset -3px -3px 7px ${light}`
                          : `3px 3px 8px ${dark}, -3px -3px 8px ${light}`,
                    }}
                  >
                    {label}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4">
            <CodeBlock label="CSS" code={css} maxHeight={140} />
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-line bg-panel px-2 py-2">
              <p className="text-[8.5px] font-bold uppercase tracking-wider text-muted">Base</p>
              <p className="mt-1 font-mono text-[10px]">{base}</p>
            </div>
            <div className="rounded-lg border border-line bg-panel px-2 py-2">
              <p className="text-[8.5px] font-bold uppercase tracking-wider text-muted">Light</p>
              <p className="mt-1 font-mono text-[10px]">{light}</p>
            </div>
            <div className="rounded-lg border border-line bg-panel px-2 py-2">
              <p className="text-[8.5px] font-bold uppercase tracking-wider text-muted">Dark</p>
              <p className="mt-1 font-mono text-[10px]">{dark}</p>
            </div>
          </div>
        </PreviewCard>
      }
      controls={
        <ControlCard subtitle="Soft UI with balanced shadows.">
          <ControlSection title="Surface">
            <Segmented
              value={surface}
              onChange={setSurface}
              options={[
                { value: "raised", label: "Raised" },
                { value: "pressed", label: "Pressed" },
                { value: "flat", label: "Flat" },
                { value: "concave", label: "Concave" },
              ]}
              ariaLabel="Surface style"
            />
            <ColorField label="Base color" value={base} onChange={setBase} />
            <Slider label="Distance" value={distance} min={0} max={30} unit="px" onChange={setDistance} />
            <Slider label="Blur" value={blur} min={0} max={60} unit="px" onChange={setBlur} />
            <Slider label="Intensity" value={intensity} min={0} max={100} unit="%" onChange={setIntensity} />
            <Slider label="Corner radius" value={radius} min={0} max={64} unit="px" onChange={setRadius} />
            <Slider label="Element size" value={size} min={100} max={260} unit="px" onChange={setSize} />
          </ControlSection>

          <ControlSection title="Quick actions">
            <button type="button" className="btn btn-sm w-full" onClick={randomize}>
              <Shuffle className="h-3.5 w-3.5" /> Randomize surface
            </button>
            <button
              type="button"
              className="btn btn-sm w-full"
              onClick={() => {
                setBase("#e6e9ef");
                setDistance(12);
                setBlur(24);
                setIntensity(45);
                setSurface("raised");
                setRadius(28);
                setSize(180);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </ControlSection>

          <ControlSection title="Tips">
            <ul className="space-y-2 text-[11px] leading-relaxed text-muted">
              <li>Keep the base color mid-tone. Pure white or black flattens the effect.</li>
              <li>Use the pressed style for active buttons and the raised style at rest.</li>
              <li>Pair with high-contrast labels so the depth never replaces legibility.</li>
            </ul>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
