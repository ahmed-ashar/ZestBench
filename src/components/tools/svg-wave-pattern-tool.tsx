"use client";

import { Download, RotateCcw, Shuffle } from "lucide-react";
import { useMemo, useState } from "react";
import {
  CodeBlock,
  ColorField,
  CopyButton,
  Segmented,
  Slider,
  Tabs,
  Toggle,
  useToast,
} from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { downloadText, seededRandom } from "@/lib/utils";

type StudioTab = "waves" | "patterns";
type WaveStyle = "smooth" | "peaks" | "steps";
type PatternKind = "dots" | "grid" | "stripes" | "crosshatch" | "isometric";

function buildWaveSvg(
  layers: number,
  style: WaveStyle,
  amplitude: number,
  points: number,
  color: string,
  flip: boolean,
  seed: number,
): string {
  const w = 1440;
  const h = 320;
  const rand = seededRandom(seed);
  const paths: string[] = [];

  for (let l = 0; l < layers; l++) {
    const baseY = 120 + l * 36;
    const opacity = layers === 1 ? 1 : Number((0.28 + ((l + 1) / layers) * 0.72).toFixed(2));
    const coords: Array<[number, number]> = [];
    for (let i = 0; i <= points; i++) {
      const x = Math.round((w / points) * i);
      const wave = Math.sin((i / points) * Math.PI * 2 + l * 1.1 + rand() * 0.9);
      const y = Math.round(Math.max(24, Math.min(h - 24, baseY + wave * amplitude)));
      coords.push([x, y]);
    }

    let d = `M 0 ${h} L ${coords[0][0]} ${coords[0][1]}`;
    if (style === "peaks") {
      for (let i = 1; i < coords.length; i++) {
        d += ` L ${coords[i][0]} ${coords[i][1]}`;
      }
    } else if (style === "steps") {
      for (let i = 1; i < coords.length; i++) {
        d += ` H ${coords[i][0]} V ${coords[i][1]}`;
      }
    } else {
      for (let i = 1; i < coords.length; i++) {
        const [x0, y0] = coords[i - 1];
        const [x1, y1] = coords[i];
        const cx = Math.round((x0 + x1) / 2);
        d += ` C ${cx} ${y0}, ${cx} ${y1}, ${x1} ${y1}`;
      }
    }
    d += ` L ${w} ${h} Z`;
    paths.push(`  <path d="${d}" fill="${color}" fill-opacity="${opacity}" />`);
  }

  const groupOpen = flip ? `  <g transform="scale(1,-1) translate(0,-${h})">\n` : "";
  const groupClose = flip ? `\n  </g>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">\n${groupOpen}${paths.join("\n")}${groupClose}\n</svg>`;
}

