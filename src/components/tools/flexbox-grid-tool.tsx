"use client";

import { Plus, RotateCcw, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import {
  CodeBlock,
  CopyButton,
  Segmented,
  SelectField,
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
import { cn } from "@/lib/utils";

type LayoutMode = "grid" | "flex";
type OutputTab = "css" | "tailwind";

interface LayoutItem {
  id: number;
  label: string;
  colSpan: number;
  rowSpan: number;
  grow: number;
}

const DEFAULT_ITEMS: LayoutItem[] = [
  { id: 1, label: "Hero", colSpan: 2, rowSpan: 2, grow: 1 },
  { id: 2, label: "Stats", colSpan: 1, rowSpan: 1, grow: 1 },
  { id: 3, label: "Activity", colSpan: 1, rowSpan: 1, grow: 1 },
  { id: 4, label: "Sidebar", colSpan: 1, rowSpan: 1, grow: 1 },
  { id: 5, label: "Summary", colSpan: 1, rowSpan: 1, grow: 1 },
];

const TW_JUSTIFY: Record<string, string> = {
  "flex-start": "justify-start",
  center: "justify-center",
  "flex-end": "justify-end",
  "space-between": "justify-between",
  "space-around": "justify-around",
  "space-evenly": "justify-evenly",
};

const TW_ALIGN: Record<string, string> = {
  stretch: "items-stretch",
  "flex-start": "items-start",
  center: "items-center",
  "flex-end": "items-end",
};

const TW_DIR: Record<string, string> = {
  row: "flex-row",
  "row-reverse": "flex-row-reverse",
  column: "flex-col",
  "column-reverse": "flex-col-reverse",
};

export function FlexboxGridTool() {
  const [mode, setMode] = useState<LayoutMode>("grid");
  const [outputTab, setOutputTab] = useState<OutputTab>("css");

  // Shared
  const [gap, setGap] = useState(12);
  const [items, setItems] = useState<LayoutItem[]>(DEFAULT_ITEMS);
  const [selectedId, setSelectedId] = useState<number>(1);

  // Grid state
  const [columns, setColumns] = useState(3);
  const [rowHeight, setRowHeight] = useState(84);

  // Flex state
  const [direction, setDirection] = useState("row");
  const [justify, setJustify] = useState("space-between");
  const [align, setAlign] = useState("center");
  const [wrap, setWrap] = useState<"nowrap" | "wrap">("wrap");

  const selectedItem = items.find((item) => item.id === selectedId) ?? items[0];

  const updateSelected = (patch: Partial<LayoutItem>) => {
    if (!selectedItem) return;
    setItems((prev) =>
      prev.map((item) => (item.id === selectedItem.id ? { ...item, ...patch } : item)),
    );
  };

  const addItem = () => {
    if (items.length >= 12) return;
    const nextId = Math.max(0, ...items.map((i) => i.id)) + 1;
    setItems((prev) => [
      ...prev,
      { id: nextId, label: `Item ${nextId}`, colSpan: 1, rowSpan: 1, grow: 0 },
    ]);
    setSelectedId(nextId);
  };

  const removeSelected = () => {
    if (items.length <= 1 || !selectedItem) return;
    const next = items.filter((item) => item.id !== selectedItem.id);
    setItems(next);
    setSelectedId(next[0].id);
  };

  const applyPreset = (preset: "bento" | "cards" | "holygrail" | "navbar") => {
    if (preset === "bento") {
      setMode("grid");
      setColumns(3);
      setGap(12);
      setRowHeight(84);
      setItems(DEFAULT_ITEMS);
      setSelectedId(1);
    } else if (preset === "cards") {
      setMode("grid");
      setColumns(3);
      setGap(16);
      setRowHeight(100);
      setItems([
        { id: 1, label: "Card 1", colSpan: 1, rowSpan: 1, grow: 1 },
        { id: 2, label: "Card 2", colSpan: 1, rowSpan: 1, grow: 1 },
        { id: 3, label: "Card 3", colSpan: 1, rowSpan: 1, grow: 1 },
        { id: 4, label: "Card 4", colSpan: 1, rowSpan: 1, grow: 1 },
        { id: 5, label: "Card 5", colSpan: 1, rowSpan: 1, grow: 1 },
        { id: 6, label: "Card 6", colSpan: 1, rowSpan: 1, grow: 1 },
      ]);
      setSelectedId(1);
    } else if (preset === "holygrail") {
      setMode("grid");
      setColumns(4);
      setGap(12);
      setRowHeight(74);
      setItems([
        { id: 1, label: "Header", colSpan: 4, rowSpan: 1, grow: 1 },
        { id: 2, label: "Nav", colSpan: 1, rowSpan: 2, grow: 0 },
        { id: 3, label: "Main", colSpan: 2, rowSpan: 2, grow: 2 },
        { id: 4, label: "Aside", colSpan: 1, rowSpan: 2, grow: 0 },
        { id: 5, label: "Footer", colSpan: 4, rowSpan: 1, grow: 1 },
      ]);
      setSelectedId(3);
    } else {
      setMode("flex");
      setDirection("row");
      setJustify("space-between");
      setAlign("center");
      setWrap("wrap");
      setGap(12);
      setItems([
        { id: 1, label: "Brand", colSpan: 1, rowSpan: 1, grow: 0 },
        { id: 2, label: "Search", colSpan: 1, rowSpan: 1, grow: 1 },
        { id: 3, label: "Docs", colSpan: 1, rowSpan: 1, grow: 0 },
        { id: 4, label: "Sign In", colSpan: 1, rowSpan: 1, grow: 0 },
      ]);
      setSelectedId(2);
    }
  };

  const cssCode = useMemo(() => {
    if (mode === "grid") {
      const lines = [
        ".container {",
        "  display: grid;",
        `  grid-template-columns: repeat(${columns}, minmax(0, 1fr));`,
        `  grid-auto-rows: ${rowHeight}px;`,
        `  gap: ${gap}px;`,
        "}",
      ];
      items.forEach((item, idx) => {
        if (item.colSpan > 1 || item.rowSpan > 1) {
          lines.push("");
          lines.push(`.item-${idx + 1} {`);
          if (item.colSpan > 1) lines.push(`  grid-column: span ${Math.min(item.colSpan, columns)} / span ${Math.min(item.colSpan, columns)};`);
          if (item.rowSpan > 1) lines.push(`  grid-row: span ${item.rowSpan} / span ${item.rowSpan};`);
          lines.push("}");
        }
      });
      return lines.join("\n");
    }

    const lines = [
      ".container {",
      "  display: flex;",
      `  flex-direction: ${direction};`,
      `  justify-content: ${justify};`,
      `  align-items: ${align};`,
      `  flex-wrap: ${wrap};`,
      `  gap: ${gap}px;`,
      "}",
    ];
    items.forEach((item, idx) => {
      if (item.grow > 0) {
        lines.push("");
        lines.push(`.item-${idx + 1} { flex-grow: ${item.grow}; }`);
      }
    });
    return lines.join("\n");
  }, [align, columns, direction, gap, items, justify, mode, rowHeight, wrap]);

  const tailwindCode = useMemo(() => {
    const gapClass = `gap-[${gap}px]`;
    if (mode === "grid") {
      const containerCls = `grid grid-cols-${columns} auto-rows-[${rowHeight}px] ${gapClass}`;
      const children = items
        .map((item) => {
          const spans = [
            item.colSpan > 1 ? `col-span-${Math.min(item.colSpan, columns)}` : "",
            item.rowSpan > 1 ? `row-span-${item.rowSpan}` : "",
          ]
            .filter(Boolean)
            .join(" ");
          return `  <div${spans ? ` class="${spans}"` : ""}>${item.label}</div>`;
        })
        .join("\n");
      return `<div class="${containerCls}">\n${children}\n</div>`;
    }

    const containerCls = [
      "flex",
      TW_DIR[direction] ?? "flex-row",
      TW_JUSTIFY[justify] ?? "justify-start",
      TW_ALIGN[align] ?? "items-stretch",
      wrap === "wrap" ? "flex-wrap" : "flex-nowrap",
      gapClass,
    ].join(" ");

    const children = items
      .map((item) => {
        const cls = item.grow > 0 ? (item.grow === 1 ? "grow" : `grow-[${item.grow}]`) : "";
        return `  <div${cls ? ` class="${cls}"` : ""}>${item.label}</div>`;
      })
      .join("\n");
    return `<div class="${containerCls}">\n${children}\n</div>`;
  }, [align, columns, direction, gap, items, justify, mode, rowHeight, wrap]);

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title={`${mode === "grid" ? "CSS Grid" : "CSS Flexbox"} live playground`}
            meta="Click any box to edit its span or flex-grow properties"
            actions={
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={addItem}
                  disabled={items.length >= 12}
                  className="btn btn-sm"
                >
                  <Plus className="h-3.5 w-3.5" /> Add item
                </button>
                <CopyButton
                  text={outputTab === "css" ? cssCode : tailwindCode}
                  label={outputTab === "css" ? "Copy CSS" : "Copy Tailwind"}
                  variant="primary"
                />
              </div>
            }
            footer={
              <PreviewFooter>
                {items.length} items · {mode === "grid" ? `${columns} columns` : `${direction} · ${justify}`} · {gap}px gap
              </PreviewFooter>
            }
          >
            <div className="dot-grid min-h-[300px] overflow-x-auto rounded-xl border border-line bg-bg p-4">
              <div
                style={
                  mode === "grid"
                    ? {
                        display: "grid",
                        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                        gridAutoRows: `${rowHeight}px`,
                        gap: `${gap}px`,
                      }
                    : {
                        display: "flex",
                        flexDirection: direction as React.CSSProperties["flexDirection"],
                        justifyContent: justify,
                        alignItems: align,
                        flexWrap: wrap,
                        gap: `${gap}px`,
                        minHeight: "240px",
                      }
                }
              >
                {items.map((item, index) => {
                  const isSelected = item.id === selectedItem?.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      style={
                        mode === "grid"
                          ? {
                              gridColumn: `span ${Math.min(item.colSpan, columns)} / span ${Math.min(item.colSpan, columns)}`,
                              gridRow: `span ${item.rowSpan} / span ${item.rowSpan}`,
                            }
                          : {
                              flexGrow: item.grow,
                              minWidth: "88px",
                              minHeight: "56px",
                            }
                      }
                      className={cn(
                        "flex flex-col items-center justify-center rounded-xl border p-3 text-center transition",
                        isSelected
                          ? "border-brand-500 bg-brand-500/15 text-ink ring-2 ring-brand-500/30"
                          : "border-line-strong bg-panel text-ink hover:border-accent",
                      )}
                    >
                      <span className="font-mono text-[10px] font-bold uppercase text-muted">
                        #{index + 1}
                      </span>
                      <span className="text-xs font-extrabold">{item.label}</span>
                      <span className="mt-0.5 font-mono text-[10px] text-accent">
                        {mode === "grid"
                          ? `${Math.min(item.colSpan, columns)}×${item.rowSpan}`
                          : `grow:${item.grow}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </PreviewCard>

          <PreviewCard
            title="Generated CSS & Tailwind code"
            meta="Copy clean stylesheet rules or ready-to-paste Tailwind utility classes"
          >
            <Tabs<OutputTab>
              value={outputTab}
              onChange={setOutputTab}
              className="mb-3"
              tabs={[
                { value: "css", label: "Standard CSS" },
                { value: "tailwind", label: "Tailwind CSS" },
              ]}
            />
            <CodeBlock
              code={outputTab === "css" ? cssCode : tailwindCode}
              label={outputTab === "css" ? "CSS" : "TAILWIND HTML"}
              language={outputTab === "css" ? "css" : "html"}
              maxHeight={300}
            />
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="Layout controls"
          subtitle="Container rules & selected item"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => applyPreset("bento")}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Layout engine">
            <Segmented<LayoutMode>
              ariaLabel="CSS layout mode"
              value={mode}
              onChange={setMode}
              options={[
                { value: "grid", label: "CSS Grid" },
                { value: "flex", label: "Flexbox" },
              ]}
            />
            <Slider label="Gap" value={gap} min={0} max={40} step={2} unit="px" onChange={setGap} />
          </ControlSection>

          {mode === "grid" ? (
            <ControlSection title="Grid container">
              <Slider
                label="Columns"
                value={columns}
                min={1}
                max={6}
                step={1}
                onChange={setColumns}
              />
              <Slider
                label="Row height"
                value={rowHeight}
                min={48}
                max={160}
                step={4}
                unit="px"
                onChange={setRowHeight}
              />
            </ControlSection>
          ) : (
            <ControlSection title="Flex container">
              <SelectField
                label="flex-direction"
                value={direction}
                onChange={setDirection}
                options={[
                  { value: "row", label: "row" },
                  { value: "row-reverse", label: "row-reverse" },
                  { value: "column", label: "column" },
                  { value: "column-reverse", label: "column-reverse" },
                ]}
              />
              <SelectField
                label="justify-content"
                value={justify}
                onChange={setJustify}
                options={[
                  { value: "flex-start", label: "flex-start" },
                  { value: "center", label: "center" },
                  { value: "flex-end", label: "flex-end" },
                  { value: "space-between", label: "space-between" },
                  { value: "space-around", label: "space-around" },
                  { value: "space-evenly", label: "space-evenly" },
                ]}
              />
              <SelectField
                label="align-items"
                value={align}
                onChange={setAlign}
                options={[
                  { value: "stretch", label: "stretch" },
                  { value: "flex-start", label: "flex-start" },
                  { value: "center", label: "center" },
                  { value: "flex-end", label: "flex-end" },
                ]}
              />
              <Segmented<"nowrap" | "wrap">
                ariaLabel="flex-wrap"
                value={wrap}
                onChange={setWrap}
                options={[
                  { value: "wrap", label: "wrap" },
                  { value: "nowrap", label: "nowrap" },
                ]}
              />
            </ControlSection>
          )}

          {selectedItem ? (
            <ControlSection
              title={`Selected: ${selectedItem.label}`}
              action={
                <button
                  type="button"
                  disabled={items.length <= 1}
                  onClick={removeSelected}
                  className="btn btn-ghost btn-sm !text-red-500"
                >
                  <Trash2 className="h-3 w-3" /> Delete
                </button>
              }
            >
              <input
                type="text"
                value={selectedItem.label}
                onChange={(e) => updateSelected({ label: e.target.value })}
                className="input text-xs font-semibold"
                aria-label="Item label"
              />
              {mode === "grid" ? (
                <>
                  <Slider
                    label="Column span"
                    value={Math.min(selectedItem.colSpan, columns)}
                    min={1}
                    max={columns}
                    step={1}
                    onChange={(v) => updateSelected({ colSpan: v })}
                  />
                  <Slider
                    label="Row span"
                    value={selectedItem.rowSpan}
                    min={1}
                    max={4}
                    step={1}
                    onChange={(v) => updateSelected({ rowSpan: v })}
                  />
                </>
              ) : (
                <Slider
                  label="flex-grow"
                  value={selectedItem.grow}
                  min={0}
                  max={4}
                  step={1}
                  onChange={(v) => updateSelected({ grow: v })}
                />
              )}
            </ControlSection>
          ) : null}

          <ControlSection title="Layout presets">
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: "bento" as const, label: "Bento Grid" },
                { id: "cards" as const, label: "Card Grid" },
                { id: "holygrail" as const, label: "Holy Grail" },
                { id: "navbar" as const, label: "Navbar Flex" },
              ].map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id)}
                  className="rounded-xl border border-line bg-panel px-3 py-2 text-left text-xs font-bold text-ink transition hover:border-accent hover:text-accent"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </ControlSection>

          <ControlSection title="Summary">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Items" value={items.length} />
              <MiniStat label="Mode" value={mode === "grid" ? "Grid" : "Flex"} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
