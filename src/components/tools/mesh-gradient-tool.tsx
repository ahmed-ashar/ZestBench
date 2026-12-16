"use client";

import {
  Download,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
  Shuffle,
  Trash2,
} from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  CodeBlock,
  ColorField,
  CopyButton,
  NumberField,
  Segmented,
  Slider,
  useToast,
} from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { clamp, cn, downloadText } from "@/lib/utils";
import { canvasToBlob, createCanvas, downloadBlob, hexToRgba } from "@/lib/image";

type MeshNode = {
  id: string;
  color: string;
  x: number;
  y: number;
  spread: number;
};

type MeshPreset = {
  name: string;
  base: string;
  warp: number;
  grain: number;
  nodes: Array<{ color: string; x: number; y: number; spread: number }>;
};

const presets: MeshPreset[] = [
  {
    name: "Silk Fold",
    base: "#050314",
    warp: 38,
    grain: 42,
    nodes: [
      { color: "#db2777", x: 18, y: 24, spread: 58 },
      { color: "#7c3aed", x: 76, y: 20, spread: 64 },
      { color: "#f97316", x: 64, y: 78, spread: 56 },
      { color: "#06b6d4", x: 24, y: 80, spread: 52 },
      { color: "#f43f5e", x: 48, y: 46, spread: 48 },
    ],
  },
  {
    name: "Diagonal Beam",
    base: "#090d16",
    warp: 52,
    grain: 32,
    nodes: [
      { color: "#2563eb", x: 14, y: 18, spread: 60 },
      { color: "#38bdf8", x: 42, y: 44, spread: 54 },
      { color: "#a855f7", x: 74, y: 66, spread: 62 },
      { color: "#f472b6", x: 88, y: 86, spread: 50 },
    ],
  },
  {
    name: "Eclipse Wave",
    base: "#120714",
    warp: 46,
    grain: 48,
    nodes: [
      { color: "#fb7185", x: 50, y: 28, spread: 64 },
      { color: "#f59e0b", x: 74, y: 58, spread: 54 },
      { color: "#6d28d9", x: 26, y: 62, spread: 62 },
      { color: "#0f172a", x: 50, y: 88, spread: 50 },
    ],
  },
  {
    name: "Corner Glow",
    base: "#fff8f3",
    warp: 30,
    grain: 24,
    nodes: [
      { color: "#efa87b", x: 12, y: 14, spread: 64 },
      { color: "#ff6a3d", x: 88, y: 18, spread: 56 },
      { color: "#f472b6", x: 80, y: 82, spread: 58 },
      { color: "#fde68a", x: 20, y: 84, spread: 52 },
    ],
  },
  {
    name: "Nordic Aurora",
    base: "#041219",
    warp: 58,
    grain: 38,
    nodes: [
      { color: "#10b981", x: 24, y: 32, spread: 62 },
      { color: "#22d3ee", x: 64, y: 24, spread: 58 },
      { color: "#6366f1", x: 78, y: 74, spread: 60 },
      { color: "#a3e635", x: 34, y: 78, spread: 48 },
    ],
  },
  {
    name: "Terracotta Sun",
    base: "#24110b",
    warp: 34,
    grain: 36,
    nodes: [
      { color: "#e85d2a", x: 28, y: 30, spread: 66 },
      { color: "#f59e0b", x: 74, y: 36, spread: 58 },
      { color: "#db2777", x: 66, y: 82, spread: 54 },
      { color: "#4b241c", x: 18, y: 82, spread: 50 },
    ],
  },
];

const exportSizes = [
  { label: "HD · 1920×1080", width: 1920, height: 1080 },
  { label: "4K · 3840×2160", width: 3840, height: 2160 },
  { label: "Square · 1200×1200", width: 1200, height: 1200 },
  { label: "Story · 1080×1920", width: 1080, height: 1920 },
];

type ExportFormat = "png" | "jpg" | "webp" | "svg";
type CssMode = "fluid" | "radial";

