"use client";

import { Play, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import {
  CodeBlock,
  CopyButton,
  Segmented,
  Slider,
} from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { cn } from "@/lib/utils";

type MotionPreset = "float" | "bounce" | "pulse" | "slideUp" | "flip" | "shake";

const MOTION_PRESETS: Record<
  MotionPreset,
  { name: string; keyframesName: string; body: string }
> = {
  float: {
    name: "Float",
    keyframesName: "zb-float",
    body: `  0%, 100% { transform: translateY(0px); }\n  50% { transform: translateY(-16px); }`,
  },
  bounce: {
    name: "Bounce",
    keyframesName: "zb-bounce",
    body: `  0%, 100% { transform: translateY(0) scale(1); }\n  40% { transform: translateY(-24px) scale(1.04); }\n  70% { transform: translateY(-8px) scale(0.98); }`,
  },
  pulse: {
    name: "Pulse",
    keyframesName: "zb-pulse",
    body: `  0%, 100% { transform: scale(1); opacity: 1; }\n  50% { transform: scale(1.1); opacity: 0.72; }`,
  },
  slideUp: {
    name: "Slide Up",
    keyframesName: "zb-slide-up",
    body: `  0% { transform: translateY(24px); opacity: 0; }\n  100% { transform: translateY(0); opacity: 1; }`,
  },
  flip: {
    name: "3D Flip",
    keyframesName: "zb-flip",
    body: `  0% { transform: perspective(600px) rotateY(0deg); }\n  50% { transform: perspective(600px) rotateY(180deg); }\n  100% { transform: perspective(600px) rotateY(360deg); }`,
  },
  shake: {
    name: "Shake",
    keyframesName: "zb-shake",
    body: `  0%, 100% { transform: translateX(0); }\n  20%, 60% { transform: translateX(-10px); }\n  40%, 80% { transform: translateX(10px); }`,
  },
};

const BEZIER_PRESETS: Array<{ label: string; coords: [number, number, number, number] }> = [
  { label: "Smooth", coords: [0.22, 1, 0.36, 1] },
  { label: "Snappy", coords: [0.16, 1, 0.3, 1] },
  { label: "Spring", coords: [0.34, 1.56, 0.64, 1] },
  { label: "Ease In-Out", coords: [0.65, 0, 0.35, 1] },
  { label: "Linear", coords: [0, 0, 1, 1] },
];

export function CssAnimationTool() {
  const [preset, setPreset] = useState<MotionPreset>("float");
  const [duration, setDuration] = useState(1.2);
  const [delay, setDelay] = useState(0);
  const [iteration, setIteration] = useState<"infinite" | "1" | "3">("infinite");
  const [x1, setX1] = useState(0.22);
  const [y1, setY1] = useState(1);
  const [x2, setX2] = useState(0.36);
  const [y2, setY2] = useState(1);
  const [playKey, setPlayKey] = useState(0);

  const bezier = `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})`;
  const activeMotion = MOTION_PRESETS[preset];

  const cssCode = useMemo(() => {
    return `@keyframes ${activeMotion.keyframesName} {\n${activeMotion.body}\n}\n\n.animated-element {\n  animation: ${activeMotion.keyframesName} ${duration}s ${bezier} ${delay}s ${iteration};\n}`;
  }, [activeMotion, bezier, delay, duration, iteration]);

  // SVG cubic bezier plot coords inside 200x160 box (padded 24px)
  const px = (v: number) => 24 + v * 152;
  const py = (v: number) => 136 - v * 112;

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="Live keyframe & cubic-bezier stage"
            meta="Preview timing curves and motion presets in real time"
            actions={
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPlayKey((k) => k + 1)}
                  className="btn btn-sm"
                >
                  <Play className="h-3.5 w-3.5" /> Replay
                </button>
                <CopyButton text={cssCode} label="Copy CSS" variant="primary" />
              </div>
            }
            footer={
              <PreviewFooter>
                {activeMotion.name} · {duration}s · {bezier}
              </PreviewFooter>
            }
          >
            <style>{`@keyframes ${activeMotion.keyframesName} { ${activeMotion.body} }`}</style>

            <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_220px]">
              {/* Motion stage */}
              <div className="dot-grid flex min-h-[240px] items-center justify-center rounded-xl border border-line bg-bg p-6">
                <div
                  key={playKey}
                  style={{
                    animation: `${activeMotion.keyframesName} ${duration}s ${bezier} ${delay}s ${iteration}`,
                  }}
                  className="flex h-24 w-24 flex-col items-center justify-center rounded-2xl border border-brand-400/60 bg-brand-600 text-white shadow-lift"
                >
                  <span className="font-heading text-lg font-extrabold">ZB</span>
                  <span className="font-mono text-[10px] opacity-85">{activeMotion.name}</span>
                </div>
              </div>

              {/* Cubic-Bezier curve visualizer */}
              <div className="flex flex-col items-center justify-center rounded-xl border border-line bg-panel-2 p-3">
                <p className="mb-1 text-[10px] font-extrabold uppercase tracking-wider text-muted">
                  Easing Curve
                </p>
                <svg viewBox="0 0 200 160" className="h-40 w-full">
                  <rect x="24" y="24" width="152" height="112" rx="6" fill="none" stroke="var(--line-strong)" strokeDasharray="3 3" />
                  <line x1={px(0)} y1={py(0)} x2={px(x1)} y2={py(y1)} stroke="var(--muted)" strokeWidth="1.5" strokeDasharray="3 3" />
                  <line x1={px(1)} y1={py(1)} x2={px(x2)} y2={py(y2)} stroke="var(--muted)" strokeWidth="1.5" strokeDasharray="3 3" />
                  <path
                    d={`M ${px(0)} ${py(0)} C ${px(x1)} ${py(y1)}, ${px(x2)} ${py(y2)}, ${px(1)} ${py(1)}`}
                    fill="none"
                    stroke="#ea580c"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <circle cx={px(x1)} cy={py(y1)} r="5" fill="#ea580c" />
                  <circle cx={px(x2)} cy={py(y2)} r="5" fill="#111215" stroke="#ea580c" strokeWidth="2" />
                </svg>
                <p className="font-mono text-[10px] text-muted">{bezier}</p>
              </div>
            </div>
          </PreviewCard>

          <PreviewCard title="Generated CSS keyframes" meta="Paste directly into your stylesheet">
            <CodeBlock code={cssCode} label="CSS KEYFRAMES" language="css" />
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="Motion & easing"
          subtitle="Presets, duration & bezier points"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setPreset("float");
                setDuration(1.2);
                setDelay(0);
                setIteration("infinite");
                setX1(0.22);
                setY1(1);
                setX2(0.36);
                setY2(1);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Motion preset">
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(MOTION_PRESETS) as MotionPreset[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setPreset(key);
                    setPlayKey((k) => k + 1);
                  }}
                  className={cn(
                    "rounded-xl border px-3 py-2 text-left text-xs font-bold transition",
                    preset === key
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-line bg-panel text-ink hover:border-accent",
                  )}
                >
                  {MOTION_PRESETS[key].name}
                </button>
              ))}
            </div>
          </ControlSection>

          <ControlSection title="Timing">
            <Slider label="Duration" value={duration} min={0.2} max={4} step={0.1} unit="s" onChange={setDuration} />
            <Slider label="Delay" value={delay} min={0} max={2} step={0.1} unit="s" onChange={setDelay} />
            <Segmented<"infinite" | "1" | "3">
              ariaLabel="Animation iterations"
              value={iteration}
              onChange={(v) => {
                setIteration(v);
                setPlayKey((k) => k + 1);
              }}
              options={[
                { value: "infinite", label: "Infinite" },
                { value: "1", label: "Once" },
                { value: "3", label: "3×" },
              ]}
            />
          </ControlSection>

          <ControlSection title="Cubic-Bezier curve">
            <div className="flex flex-wrap gap-1.5">
              {BEZIER_PRESETS.map((bp) => (
                <button
                  key={bp.label}
                  type="button"
                  onClick={() => {
                    setX1(bp.coords[0]);
                    setY1(bp.coords[1]);
                    setX2(bp.coords[2]);
                    setY2(bp.coords[3]);
                  }}
                  className="rounded-lg border border-line bg-panel px-2 py-1 text-[11px] font-bold text-ink transition hover:border-accent hover:text-accent"
                >
                  {bp.label}
                </button>
              ))}
            </div>
            <Slider label="x1" value={x1} min={0} max={1} step={0.02} compact onChange={setX1} />
            <Slider label="y1" value={y1} min={-0.5} max={1.6} step={0.02} compact onChange={setY1} />
            <Slider label="x2" value={x2} min={0} max={1} step={0.02} compact onChange={setX2} />
            <Slider label="y2" value={y2} min={-0.5} max={1.6} step={0.02} compact onChange={setY2} />
          </ControlSection>

          <ControlSection title="Summary">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Duration" value={`${duration}s`} />
              <MiniStat label="Loop" value={iteration} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
