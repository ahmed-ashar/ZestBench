"use client";

import { RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import {
  CodeBlock,
  CopyButton,
  NumberField,
  Slider,
  Tabs,
} from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";

type OutputMode = "css" | "tailwind";

const SCALE_LEVELS = [
  { key: "h1", label: "Display H1", step: 4, sample: "Fluid Responsive Heading" },
  { key: "h2", label: "Section H2", step: 3, sample: "Balanced Visual Hierarchy" },
  { key: "h3", label: "Card Title H3", step: 2, sample: "Scales cleanly across viewports" },
  { key: "h4", label: "Subheading H4", step: 1, sample: "No media-query breakpoints needed" },
  { key: "body", label: "Body Copy", step: 0, sample: "Smooth typography calculated with exact CSS clamp() math." },
  { key: "sm", label: "Caption / Small", step: -1, sample: "Metadata, timestamps, and subtle form labels." },
] as const;

function buildClamp(
  minPx: number,
  maxPx: number,
  minVw: number,
  maxVw: number,
  rootPx: number,
): string {
  const minRem = minPx / rootPx;
  const maxRem = maxPx / rootPx;
  const slope = (maxPx - minPx) / Math.max(1, maxVw - minVw);
  const interceptRem = (minPx - slope * minVw) / rootPx;
  const slopeVw = slope * 100;
  const preferred = `${interceptRem.toFixed(3)}rem + ${slopeVw.toFixed(3)}vw`;
  return `clamp(${minRem.toFixed(3)}rem, ${preferred}, ${maxRem.toFixed(3)}rem)`;
}

function evalAtViewport(minPx: number, maxPx: number, minVw: number, maxVw: number, simVw: number): number {
  if (simVw <= minVw) return minPx;
  if (simVw >= maxVw) return maxPx;
  const t = (simVw - minVw) / Math.max(1, maxVw - minVw);
  return minPx + t * (maxPx - minPx);
}

export function FluidTypeTool() {
  const [minVw, setMinVw] = useState(375);
  const [maxVw, setMaxVw] = useState(1440);
  const [minBase, setMinBase] = useState(15);
  const [maxBase, setMaxBase] = useState(18);
  const [minRatio, setMinRatio] = useState(1.18);
  const [maxRatio, setMaxRatio] = useState(1.33);
  const [rootFont, setRootFont] = useState(16);
  const [simVw, setSimVw] = useState(1024);
  const [tab, setTab] = useState<OutputMode>("css");

  const tokens = useMemo(() => {
    return SCALE_LEVELS.map((lvl) => {
      const minPx = minBase * minRatio ** lvl.step;
      const maxPx = maxBase * maxRatio ** lvl.step;
      const clampVal = buildClamp(minPx, maxPx, minVw, maxVw, rootFont);
      const currentPx = evalAtViewport(minPx, maxPx, minVw, maxVw, simVw);
      return {
        ...lvl,
        minPx,
        maxPx,
        currentPx,
        clampVal,
      };
    });
  }, [maxBase, maxRatio, maxVw, minBase, minRatio, minVw, rootFont, simVw]);

  const cssCode = useMemo(() => {
    const vars = tokens.map((t) => `  --text-${t.key}: ${t.clampVal};`).join("\n");
    return `:root {\n${vars}\n}`;
  }, [tokens]);

  const tailwindCode = useMemo(() => {
    const entries = tokens.map((t) => `        "fluid-${t.key}": "${t.clampVal}",`).join("\n");
    return `// tailwind.config.ts\nexport default {\n  theme: {\n    extend: {\n      fontSize: {\n${entries}\n      },\n    },\n  },\n};`;
  }, [tokens]);

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="Live fluid typography scale"
            meta={`Simulated viewport: ${simVw}px — drag the viewport slider to preview smooth scaling`}
            actions={
              <CopyButton
                text={tab === "css" ? cssCode : tailwindCode}
                label={tab === "css" ? "Copy CSS" : "Copy Tailwind"}
                variant="primary"
              />
            }
            footer={
              <PreviewFooter>
                {minVw}px → {maxVw}px viewport range · Root {rootFont}px · Zero breakpoint jumps
              </PreviewFooter>
            }
          >
            <div className="mb-4 rounded-xl border border-line bg-panel-2 p-3">
              <Slider
                label="Simulated screen width"
                value={simVw}
                min={320}
                max={1600}
                step={10}
                unit="px"
                onChange={setSimVw}
              />
            </div>

            <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-bg">
              {tokens.map((t) => (
                <div key={t.key} className="space-y-1.5 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-accent">
                      --text-{t.key} · {t.label}
                    </span>
                    <span className="font-mono text-[11px] text-muted">
                      {t.currentPx.toFixed(1)}px ({t.minPx.toFixed(1)} → {t.maxPx.toFixed(1)}px)
                    </span>
                  </div>
                  <p
                    style={{ fontSize: `${Math.min(72, t.currentPx)}px`, lineHeight: t.step >= 2 ? 1.15 : 1.5 }}
                    className={t.step >= 1 ? "truncate font-heading font-extrabold text-ink" : "text-ink"}
                  >
                    {t.sample}
                  </p>
                  <p className="truncate font-mono text-[10.5px] text-muted">{t.clampVal}</p>
                </div>
              ))}
            </div>
          </PreviewCard>

          <PreviewCard title="Generated clamp() tokens" meta="Copy CSS custom properties or Tailwind config">
            <Tabs<OutputMode>
              value={tab}
              onChange={setTab}
              className="mb-3"
              tabs={[
                { value: "css", label: "CSS Custom Properties" },
                { value: "tailwind", label: "Tailwind Config" },
              ]}
            />
            <CodeBlock
              code={tab === "css" ? cssCode : tailwindCode}
              label={tab === "css" ? "CSS" : "TAILWIND.CONFIG.TS"}
              language={tab === "css" ? "css" : "typescript"}
            />
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="Type scale settings"
          subtitle="Viewport bounds & modular ratios"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setMinVw(375);
                setMaxVw(1440);
                setMinBase(15);
                setMaxBase(18);
                setMinRatio(1.18);
                setMaxRatio(1.33);
                setRootFont(16);
                setSimVw(1024);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Viewport range">
            <div className="grid grid-cols-2 gap-2">
              <NumberField label="Min width" value={minVw} min={280} max={1000} unit="px" onChange={setMinVw} />
              <NumberField label="Max width" value={maxVw} min={600} max={2400} unit="px" onChange={setMaxVw} />
            </div>
          </ControlSection>

          <ControlSection title="Base font & scale">
            <div className="grid grid-cols-2 gap-2">
              <NumberField label="Min body" value={minBase} min={10} max={28} unit="px" onChange={setMinBase} />
              <NumberField label="Max body" value={maxBase} min={12} max={32} unit="px" onChange={setMaxBase} />
            </div>
            <Slider label="Mobile scale ratio" value={minRatio} min={1.06} max={1.4} step={0.01} onChange={setMinRatio} />
            <Slider label="Desktop scale ratio" value={maxRatio} min={1.1} max={1.5} step={0.01} onChange={setMaxRatio} />
            <NumberField label="Root font size" value={rootFont} min={10} max={24} unit="px" onChange={setRootFont} />
          </ControlSection>

          <ControlSection title="Active preview">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="H1 @ sim" value={`${tokens[0].currentPx.toFixed(1)}px`} />
              <MiniStat label="Body @ sim" value={`${tokens[4].currentPx.toFixed(1)}px`} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
