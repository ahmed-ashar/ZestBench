"use client";

import { ArrowLeftRight, Check, Copy, Sparkles, X } from "lucide-react";
import { useMemo, useState } from "react";
import {
  ControlCard,
  ControlSection,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import {
  CodeBlock,
  ColorField,
  Field,
  Tabs,
  useToast,
} from "@/components/ui";
import { cn, copyText } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  Color math helpers (WCAG 2.1 + perceptual Tailwind shade ramp)            */
/* -------------------------------------------------------------------------- */

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number) {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }
  return [h, s * 100, l * 100];
}

function hslToHex(h: number, s: number, l: number) {
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0,
    g = 0,
    b = 0;
  const hh = ((h % 360) + 360) % 360;
  if (hh < 60) [r, g, b] = [c, x, 0];
  else if (hh < 120) [r, g, b] = [x, c, 0];
  else if (hh < 180) [r, g, b] = [0, c, x];
  else if (hh < 240) [r, g, b] = [0, x, c];
  else if (hh < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

function relativeLuminance(hex: string) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hex1: string, hex2: string) {
  const l1 = relativeLuminance(hex1);
  const l2 = relativeLuminance(hex2);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

function suggestPassingColor(fg: string, bg: string, target = 4.5): string {
  const [r, g, b] = hexToRgb(fg);
  const [h, s, l] = rgbToHsl(r, g, b);
  const bgLum = relativeLuminance(bg);
  const darken = bgLum > 0.35;

  for (let step = 1; step <= 100; step++) {
    const nextL = darken ? Math.max(0, l - step) : Math.min(100, l + step);
    const candidate = hslToHex(h, s, nextL);
    if (contrastRatio(candidate, bg) >= target) return candidate;
  }
  return darken ? "#111111" : "#ffffff";
}

const SHADE_STEPS: Array<{ stop: number; targetL: number; satMult: number }> = [
  { stop: 50, targetL: 97, satMult: 0.92 },
  { stop: 100, targetL: 93, satMult: 0.95 },
  { stop: 200, targetL: 85, satMult: 0.97 },
  { stop: 300, targetL: 74, satMult: 0.99 },
  { stop: 400, targetL: 62, satMult: 1.0 },
  { stop: 500, targetL: 52, satMult: 1.0 },
  { stop: 600, targetL: 44, satMult: 0.98 },
  { stop: 700, targetL: 36, satMult: 0.94 },
  { stop: 800, targetL: 28, satMult: 0.88 },
  { stop: 900, targetL: 21, satMult: 0.82 },
  { stop: 950, targetL: 12, satMult: 0.78 },
];

const QUICK_PAIRS = [
  { name: "Zest Brand", fg: "#ea580c", bg: "#ffffff" },
  { name: "Obsidian Orange", fg: "#fb923c", bg: "#111215" },
  { name: "Ink on Paper", fg: "#18181b", bg: "#fafafa" },
  { name: "Mint on Slate", fg: "#34d399", bg: "#0f172a" },
  { name: "Amber Warning", fg: "#92400e", bg: "#fef3c7" },
];

export function ColorContrastPaletteTool() {
  const toast = useToast();
  const [fg, setFg] = useState("#ea580c");
  const [bg, setBg] = useState("#ffffff");
  const [scaleBase, setScaleBase] = useState("#ea580c");
  const [tokenName, setTokenName] = useState("brand");
  const [exportTab, setExportTab] = useState<"css" | "tailwind">("css");

  const ratio = useMemo(() => contrastRatio(fg, bg), [fg, bg]);
  const aaNormal = ratio >= 4.5;
  const aaLarge = ratio >= 3.0;
  const aaaNormal = ratio >= 7.0;
  const aaaLarge = ratio >= 4.5;

  const shades = useMemo(() => {
    const [r, g, b] = hexToRgb(scaleBase);
    const [h, s] = rgbToHsl(r, g, b);
    return SHADE_STEPS.map(({ stop, targetL, satMult }) => {
      const hex = hslToHex(h, Math.min(100, s * satMult), targetL);
      const onWhite = contrastRatio(hex, "#ffffff");
      const onDark = contrastRatio(hex, "#111215");
      return {
        stop,
        hex,
        textColor: onDark > onWhite ? "#111215" : "#ffffff",
      };
    });
  }, [scaleBase]);

  const cleanName = tokenName.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "") || "brand";

  const cssVarsCode = useMemo(() => {
    const lines = shades.map((s) => `  --${cleanName}-${s.stop}: ${s.hex};`).join("\n");
    return `:root {\n${lines}\n}`;
  }, [shades, cleanName]);

  const tailwindCode = useMemo(() => {
    const lines = shades.map((s) => `        ${s.stop}: "${s.hex}",`).join("\n");
    return `// tailwind.config.ts\ncolors: {\n  ${cleanName}: {\n${lines}\n  },\n}`;
  }, [shades, cleanName]);

  const handleFixAA = () => {
    const next = suggestPassingColor(fg, bg, 4.5);
    setFg(next);
    toast(`Adjusted foreground to ${next} for WCAG AA (≥ 4.5:1)`);
  };

  const handleCopyHex = async (hex: string, stop: number) => {
    await copyText(hex);
    toast(`Copied ${cleanName}-${stop} (${hex})`);
  };

  const badgeClass = (pass: boolean) =>
    cn(
      "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold",
      pass
        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
        : "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-300",
    );

  return (
    <ToolLayout
      preview={
        <div className="space-y-4">
          {/* WCAG Contrast Card */}
          <PreviewCard
            title="WCAG 2.1 contrast checker"
            meta={`Foreground ${fg.toUpperCase()} on Background ${bg.toUpperCase()}`}
            actions={
              <div className="flex items-center gap-2">
                {!aaNormal ? (
                  <button type="button" className="btn btn-sm btn-accent" onClick={handleFixAA}>
                    <Sparkles className="h-3.5 w-3.5" /> Auto-fix to AA
                  </button>
                ) : null}
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    const prevFg = fg;
                    setFg(bg);
                    setBg(prevFg);
                  }}
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" /> Swap
                </button>
              </div>
            }
          >
            <div className="grid gap-4 md:grid-cols-[200px_minmax(0,1fr)]">
              {/* Ratio score box */}
              <div className="flex flex-col items-center justify-center rounded-xl border border-line bg-panel-2 p-4 text-center">
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                  Contrast Ratio
                </span>
                <p className="mt-1 font-display text-4xl font-extrabold tracking-tight">
                  {ratio.toFixed(2)}
                  <span className="text-lg text-muted">:1</span>
                </p>
                <span
                  className={cn(
                    "mt-2 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold",
                    aaaNormal
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                      : aaNormal
                        ? "bg-brand-500/15 text-brand-600 dark:text-brand-300"
                        : "bg-red-500/15 text-red-600 dark:text-red-300",
                  )}
                >
                  {aaaNormal ? "Excellent (AAA)" : aaNormal ? "Passes AA" : aaLarge ? "Large Text Only" : "Fails WCAG"}
                </span>
              </div>

              {/* Live sample card */}
              <div
                className="flex flex-col justify-between rounded-xl border border-line p-5 transition-colors"
                style={{ backgroundColor: bg, color: fg }}
              >
                <div>
                  <span
                    className="inline-block rounded-full px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wider"
                    style={{ backgroundColor: `${fg}1f`, color: fg }}
                  >
                    Live UI Preview
                  </span>
                  <h3 className="mt-2 font-display text-xl font-bold tracking-tight">
                    Design interfaces everyone can read.
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed opacity-90">
                    Normal body text needs at least 4.5:1 contrast for WCAG AA compliance, while large
                    display headings (18pt+ or 14pt bold) require at least 3.0:1.
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span
                    className="rounded-lg px-3 py-1.5 text-xs font-bold"
                    style={{ backgroundColor: fg, color: bg }}
                  >
                    Inverted Button
                  </span>
                  <span
                    className="rounded-lg border px-3 py-1.5 text-xs font-bold"
                    style={{ borderColor: fg, color: fg }}
                  >
                    Outlined Pill
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <span className={badgeClass(aaNormal)}>
                {aaNormal ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                AA Normal (4.5:1)
              </span>
              <span className={badgeClass(aaLarge)}>
                {aaLarge ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                AA Large (3.0:1)
              </span>
              <span className={badgeClass(aaaNormal)}>
                {aaaNormal ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                AAA Normal (7.0:1)
              </span>
              <span className={badgeClass(aaaLarge)}>
                {aaaLarge ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                AAA Large (4.5:1)
              </span>
            </div>
          </PreviewCard>

          {/* Tailwind 50-950 Palette Generator */}
          <PreviewCard
            title="Tailwind 50–950 shade scale"
            meta={`Click any swatch to copy its hex · Token "${cleanName}"`}
            actions={
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setScaleBase(fg);
                  toast(`Synced palette base to ${fg}`);
                }}
              >
                Use foreground color
              </button>
            }
            footer={<PreviewFooter>Calculated using WCAG 2.1 relative luminance formula</PreviewFooter>}
          >
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-11">
              {shades.map((swatch) => (
                <button
                  key={swatch.stop}
                  type="button"
                  onClick={() => handleCopyHex(swatch.hex, swatch.stop)}
                  className="group flex flex-col justify-between rounded-xl border border-black/10 p-2 text-left transition hover:-translate-y-0.5 hover:shadow-md"
                  style={{ backgroundColor: swatch.hex, color: swatch.textColor, minHeight: 82 }}
                  title={`Copy ${swatch.hex}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold">{swatch.stop}</span>
                    <Copy className="h-3 w-3 opacity-0 transition group-hover:opacity-90" />
                  </div>
                  <span className="font-mono text-[10px] uppercase opacity-90">{swatch.hex}</span>
                </button>
              ))}
            </div>

            <div className="mt-4">
              <Tabs
                value={exportTab}
                onChange={setExportTab}
                tabs={[
                  { value: "css", label: "CSS Variables" },
                  { value: "tailwind", label: "Tailwind Config" },
                ]}
              />
              <div className="mt-3">
                <CodeBlock
                  label={exportTab === "css" ? "CSS Variables" : "Tailwind Config"}
                  language={exportTab === "css" ? "css" : "ts"}
                  code={exportTab === "css" ? cssVarsCode : tailwindCode}
                  maxHeight={230}
                />
              </div>
            </div>
          </PreviewCard>
        </div>
      }
      controls={
        <ControlCard title="Color controls" subtitle="Test contrast & generate design scales">
          <ControlSection title="Contrast pair">
            <ColorField label="Foreground (Text)" value={fg} onChange={setFg} />
            <ColorField label="Background (Surface)" value={bg} onChange={setBg} />
            <div className="space-y-1.5 pt-1">
              <span className="field-label">Quick pairs</span>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PAIRS.map((pair) => (
                  <button
                    key={pair.name}
                    type="button"
                    onClick={() => {
                      setFg(pair.fg);
                      setBg(pair.bg);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-panel-2 px-2 py-1 text-[11px] font-semibold hover:border-brand-500/50"
                  >
                    <span
                      className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-black/15 text-[8px] font-black"
                      style={{ backgroundColor: pair.bg, color: pair.fg }}
                    >
                      A
                    </span>
                    {pair.name}
                  </button>
                ))}
              </div>
            </div>
          </ControlSection>

          <ControlSection title="Shade scale settings">
            <ColorField label="Base palette hex" value={scaleBase} onChange={setScaleBase} />
            <Field label="Token prefix" hint="Used in CSS & Tailwind export">
              <input
                type="text"
                className="input font-mono text-[12.5px]"
                value={tokenName}
                onChange={(e) => setTokenName(e.target.value)}
                placeholder="brand"
              />
            </Field>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
