"use client";

import { Check, Copy, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { NumberField, SelectField, Tabs, useToast } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { copyText } from "@/lib/utils";

type UnitCategory = "css" | "storage" | "length" | "weight" | "temperature";

interface UnitDef {
  id: string;
  label: string;
  symbol: string;
  toBase: (v: number, ctx: CssContext) => number;
  fromBase: (b: number, ctx: CssContext) => number;
}

interface CssContext {
  rootFont: number;
  parentFont: number;
  vw: number;
  vh: number;
}

const CATEGORY_UNITS: Record<UnitCategory, UnitDef[]> = {
  css: [
    { id: "px", label: "Pixels", symbol: "px", toBase: (v) => v, fromBase: (b) => b },
    {
      id: "rem",
      label: "Root EM",
      symbol: "rem",
      toBase: (v, c) => v * c.rootFont,
      fromBase: (b, c) => b / c.rootFont,
    },
    {
      id: "em",
      label: "Element EM",
      symbol: "em",
      toBase: (v, c) => v * c.parentFont,
      fromBase: (b, c) => b / c.parentFont,
    },
    {
      id: "pct",
      label: "Percent",
      symbol: "%",
      toBase: (v, c) => (v / 100) * c.parentFont,
      fromBase: (b, c) => (b / c.parentFont) * 100,
    },
    {
      id: "vw",
      label: "Viewport Width",
      symbol: "vw",
      toBase: (v, c) => (v / 100) * c.vw,
      fromBase: (b, c) => (b / c.vw) * 100,
    },
    {
      id: "vh",
      label: "Viewport Height",
      symbol: "vh",
      toBase: (v, c) => (v / 100) * c.vh,
      fromBase: (b, c) => (b / c.vh) * 100,
    },
    {
      id: "pt",
      label: "Points",
      symbol: "pt",
      toBase: (v) => (v * 96) / 72,
      fromBase: (b) => (b * 72) / 96,
    },
  ],
  storage: [
    { id: "bit", label: "Bits", symbol: "b", toBase: (v) => v / 8, fromBase: (b) => b * 8 },
    { id: "byte", label: "Bytes", symbol: "B", toBase: (v) => v, fromBase: (b) => b },
    { id: "kb", label: "Kilobytes (1024)", symbol: "KB", toBase: (v) => v * 1024, fromBase: (b) => b / 1024 },
    { id: "mb", label: "Megabytes", symbol: "MB", toBase: (v) => v * 1024 ** 2, fromBase: (b) => b / 1024 ** 2 },
    { id: "gb", label: "Gigabytes", symbol: "GB", toBase: (v) => v * 1024 ** 3, fromBase: (b) => b / 1024 ** 3 },
    { id: "tb", label: "Terabytes", symbol: "TB", toBase: (v) => v * 1024 ** 4, fromBase: (b) => b / 1024 ** 4 },
  ],
  length: [
    { id: "mm", label: "Millimeters", symbol: "mm", toBase: (v) => v / 1000, fromBase: (b) => b * 1000 },
    { id: "cm", label: "Centimeters", symbol: "cm", toBase: (v) => v / 100, fromBase: (b) => b * 100 },
    { id: "m", label: "Meters", symbol: "m", toBase: (v) => v, fromBase: (b) => b },
    { id: "km", label: "Kilometers", symbol: "km", toBase: (v) => v * 1000, fromBase: (b) => b / 1000 },
    { id: "in", label: "Inches", symbol: "in", toBase: (v) => v * 0.0254, fromBase: (b) => b / 0.0254 },
    { id: "ft", label: "Feet", symbol: "ft", toBase: (v) => v * 0.3048, fromBase: (b) => b / 0.3048 },
    { id: "yd", label: "Yards", symbol: "yd", toBase: (v) => v * 0.9144, fromBase: (b) => b / 0.9144 },
    { id: "mi", label: "Miles", symbol: "mi", toBase: (v) => v * 1609.344, fromBase: (b) => b / 1609.344 },
  ],
  weight: [
    { id: "mg", label: "Milligrams", symbol: "mg", toBase: (v) => v / 1_000_000, fromBase: (b) => b * 1_000_000 },
    { id: "g", label: "Grams", symbol: "g", toBase: (v) => v / 1000, fromBase: (b) => b * 1000 },
    { id: "kg", label: "Kilograms", symbol: "kg", toBase: (v) => v, fromBase: (b) => b },
    { id: "t", label: "Metric Tons", symbol: "t", toBase: (v) => v * 1000, fromBase: (b) => b / 1000 },
    { id: "oz", label: "Ounces", symbol: "oz", toBase: (v) => v * 0.028349523125, fromBase: (b) => b / 0.028349523125 },
    { id: "lb", label: "Pounds", symbol: "lb", toBase: (v) => v * 0.45359237, fromBase: (b) => b / 0.45359237 },
  ],
  temperature: [
    { id: "c", label: "Celsius", symbol: "°C", toBase: (v) => v, fromBase: (b) => b },
    {
      id: "f",
      label: "Fahrenheit",
      symbol: "°F",
      toBase: (v) => ((v - 32) * 5) / 9,
      fromBase: (b) => (b * 9) / 5 + 32,
    },
    {
      id: "k",
      label: "Kelvin",
      symbol: "K",
      toBase: (v) => v - 273.15,
      fromBase: (b) => b + 273.15,
    },
  ],
};

function formatConverted(num: number): string {
  if (!Number.isFinite(num)) return "—";
  if (num === 0) return "0";
  const abs = Math.abs(num);
  if (abs >= 1e9 || abs < 1e-5) return num.toExponential(4);
  return Number(num.toFixed(6)).toString();
}

export function UnitConverterTool() {
  const toast = useToast();
  const [category, setCategory] = useState<UnitCategory>("css");
  const [valueStr, setValueStr] = useState("24");
  const [fromUnit, setFromUnit] = useState("px");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // CSS context settings
  const [rootFont, setRootFont] = useState(16);
  const [parentFont, setParentFont] = useState(16);
  const [vw, setVw] = useState(1440);
  const [vh, setVh] = useState(900);

  const units = CATEGORY_UNITS[category];
  const activeFrom = units.find((u) => u.id === fromUnit) ?? units[0];

  const handleCategoryChange = (next: UnitCategory) => {
    setCategory(next);
    const defaults: Record<UnitCategory, { unit: string; value: string }> = {
      css: { unit: "px", value: "24" },
      storage: { unit: "mb", value: "256" },
      length: { unit: "m", value: "10" },
      weight: { unit: "kg", value: "5" },
      temperature: { unit: "c", value: "25" },
    };
    setFromUnit(defaults[next].unit);
    setValueStr(defaults[next].value);
  };

  const results = useMemo(() => {
    const num = Number(valueStr);
    if (!valueStr.trim() || !Number.isFinite(num)) {
      return units.map((u) => ({ unit: u, formatted: "—", copyValue: "" }));
    }
    const ctx: CssContext = {
      rootFont: Math.max(1, rootFont),
      parentFont: Math.max(1, parentFont),
      vw: Math.max(1, vw),
      vh: Math.max(1, vh),
    };
    const base = activeFrom.toBase(num, ctx);
    return units.map((u) => {
      const converted = u.fromBase(base, ctx);
      const formatted = formatConverted(converted);
      const copyValue =
        category === "css"
          ? `${formatted}${u.symbol}`
          : `${formatted} ${u.symbol}`;
      return { unit: u, formatted, copyValue };
    });
  }, [activeFrom, category, parentFont, rootFont, units, valueStr, vh, vw]);

  const handleCardCopy = async (id: string, text: string) => {
    if (!text) return;
    const ok = await copyText(text);
    if (!ok) return;
    setCopiedId(id);
    toast(`Copied ${text}`);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1400);
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Instant all-units conversion grid"
          meta="Type a number once and click any card to copy the converted value"
          footer={
            <PreviewFooter>
              Real-time client-side conversions · Zero rounding drift across {units.length} units
            </PreviewFooter>
          }
        >
          <Tabs<UnitCategory>
            value={category}
            onChange={handleCategoryChange}
            className="mb-4"
            tabs={[
              { value: "css", label: "CSS Units" },
              { value: "storage", label: "Digital Storage" },
              { value: "length", label: "Length" },
              { value: "weight", label: "Weight" },
              { value: "temperature", label: "Temperature" },
            ]}
          />

          {/* Input row */}
          <div className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
            <div className="space-y-1.5">
              <label htmlFor="unit-input" className="field-label">
                Input value
              </label>
              <input
                id="unit-input"
                type="number"
                step="any"
                value={valueStr}
                onChange={(e) => setValueStr(e.target.value)}
                className="input font-mono text-base font-extrabold"
              />
            </div>
            <SelectField
              label="Source unit"
              value={activeFrom.id}
              onChange={setFromUnit}
              options={units.map((u) => ({
                value: u.id,
                label: `${u.label} (${u.symbol})`,
              }))}
            />
          </div>

          {/* All-units grid */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {results.map(({ unit, formatted, copyValue }) => {
              const isSource = unit.id === activeFrom.id;
              const isCopied = copiedId === unit.id;
              return (
                <button
                  key={unit.id}
                  type="button"
                  onClick={() => handleCardCopy(unit.id, copyValue)}
                  className={
                    isSource
                      ? "group flex flex-col justify-between rounded-xl border border-brand-400/70 bg-brand-50/70 p-3.5 text-left transition dark:border-brand-500/40 dark:bg-brand-500/10"
                      : "group flex flex-col justify-between rounded-xl border border-line bg-panel-2 p-3.5 text-left transition hover:border-accent"
                  }
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-muted">{unit.label}</span>
                    <span className="inline-flex items-center gap-1 rounded bg-panel px-1.5 py-0.5 font-mono text-[10px] font-bold text-muted">
                      {isCopied ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-500" /> Copied
                        </>
                      ) : (
                        <>
                          {unit.symbol} <Copy className="h-2.5 w-2.5 opacity-0 transition group-hover:opacity-100" />
                        </>
                      )}
                    </span>
                  </div>
                  <p className="mt-2 truncate font-mono text-lg font-extrabold tracking-tight text-ink">
                    {formatted}
                    <span className="ml-1 text-xs font-bold text-accent">{unit.symbol}</span>
                  </p>
                </button>
              );
            })}
          </div>
        </PreviewCard>
      }
      controls={
        <ControlCard
          title="Converter settings"
          subtitle="Base context & quick values"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setRootFont(16);
                setParentFont(16);
                setVw(1440);
                setVh(900);
                handleCategoryChange("css");
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          {category === "css" ? (
            <ControlSection title="CSS viewport & root context">
              <div className="grid grid-cols-2 gap-2">
                <NumberField
                  label="Root font"
                  value={rootFont}
                  min={1}
                  max={64}
                  unit="px"
                  onChange={setRootFont}
                />
                <NumberField
                  label="Parent font"
                  value={parentFont}
                  min={1}
                  max={64}
                  unit="px"
                  onChange={setParentFont}
                />
                <NumberField
                  label="Viewport W"
                  value={vw}
                  min={320}
                  max={3840}
                  unit="px"
                  onChange={setVw}
                />
                <NumberField
                  label="Viewport H"
                  value={vh}
                  min={320}
                  max={2160}
                  unit="px"
                  onChange={setVh}
                />
              </div>
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                {[
                  { label: "Mobile", w: 390, h: 844 },
                  { label: "Laptop", w: 1440, h: 900 },
                  { label: "1080p", w: 1920, h: 1080 },
                ].map((vp) => (
                  <button
                    key={vp.label}
                    type="button"
                    onClick={() => {
                      setVw(vp.w);
                      setVh(vp.h);
                    }}
                    className="rounded-lg border border-line bg-panel px-2 py-1.5 text-[11px] font-bold text-ink transition hover:border-accent hover:text-accent"
                  >
                    {vp.label}
                  </button>
                ))}
              </div>
            </ControlSection>
          ) : null}

          <ControlSection title="Quick sample values">
            <div className="grid grid-cols-3 gap-1.5">
              {(category === "css"
                ? ["12", "16", "24", "32", "48", "64"]
                : category === "storage"
                  ? ["1", "16", "128", "512", "1024", "4096"]
                  : category === "temperature"
                    ? ["0", "20", "37", "100", "-40", "212"]
                    : ["1", "5", "10", "25", "100", "1000"]
              ).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setValueStr(preset)}
                  className="rounded-lg border border-line bg-panel py-1.5 font-mono text-xs font-bold text-ink transition hover:border-accent hover:text-accent"
                >
                  {preset}
                </button>
              ))}
            </div>
          </ControlSection>

          <ControlSection title="Active summary">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Category" value={category.toUpperCase()} />
              <MiniStat label="Units" value={units.length} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
