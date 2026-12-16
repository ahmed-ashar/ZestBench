"use client";

import { Minus, Plus, RotateCcw, Shuffle, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  CodeBlock,
  ColorField,
  CopyButton,
  Segmented,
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
import { cn, hexWithAlpha } from "@/lib/utils";

type Layer = {
  id: string;
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: string;
  opacity: number;
  inset: boolean;
};

const initialLayers: Layer[] = [
  { id: "l1", x: 0, y: 18, blur: 40, spread: -12, color: "#15140f", opacity: 24, inset: false },
  { id: "l2", x: 0, y: 4, blur: 8, spread: 0, color: "#15140f", opacity: 8, inset: false },
];

const presets: Array<{ name: string; layers: Layer[] }> = [
  {
    name: "Soft",
    layers: [
      { id: "s1", x: 0, y: 16, blur: 34, spread: -10, color: "#15140f", opacity: 18, inset: false },
      { id: "s2", x: 0, y: 4, blur: 8, spread: 0, color: "#15140f", opacity: 6, inset: false },
    ],
  },
  {
    name: "Elevated",
    layers: [
      { id: "e1", x: 0, y: 28, blur: 60, spread: -16, color: "#15140f", opacity: 34, inset: false },
      { id: "e2", x: 0, y: 8, blur: 16, spread: -4, color: "#15140f", opacity: 14, inset: false },
    ],
  },
  {
    name: "Glow",
    layers: [
      { id: "g1", x: 0, y: 0, blur: 48, spread: 4, color: "#4b3bff", opacity: 55, inset: false },
      { id: "g2", x: 0, y: 10, blur: 24, spread: 0, color: "#ff6a3d", opacity: 28, inset: false },
    ],
  },
  {
    name: "Brutal",
    layers: [{ id: "b1", x: 8, y: 8, blur: 0, spread: 0, color: "#15140f", opacity: 100, inset: false }],
  },
  {
    name: "Pressed",
    layers: [
      { id: "p1", x: 0, y: 2, blur: 6, spread: 0, color: "#15140f", opacity: 22, inset: true },
      { id: "p2", x: 0, y: 1, blur: 2, spread: 0, color: "#ffffff", opacity: 55, inset: true },
    ],
  },
];

function shadowValue(layers: Layer[]): string {
  return layers
    .map(
      (layer) =>
        `${layer.inset ? "inset " : ""}${layer.x}px ${layer.y}px ${layer.blur}px ${layer.spread}px ${hexWithAlpha(layer.color, layer.opacity / 100)}`,
    )
    .join(", ");
}

function tailwindValue(layers: Layer[]): string {
  return layers
    .map(
      (layer) =>
        `${layer.inset ? "inset_" : ""}${layer.x}px_${layer.y}px_${layer.blur}px_${layer.spread}px_${hexWithAlpha(layer.color, layer.opacity / 100).replace(/\s+/g, "")}`,
    )
    .join(",");
}

export function BoxShadowTool() {
  const [layers, setLayers] = useState<Layer[]>(initialLayers);
  const [selected, setSelected] = useState("l1");
  const [radius, setRadius] = useState(22);
  const [boxColor, setBoxColor] = useState("#fffdf9");
  const [stageColor, setStageColor] = useState("#f5eee7");
  const [size, setSize] = useState(180);

  const active = layers.find((layer) => layer.id === selected) ?? layers[0];
  const css = `box-shadow: ${shadowValue(layers)};`;

  const update = (patch: Partial<Layer>) => {
    setLayers((current) => current.map((layer) => (layer.id === selected ? { ...layer, ...patch } : layer)));
  };

  const addLayer = () => {
    if (layers.length >= 5) return;
    const id = Math.random().toString(36).slice(2, 8);
    setLayers((current) => [
      ...current,
      { id, x: 0, y: 12, blur: 24, spread: 0, color: "#15140f", opacity: 16, inset: false },
    ]);
    setSelected(id);
  };

  const removeLayer = (id: string) => {
    if (layers.length <= 1) return;
    setLayers((current) => current.filter((layer) => layer.id !== id));
    if (selected === id) setSelected(layers.find((layer) => layer.id !== id)?.id ?? "");
  };

  const applyPreset = (preset: (typeof presets)[number]) => {
    const next = preset.layers.map((layer, index) => ({
      ...layer,
      id: `${preset.name}-${index}-${Math.random().toString(36).slice(2, 5)}`,
    }));
    setLayers(next);
    setSelected(next[0].id);
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          meta={`${layers.length} layer${layers.length > 1 ? "s" : ""} · ${layers.filter((l) => l.inset).length} inset`}
          actions={
            <>
              <CopyButton text={css} label="Copy CSS" />
              <CopyButton text={`shadow-[${tailwindValue(layers)}]`} label="Tailwind" variant="default" />
            </>
          }
          footer={<PreviewFooter>Stack a contact shadow with a wide ambient layer for natural depth.</PreviewFooter>}
        >
          <div
            className="flex min-h-[340px] items-center justify-center rounded-xl border border-line p-8"
            style={{ background: stageColor }}
          >
            <div
              className="flex items-center justify-center text-center"
              style={{
                width: size,
                height: size,
                borderRadius: radius,
                background: boxColor,
                boxShadow: shadowValue(layers),
              }}
            >
              <div>
                <p className="text-[11px] font-extrabold">Shadow surface</p>
                <p className="mt-1 text-[9.5px] text-muted">{layers.length} layers</p>
              </div>
            </div>
          </div>

          <div className="mt-4">
            <CodeBlock label="CSS" code={css} maxHeight={130} />
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {layers.map((layer, index) => (
              <button
                key={layer.id}
                type="button"
                onClick={() => setSelected(layer.id)}
                className={cn("chip gap-2", selected === layer.id && "chip-accent")}
              >
                <span className="h-2.5 w-2.5 rounded-full border border-black/10" style={{ background: layer.color }} />
                Layer {index + 1}
                {layer.inset ? <span className="font-mono text-[8px]">inset</span> : null}
              </button>
            ))}
          </div>
        </PreviewCard>
      }
      controls={
        <ControlCard subtitle="Up to five layers, one declaration.">
          <ControlSection
            title="Layers"
            action={
              <div className="flex gap-1">
                <button type="button" className="icon-btn h-7 w-7" onClick={addLayer} disabled={layers.length >= 5} aria-label="Add layer">
                  <Plus className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  className="icon-btn h-7 w-7 hover:!border-red-400 hover:!text-red-500"
                  onClick={() => removeLayer(selected)}
                  disabled={layers.length <= 1}
                  aria-label="Remove layer"
                >
                  <Minus className="h-3 w-3" />
                </button>
              </div>
            }
          >
            <div className="space-y-1.5">
              {layers.map((layer, index) => (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => setSelected(layer.id)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-[11px] transition-colors",
                    selected === layer.id ? "border-accent bg-accent-soft" : "border-line bg-panel-2 hover:border-line-strong",
                  )}
                >
                  <span className="h-5 w-5 rounded border border-black/10" style={{ background: layer.color }} />
                  <span className="flex-1 font-semibold">Layer {index + 1}</span>
                  <span className="font-mono text-[9px] text-muted">
                    {layer.x}/{layer.y}/{layer.blur}
                  </span>
                  <Trash2
                    className="h-3 w-3 text-muted hover:text-red-500"
                    onClick={(event) => {
                      event.stopPropagation();
                      removeLayer(layer.id);
                    }}
                  />
                </button>
              ))}
            </div>
          </ControlSection>

          {active ? (
            <ControlSection title={`Editing layer ${layers.findIndex((layer) => layer.id === selected) + 1}`}>
              <div className="grid grid-cols-2 gap-2">
                <Slider label="Offset X" value={active.x} min={-60} max={60} unit="px" onChange={(x) => update({ x })} compact />
                <Slider label="Offset Y" value={active.y} min={-60} max={60} unit="px" onChange={(y) => update({ y })} compact />
                <Slider label="Blur" value={active.blur} min={0} max={120} unit="px" onChange={(blur) => update({ blur })} compact />
                <Slider label="Spread" value={active.spread} min={-40} max={40} unit="px" onChange={(spread) => update({ spread })} compact />
              </div>
              <ColorField label="Shadow color" value={active.color} onChange={(color) => update({ color })} />
              <Slider label="Opacity" value={active.opacity} min={0} max={100} unit="%" onChange={(opacity) => update({ opacity })} />
              <Toggle label="Inset shadow" checked={active.inset} onChange={(inset) => update({ inset })} />
            </ControlSection>
          ) : null}

          <ControlSection title="Preview surface">
            <div className="grid grid-cols-2 gap-2">
              <Slider label="Radius" value={radius} min={0} max={80} unit="px" onChange={setRadius} compact />
              <Slider label="Size" value={size} min={100} max={260} unit="px" onChange={setSize} compact />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Box" value={boxColor} onChange={setBoxColor} />
              <ColorField label="Backdrop" value={stageColor} onChange={setStageColor} />
            </div>
          </ControlSection>

          <ControlSection title="Presets">
            <div className="flex flex-wrap gap-1.5">
              {presets.map((preset) => (
                <button key={preset.name} type="button" className="chip hover:border-line-strong hover:text-ink" onClick={() => applyPreset(preset)}>
                  {preset.name}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn btn-sm" onClick={() => { setLayers(initialLayers); setSelected("l1"); }}>
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  const id = Math.random().toString(36).slice(2, 8);
                  setLayers((current) => [
                    { ...current[0], id, x: 0, y: Math.round(Math.random() * 30), blur: Math.round(10 + Math.random() * 50), color: ["#4b3bff", "#ff6a3d", "#0f9d76", "#15140f"][Math.floor(Math.random() * 4)], opacity: 20 + Math.round(Math.random() * 40) },
                  ]);
                  setSelected(id);
                }}
              >
                <Shuffle className="h-3.5 w-3.5" /> Random
              </button>
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