function buildMeshSvg(
  base: string,
  nodes: MeshNode[],
  warp: number,
  grain: number,
  width = 1600,
  height = 1000,
): string {
  const blur = Math.round(70 + warp * 1.45);
  const grainOpacity = (grain / 100) * 0.28;
  const circles = nodes
    .map((node, index) => {
      const cx = Math.round((node.x / 100) * width);
      const cy = Math.round((node.y / 100) * height);
      const rx = Math.round(((node.spread + 18) / 100) * Math.max(width, height) * 0.56);
      const ry = Math.round(rx * (0.78 + ((index % 3) * 0.14)));
      const rot = (index * 37 + Math.round(warp * 1.2)) % 360;
      return `  <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${cx} ${cy})" fill="${node.color}" fill-opacity="0.88" />`;
    })
    .join("\n");

  const noiseLayer =
    grain > 0
      ? `\n  <filter id="grain">\n    <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" stitchTiles="stitch" />\n    <feColorMatrix type="saturate" values="0" />\n  </filter>\n  <rect width="100%" height="100%" filter="url(#grain)" opacity="${grainOpacity.toFixed(3)}" style="mix-blend-mode:overlay" />`
      : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid slice">
  <defs>
    <filter id="mesh-blur" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="${blur}" />
    </filter>
  </defs>
  <rect width="100%" height="100%" fill="${base}" />
  <g filter="url(#mesh-blur)">
${circles}
  </g>${noiseLayer}
</svg>`;
}

export function MeshGradientTool() {
  const toast = useToast();
  const stageRef = useRef<HTMLDivElement>(null);
  const dragIdRef = useRef<string | null>(null);

  const [base, setBase] = useState(presets[0].base);
  const [warp, setWarp] = useState(presets[0].warp);
  const [grain, setGrain] = useState(presets[0].grain);
  const [nodes, setNodes] = useState<MeshNode[]>(() =>
    presets[0].nodes.map((n, idx) => ({ ...n, id: `n-${idx + 1}` })),
  );
  const [activeId, setActiveId] = useState("n-1");
  const [showHandles, setShowHandles] = useState(true);
  const [cssMode, setCssMode] = useState<CssMode>("fluid");
  const [exportFormat, setExportFormat] = useState<ExportFormat>("png");
  const [exportWidth, setExportWidth] = useState(1920);
  const [exportHeight, setExportHeight] = useState(1080);

  const activeNode = useMemo(
    () => nodes.find((n) => n.id === activeId) ?? nodes[0],
    [activeId, nodes],
  );

  const updateNode = useCallback((id: string, patch: Partial<MeshNode>) => {
    setNodes((prev) => prev.map((n) => (n.id === id ? { ...n, ...patch } : n)));
  }, []);

  const applyPreset = (preset: MeshPreset) => {
    setBase(preset.base);
    setWarp(preset.warp);
    setGrain(preset.grain);
    const next = preset.nodes.map((n, i) => ({ ...n, id: `n-${Date.now()}-${i}` }));
    setNodes(next);
    setActiveId(next[0].id);
  };

  const shuffleFlow = () => {
    setNodes((prev) =>
      prev.map((n) => ({
        ...n,
        x: Math.round(10 + Math.random() * 80),
        y: Math.round(10 + Math.random() * 80),
        spread: Math.round(42 + Math.random() * 34),
      })),
    );
    setWarp((w) => Math.round(clamp(w + (Math.random() * 24 - 12), 15, 85)));
  };

  const addNodeAt = (x: number, y: number) => {
    if (nodes.length >= 8) {
      toast("Maximum 8 color nodes reached");
      return;
    }
    const palette = ["#f43f5e", "#8b5cf6", "#06b6d4", "#f59e0b", "#10b981", "#ec4899"];
    const color = palette[nodes.length % palette.length];
    const next: MeshNode = {
      id: `n-${Date.now()}`,
      color,
      x: clamp(Math.round(x), 4, 96),
      y: clamp(Math.round(y), 4, 96),
      spread: 56,
    };
    setNodes((prev) => [...prev, next]);
    setActiveId(next.id);
  };

  const removeNode = (id: string) => {
    if (nodes.length <= 2) {
      toast("Keep at least 2 color nodes");
      return;
    }
    setNodes((prev) => {
      const next = prev.filter((n) => n.id !== id);
      if (activeId === id && next[0]) setActiveId(next[0].id);
      return next;
    });
  };

  const resetAll = () => {
    applyPreset(presets[0]);
  };

  const updatePointerPos = (clientX: number, clientY: number, id: string) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = clamp(((clientX - rect.left) / rect.width) * 100, 2, 98);
    const y = clamp(((clientY - rect.top) / rect.height) * 100, 2, 98);
    updateNode(id, { x: Math.round(x), y: Math.round(y) });
  };

  const radialCssLayers = useMemo(() => {
    return nodes
      .map((node) => {
        const stop = Math.round(clamp(node.spread + warp * 0.25, 28, 92));
        return `radial-gradient(at ${node.x}% ${node.y}%, ${node.color} 0px, transparent ${stop}%)`;
      })
      .join(",\n    ");
  }, [nodes, warp]);

  const svgMarkup = useMemo(
    () => buildMeshSvg(base, nodes, warp, grain, 1600, 1000),
    [base, nodes, warp, grain],
  );

  const cssCode = useMemo(() => {
    if (cssMode === "radial") {
      return `background-color: ${base};\nbackground-image:\n    ${radialCssLayers};`;
    }
    const encoded = encodeURIComponent(svgMarkup.replace(/\s+/g, " ").trim());
    return `background-color: ${base};\nbackground-image: url("data:image/svg+xml,${encoded}");\nbackground-size: cover;\nbackground-position: center;`;
  }, [base, cssMode, radialCssLayers, svgMarkup]);

  const handleExport = async () => {
    const w = clamp(Math.round(exportWidth) || 1920, 100, 4096);
    const h = clamp(Math.round(exportHeight) || 1080, 100, 4096);

    if (exportFormat === "svg") {
      downloadText(buildMeshSvg(base, nodes, warp, grain, w, h), "mesh-gradient.svg", "image/svg+xml");
      toast("Downloaded SVG mesh");
      return;
    }

    const canvas = createCanvas(w, h);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    const blurPx = Math.round(((70 + warp * 1.45) / 1600) * Math.max(w, h));
    ctx.save();
    ctx.filter = `blur(${Math.max(12, blurPx)}px)`;
    nodes.forEach((node, index) => {
      const cx = (node.x / 100) * w;
      const cy = (node.y / 100) * h;
      const r = ((node.spread + 18) / 100) * Math.max(w, h) * 0.56;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      grad.addColorStop(0, hexToRgba(node.color, 0.94));
      grad.addColorStop(0.55, hexToRgba(node.color, 0.55));
      grad.addColorStop(1, hexToRgba(node.color, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(
        cx,
        cy,
        r,
        r * (0.78 + (index % 3) * 0.14),
        ((index * 37 + warp) * Math.PI) / 180,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    });
    ctx.restore();

    if (grain > 0) {
      const noiseCanvas = createCanvas(Math.min(w, 600), Math.min(h, 600));
      const nctx = noiseCanvas.getContext("2d");
      if (nctx) {
        const img = nctx.createImageData(noiseCanvas.width, noiseCanvas.height);
        const data = img.data;
        const alpha = Math.round((grain / 100) * 48);
        for (let i = 0; i < data.length; i += 4) {
          const v = Math.random() * 255;
          data[i] = v;
          data[i + 1] = v;
          data[i + 2] = v;
          data[i + 3] = alpha;
        }
        nctx.putImageData(img, 0, 0);
        ctx.save();
        ctx.globalCompositeOperation = "overlay";
        const pattern = ctx.createPattern(noiseCanvas, "repeat");
        if (pattern) {
          ctx.fillStyle = pattern;
          ctx.fillRect(0, 0, w, h);
        }
        ctx.restore();
      }
    }

    const mime =
      exportFormat === "jpg"
        ? "image/jpeg"
        : exportFormat === "webp"
          ? "image/webp"
          : "image/png";
    const blob = await canvasToBlob(canvas, mime, 0.94);
    await downloadBlob(blob, `mesh-gradient.${exportFormat}`);
    toast(`Exported ${exportFormat.toUpperCase()} (${w}×${h})`);
  };

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="Fluid & grainy mesh preview"
            meta="Drag numbered nodes or double-click canvas to add a color point"
            actions={
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="chip">{nodes.length} beams</span>
                <span className="chip">Warp {warp}%</span>
                <span className="chip">Grain {grain}%</span>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setShowHandles((v) => !v)}
                >
                  {showHandles ? (
                    <>
                      <Eye className="h-3.5 w-3.5" /> Handles on
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3.5 w-3.5" /> Handles off
                    </>
                  )}
                </button>
                <button type="button" className="btn btn-sm" onClick={shuffleFlow}>
                  <Shuffle className="h-3.5 w-3.5" /> Shuffle flow
                </button>
              </div>
            }
            footer={
              <PreviewFooter>
                Tip: Drag any node handle · Double-click canvas to drop a new beam
              </PreviewFooter>
            }
          >
            <div
              ref={stageRef}
              onDoubleClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                addNodeAt(
                  ((e.clientX - rect.left) / rect.width) * 100,
                  ((e.clientY - rect.top) / rect.height) * 100,
                );
              }}
              onPointerMove={(e) => {
                if (dragIdRef.current) {
                  updatePointerPos(e.clientX, e.clientY, dragIdRef.current);
                }
              }}
              onPointerUp={() => {
                dragIdRef.current = null;
              }}
              onPointerLeave={() => {
                dragIdRef.current = null;
              }}
              className="relative h-[320px] w-full select-none overflow-hidden rounded-xl border border-line sm:h-[380px]"
              style={{
                backgroundColor: base,
                backgroundImage: radialCssLayers,
              }}
            >
              {/* Soft warp glow layer */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  backdropFilter: `blur(${Math.round(warp * 0.45)}px)`,
                }}
              />
              {/* Grain overlay */}
              {grain > 0 ? (
                <div
                  className="pointer-events-none absolute inset-0 mix-blend-overlay"
                  style={{
                    opacity: (grain / 100) * 0.45,
                    backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
                  }}
                />
              ) : null}

              {/* Draggable node handles */}
              {showHandles
                ? nodes.map((node, index) => {
                    const isActive = node.id === activeNode?.id;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          e.currentTarget.setPointerCapture(e.pointerId);
                          dragIdRef.current = node.id;
                          setActiveId(node.id);
                        }}
                        style={{
                          left: `${node.x}%`,
                          top: `${node.y}%`,
                          backgroundColor: node.color,
                        }}
                        className={cn(
                          "absolute z-10 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 cursor-grab items-center justify-center rounded-full border-2 border-white font-mono text-[11px] font-bold text-white shadow-[0_4px_12px_rgba(0,0,0,0.35)] transition-transform active:cursor-grabbing",
                          isActive && "scale-125 ring-4 ring-white/45",
                        )}
                        aria-label={`Color node ${index + 1}`}
                      >
                        {index + 1}
                      </button>
                    );
                  })
                : null}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
                  Quick flow:
                </span>
                {presets.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="chip hover:border-line-strong hover:text-ink"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ background: preset.nodes[0].color }}
                    />
                    {preset.name}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
                  CSS mode:
                </span>
                <Segmented
                  className="w-auto"
                  value={cssMode}
                  onChange={setCssMode}
                  options={[
                    { value: "fluid", label: "Fluid SVG-CSS" },
                    { value: "radial", label: "Pure Radial CSS" },
                  ]}
                />
              </div>
            </div>
          </PreviewCard>

          <PreviewCard
            title="Generated CSS"
            meta={
              cssMode === "fluid"
                ? "Self-contained fluid mesh + grain SVG background"
                : "Lightweight pure CSS radial-gradient layers"
            }
            actions={<CopyButton text={cssCode} label="Copy CSS" variant="primary" />}
          >
            <CodeBlock code={cssCode} label="CSS output" language="css" />
          </PreviewCard>
        </>
      }
      controls={
        <>
          <ControlCard
            title="Mesh controls"
            subtitle="Customize nodes, warp, and grain"
            actions={
              <button type="button" className="btn btn-ghost btn-sm" onClick={resetAll}>
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            }
          >
            <ControlSection title="Atmosphere">
              <ColorField label="Base canvas" value={base} onChange={setBase} />
              <Slider
                label="Wave warp"
                value={warp}
                min={0}
                max={100}
                unit="%"
                onChange={setWarp}
              />
              <Slider
                label="Film grain"
                value={grain}
                min={0}
                max={100}
                unit="%"
                onChange={setGrain}
              />
            </ControlSection>

            <ControlSection
              title={`Color nodes (${nodes.length}/8)`}
              action={
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => addNodeAt(50, 50)}
                  disabled={nodes.length >= 8}
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              }
            >
              <div className="flex flex-wrap gap-1.5">
                {nodes.map((node, index) => (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setActiveId(node.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition",
                      node.id === activeNode?.id
                        ? "border-ink bg-panel-2 text-ink"
                        : "border-line bg-panel text-muted hover:border-line-strong",
                    )}
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-black/15"
                      style={{ background: node.color }}
                    />
                    #{index + 1}
                  </button>
                ))}
              </div>

              {activeNode ? (
                <div className="space-y-3 rounded-xl border border-line bg-panel-2/60 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">
                      Node #{nodes.findIndex((n) => n.id === activeNode.id) + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeNode(activeNode.id)}
                      className="text-xs font-semibold text-muted hover:text-red-500"
                      disabled={nodes.length <= 2}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <ColorField
                    label="Color"
                    value={activeNode.color}
                    onChange={(color) => updateNode(activeNode.id, { color })}
                  />
                  <Slider
                    label="X position"
                    value={activeNode.x}
                    min={0}
                    max={100}
                    unit="%"
                    compact
                    onChange={(x) => updateNode(activeNode.id, { x })}
                  />
                  <Slider
                    label="Y position"
                    value={activeNode.y}
                    min={0}
                    max={100}
                    unit="%"
                    compact
                    onChange={(y) => updateNode(activeNode.id, { y })}
                  />
                  <Slider
                    label="Spread"
                    value={activeNode.spread}
                    min={20}
                    max={90}
                    unit="%"
                    compact
                    onChange={(spread) => updateNode(activeNode.id, { spread })}
                  />
                </div>
              ) : null}
            </ControlSection>

            <ControlSection title="Export asset" hint="High-res raster or vector SVG">
              <Segmented
                value={exportFormat}
                onChange={setExportFormat}
                options={[
                  { value: "png", label: "PNG" },
                  { value: "jpg", label: "JPG" },
                  { value: "webp", label: "WebP" },
                  { value: "svg", label: "SVG" },
                ]}
              />
              <div className="grid grid-cols-2 gap-1.5">
                {exportSizes.map((size) => (
                  <button
                    key={size.label}
                    type="button"
                    onClick={() => {
                      setExportWidth(size.width);
                      setExportHeight(size.height);
                    }}
                    className={cn(
                      "rounded-lg border px-2.5 py-1.5 text-left font-mono text-[10.5px] font-semibold transition",
                      exportWidth === size.width && exportHeight === size.height
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-line bg-panel text-muted hover:border-line-strong",
                    )}
                  >
                    {size.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <NumberField
                  label="Width"
                  value={exportWidth}
                  min={100}
                  max={4096}
                  unit="px"
                  onChange={setExportWidth}
                />
                <NumberField
                  label="Height"
                  value={exportHeight}
                  min={100}
                  max={4096}
                  unit="px"
                  onChange={setExportHeight}
                />
              </div>
              <button
                type="button"
                onClick={handleExport}
                className="btn btn-accent w-full"
              >
                <Download className="h-4 w-4" />
                Download {exportFormat.toUpperCase()}
              </button>
            </ControlSection>
          </ControlCard>
        </>
      }
    />
  );
}