function buildPatternSvg(kind: PatternKind, size: number, fg: string, opacity: number): string {
  const op = (opacity / 100).toFixed(2);
  let inner = "";
  if (kind === "dots") {
    inner = `<circle cx="${size / 2}" cy="${size / 2}" r="${Math.max(1.2, size * 0.1)}" fill="${fg}" fill-opacity="${op}" />`;
  } else if (kind === "grid") {
    inner = `<path d="M ${size} 0 L 0 0 0 ${size}" fill="none" stroke="${fg}" stroke-opacity="${op}" stroke-width="1" />`;
  } else if (kind === "stripes") {
    inner = `<path d="M-2,2 l4,-4 M0,${size} l${size},-${size} M${size - 2},${size + 2} l4,-4" stroke="${fg}" stroke-opacity="${op}" stroke-width="2" />`;
  } else if (kind === "crosshatch") {
    inner = `<path d="M0 0 L${size} ${size} M${size} 0 L0 ${size}" stroke="${fg}" stroke-opacity="${op}" stroke-width="1" />`;
  } else {
    const half = size / 2;
    inner = `<path d="M${half} 0 L${size} ${half} L${half} ${size} L0 ${half} Z" fill="none" stroke="${fg}" stroke-opacity="${op}" stroke-width="1" />`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${inner}</svg>`;
}

export function SvgWavePatternTool() {
  const toast = useToast();
  const [tab, setTab] = useState<StudioTab>("waves");

  // Waves
  const [layers, setLayers] = useState(3);
  const [waveStyle, setWaveStyle] = useState<WaveStyle>("smooth");
  const [amplitude, setAmplitude] = useState(46);
  const [points, setPoints] = useState(6);
  const [waveColor, setWaveColor] = useState("#ea580c");
  const [flip, setFlip] = useState(false);
  const [seed, setSeed] = useState(42);

  // Patterns
  const [patternKind, setPatternKind] = useState<PatternKind>("dots");
  const [tileSize, setTileSize] = useState(24);
  const [patternOpacity, setPatternOpacity] = useState(32);
  const [patternFg, setPatternFg] = useState("#ea580c");
  const [patternBg, setPatternBg] = useState("#111215");

  const waveSvg = useMemo(
    () => buildWaveSvg(layers, waveStyle, amplitude, points, waveColor, flip, seed),
    [amplitude, flip, layers, points, seed, waveColor, waveStyle],
  );

  const patternSvg = useMemo(
    () => buildPatternSvg(patternKind, tileSize, patternFg, patternOpacity),
    [patternFg, patternKind, patternOpacity, tileSize],
  );

  const patternDataUri = useMemo(
    () => `data:image/svg+xml;utf8,${encodeURIComponent(patternSvg)}`,
    [patternSvg],
  );

  const patternCss = useMemo(
    () =>
      `.pattern-bg {\n  background-color: ${patternBg};\n  background-image: url("${patternDataUri}");\n  background-size: ${tileSize}px ${tileSize}px;\n}`,
    [patternBg, patternDataUri, tileSize],
  );

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="SVG waves & repeatable CSS patterns"
            meta="Generate layered section dividers and crisp zero-image SVG background tiles"
            actions={
              tab === "waves" ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSeed((s) => s + 13)}
                    className="btn btn-sm"
                  >
                    <Shuffle className="h-3.5 w-3.5" /> Randomize
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      downloadText(waveSvg, "zestbench-wave.svg", "image/svg+xml");
                      toast("Downloaded zestbench-wave.svg");
                    }}
                    className="btn btn-primary btn-sm"
                  >
                    <Download className="h-3.5 w-3.5" /> .SVG
                  </button>
                </div>
              ) : (
                <CopyButton text={patternCss} label="Copy CSS" variant="primary" />
              )
            }
            footer={
              <PreviewFooter>
                {tab === "waves"
                  ? `${layers} wave layer${layers === 1 ? "" : "s"} · ${waveStyle} · Crisp scalable SVG`
                  : `${patternKind} pattern · ${tileSize}×${tileSize}px SVG Data URI tile`}
              </PreviewFooter>
            }
          >
            <Tabs<StudioTab>
              value={tab}
              onChange={setTab}
              className="mb-4"
              tabs={[
                { value: "waves", label: "SVG Section Waves" },
                { value: "patterns", label: "CSS Background Patterns" },
              ]}
            />

            {tab === "waves" ? (
              <div className="overflow-hidden rounded-xl border border-line bg-panel-2">
                <div className="flex min-h-[260px] flex-col justify-between bg-bg">
                  {flip ? (
                    <div className="w-full" dangerouslySetInnerHTML={{ __html: waveSvg }} />
                  ) : null}
                  <div className="px-6 py-8 text-center">
                    <p className="font-heading text-lg font-extrabold text-ink">Section Divider Preview</p>
                    <p className="mt-1 text-xs text-muted">
                      Responsive 1440×320 SVG wave ready for hero & footer transitions
                    </p>
                  </div>
                  {!flip ? (
                    <div className="w-full" dangerouslySetInnerHTML={{ __html: waveSvg }} />
                  ) : null}
                </div>
              </div>
            ) : (
              <div
                style={{
                  backgroundColor: patternBg,
                  backgroundImage: `url("${patternDataUri}")`,
                  backgroundSize: `${tileSize}px ${tileSize}px`,
                }}
                className="flex min-h-[280px] items-center justify-center rounded-xl border border-line p-6"
              >
                <div className="rounded-xl border border-white/15 bg-black/55 px-5 py-3 text-center text-white backdrop-blur-sm">
                  <p className="font-heading text-base font-extrabold capitalize">
                    {patternKind} Pattern Tile
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] opacity-80">
                    {tileSize}px × {tileSize}px · Pure CSS Data URI
                  </p>
                </div>
              </div>
            )}
          </PreviewCard>

          <PreviewCard
            title={tab === "waves" ? "Generated SVG markup" : "Generated CSS background"}
            meta="Zero external image assets needed"
          >
            <CodeBlock
              code={tab === "waves" ? waveSvg : patternCss}
              label={tab === "waves" ? "SVG" : "CSS PATTERN"}
              language={tab === "waves" ? "xml" : "css"}
              maxHeight={260}
            />
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title={tab === "waves" ? "Wave settings" : "Pattern settings"}
          subtitle="Shape, density & colors"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setLayers(3);
                setWaveStyle("smooth");
                setAmplitude(46);
                setPoints(6);
                setWaveColor("#ea580c");
                setFlip(false);
                setPatternKind("dots");
                setTileSize(24);
                setPatternOpacity(32);
                setPatternFg("#ea580c");
                setPatternBg("#111215");
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          {tab === "waves" ? (
            <ControlSection title="Wave geometry">
              <Segmented<WaveStyle>
                ariaLabel="Wave geometry style"
                value={waveStyle}
                onChange={setWaveStyle}
                options={[
                  { value: "smooth", label: "Smooth" },
                  { value: "peaks", label: "Peaks" },
                  { value: "steps", label: "Steps" },
                ]}
              />
              <Slider label="Layers" value={layers} min={1} max={4} step={1} onChange={setLayers} />
              <Slider label="Amplitude" value={amplitude} min={12} max={90} step={2} unit="px" onChange={setAmplitude} />
              <Slider label="Wave segments" value={points} min={2} max={12} step={1} onChange={setPoints} />
              <ColorField label="Wave color" value={waveColor} onChange={setWaveColor} />
              <Toggle label="Flip to top divider" checked={flip} onChange={setFlip} />
            </ControlSection>
          ) : (
            <ControlSection title="Tile pattern">
              <Segmented<PatternKind>
                ariaLabel="Pattern style"
                value={patternKind}
                onChange={setPatternKind}
                className="grid grid-cols-2"
                options={[
                  { value: "dots", label: "Dots" },
                  { value: "grid", label: "Grid" },
                  { value: "stripes", label: "Stripes" },
                  { value: "crosshatch", label: "Crosshatch" },
                  { value: "isometric", label: "Diamond" },
                ]}
              />
              <Slider label="Tile size" value={tileSize} min={10} max={64} step={2} unit="px" onChange={setTileSize} />
              <Slider label="Pattern opacity" value={patternOpacity} min={8} max={100} unit="%" onChange={setPatternOpacity} />
              <ColorField label="Pattern ink" value={patternFg} onChange={setPatternFg} />
              <ColorField label="Background color" value={patternBg} onChange={setPatternBg} />
            </ControlSection>
          )}

          <ControlSection title="Summary">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Mode" value={tab === "waves" ? "Wave SVG" : "CSS Tile"} />
              <MiniStat label="Size" value={tab === "waves" ? `${waveSvg.length} B` : `${tileSize}px`} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
