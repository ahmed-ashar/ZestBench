"use client";

import { Download, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  CopyButton,
  Notice,
  Segmented,
  Slider,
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
import { canvasToBlob, downloadBlob } from "@/lib/image";
import { downloadText } from "@/lib/utils";

type MermaidTheme = "default" | "dark" | "neutral";

const TEMPLATES: Array<{ id: string; name: string; tag: string; code: string }> = [
  {
    id: "flowchart",
    name: "Flowchart",
    tag: "Process",
    code: `flowchart TD
    A[User Opens Tool] --> B{Client-Side Engine?}
    B -- Yes --> C[Run in Browser WASM / Canvas]
    B -- No --> D[Call Serverless Compiler API]
    C --> E[Instant Export / Copy]
    D --> E`,
  },
  {
    id: "sequence",
    name: "Sequence Diagram",
    tag: "API Flow",
    code: `sequenceDiagram
    participant U as Browser
    participant A as Next.js API
    participant E as Compiler Engine
    U->>A: POST /api/compile (code, stdin)
    A->>E: Execute sandboxed run
    E-->>A: stdout, stderr, exitCode
    A-->>U: JSON result (timeMs)`,
  },
  {
    id: "erd",
    name: "Entity Relationship",
    tag: "Database",
    code: `erDiagram
    USER ||--o{ PROJECT : owns
    PROJECT ||--|{ SNIPPET : contains
    SNIPPET }o--|| LANGUAGE : written_in
    USER {
        string id PK
        string name
        string email
    }
    SNIPPET {
        string id PK
        string title
        text code
    }`,
  },
  {
    id: "state",
    name: "State Machine",
    tag: "Lifecycle",
    code: `stateDiagram-v2
    [*] --> Idle
    Idle --> Editing : type_code
    Editing --> Running : click_run
    Running --> Success : exit_0
    Running --> Error : compile_fail
    Success --> Editing : modify
    Error --> Editing : fix_bug`,
  },
  {
    id: "architecture",
    name: "System Architecture",
    tag: "Infra",
    code: `flowchart LR
    subgraph Client["Browser Workbench"]
      UI[Next.js React UI]
      WASM[SQLite WASM / PDF-lib]
    end
    subgraph Edge["Vercel Edge & API"]
      API[Serverless Routes]
    end
    subgraph Runtimes["Zero-Cost Compilers"]
      P1[Primary Engine]
      P2[Fallback Engine]
    end
    UI --> WASM
    UI --> API
    API --> P1
    API -. fallback .-> P2`,
  },
];

function svgToBase64Uri(svg: string): string {
  let clean = svg;
  if (!/\bxmlns=/.test(clean)) {
    clean = clean.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  const bytes = new TextEncoder().encode(clean);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return `data:image/svg+xml;base64,${btoa(binary)}`;
}

export function MermaidStudioTool() {
  const toast = useToast();
  const [code, setCode] = useState(TEMPLATES[0].code);
  const [theme, setTheme] = useState<MermaidTheme>("default");
  const [zoom, setZoom] = useState(100);
  const [svgMarkup, setSvgMarkup] = useState("");
  const [error, setError] = useState("");
  const [rendering, setRendering] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);
  const renderCounter = useRef(0);

  useEffect(() => {
    let cancelled = false;
    const trimmed = code.trim();
    if (!trimmed) {
      setSvgMarkup("");
      setError("");
      return;
    }

    const timer = setTimeout(async () => {
      setRendering(true);
      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme,
          fontFamily: "Plus Jakarta Sans, system-ui, sans-serif",
        });

        const id = `zb-mermaid-${++renderCounter.current}`;
        const { svg } = await mermaid.render(id, trimmed);
        if (!cancelled) {
          setSvgMarkup(svg);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message.split("\n")[0] : "Mermaid syntax error — check your diagram.",
          );
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [code, theme]);

  const handleDownloadSvg = () => {
    if (!svgMarkup) return;
    downloadText(svgMarkup, "zestbench-diagram.svg", "image/svg+xml");
    toast("Downloaded crisp .SVG");
  };

  const handleDownloadPng = async () => {
    if (!svgMarkup || exportingPng) return;
    setExportingPng(true);
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(svgMarkup, "image/svg+xml");
      const svgEl = doc.querySelector("svg");
      let width = 1000;
      let height = 650;
      if (svgEl) {
        const vb = svgEl.getAttribute("viewBox");
        if (vb) {
          const parts = vb.trim().split(/[\s,]+/).map(Number);
          if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
            width = Math.ceil(parts[2]);
            height = Math.ceil(parts[3]);
          }
        }
        svgEl.setAttribute("width", String(width));
        svgEl.setAttribute("height", String(height));
      }
      const serialized = svgEl ? new XMLSerializer().serializeToString(svgEl) : svgMarkup;
      const img = new Image();
      const loaded = new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Could not rasterize diagram"));
      });
      img.src = svgToBase64Uri(serialized);
      await loaded;

      const scale = 2;
      const pad = 28;
      const canvas = document.createElement("canvas");
      canvas.width = Math.min(4096, (width + pad * 2) * scale);
      canvas.height = Math.min(4096, (height + pad * 2) * scale);
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = theme === "dark" ? "#111215" : "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(scale, scale);
      ctx.drawImage(img, pad, pad, width, height);

      const blob = await canvasToBlob(canvas, "image/png", 1);
      await downloadBlob(blob, "zestbench-diagram-2x.png");
      toast("Downloaded 2× PNG diagram");
    } catch {
      toast("PNG export failed for this diagram; try SVG download instead.");
    } finally {
      setExportingPng(false);
    }
  };

  const lineCount = code ? code.split("\n").length : 0;

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="Live diagram canvas"
            meta="Rendered locally with Mermaid.js — crisp vector SVG & 2× PNG export"
            actions={
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  className="icon-btn h-8 w-8"
                  onClick={() => setZoom((z) => Math.max(50, z - 25))}
                  aria-label="Zoom out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="font-mono text-[11px] font-bold text-muted">{zoom}%</span>
                <button
                  type="button"
                  className="icon-btn h-8 w-8"
                  onClick={() => setZoom((z) => Math.min(200, z + 25))}
                  aria-label="Zoom in"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!svgMarkup}
                  className="btn btn-sm"
                  onClick={handleDownloadSvg}
                >
                  <Download className="h-3.5 w-3.5" /> SVG
                </button>
                <button
                  type="button"
                  disabled={!svgMarkup || exportingPng}
                  className="btn btn-primary btn-sm"
                  onClick={handleDownloadPng}
                >
                  <Download className="h-3.5 w-3.5" /> {exportingPng ? "Exporting…" : "2× PNG"}
                </button>
              </div>
            }
            footer={
              <PreviewFooter>
                {rendering ? "Rendering diagram…" : error ? "Syntax error in diagram" : "Mermaid vector ready"}
              </PreviewFooter>
            }
          >
            <div
              className={
                theme === "dark"
                  ? "flex min-h-[340px] items-center justify-center overflow-auto rounded-xl border border-line bg-[#111215] p-6"
                  : "dot-grid flex min-h-[340px] items-center justify-center overflow-auto rounded-xl border border-line bg-bg p-6"
              }
            >
              {svgMarkup ? (
                <div
                  style={{
                    transform: `scale(${zoom / 100})`,
                    transformOrigin: "center center",
                  }}
                  className="transition-transform duration-150 [&_svg]:max-w-full"
                  dangerouslySetInnerHTML={{ __html: svgMarkup }}
                />
              ) : (
                <p className="text-xs text-muted">
                  {rendering ? "Loading Mermaid engine…" : "Write Mermaid syntax below to render a diagram."}
                </p>
              )}
            </div>

            {error ? (
              <Notice tone="error" className="mt-3">
                {error}
              </Notice>
            ) : null}
          </PreviewCard>

          <PreviewCard
            title="Mermaid syntax editor"
            meta="Supports flowcharts, sequence diagrams, ERDs, state machines, and subgraphs"
            actions={<CopyButton text={code} label="Copy Mermaid" />}
          >
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              rows={11}
              spellCheck={false}
              aria-label="Mermaid diagram definition"
              placeholder="flowchart TD&#10;    A[Start] --> B[End]"
              className="input font-mono text-[12.5px] leading-relaxed"
            />
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="Diagram controls"
          subtitle="Templates, theme & zoom"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setCode(TEMPLATES[0].code);
                setTheme("default");
                setZoom(100);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Diagram theme">
            <Segmented<MermaidTheme>
              ariaLabel="Mermaid diagram theme"
              value={theme}
              onChange={setTheme}
              options={[
                { value: "default", label: "Light" },
                { value: "dark", label: "Dark" },
                { value: "neutral", label: "Neutral" },
              ]}
            />
            <Slider
              label="Canvas zoom"
              value={zoom}
              min={50}
              max={200}
              step={25}
              unit="%"
              onChange={setZoom}
            />
          </ControlSection>

          <ControlSection title="Curated templates">
            <div className="grid grid-cols-1 gap-1.5">
              {TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setCode(tpl.code)}
                  className="flex items-center justify-between gap-2 rounded-xl border border-line bg-panel px-3 py-2 text-left transition hover:border-accent"
                >
                  <span className="text-xs font-bold text-ink">{tpl.name}</span>
                  <span className="rounded bg-panel-2 px-1.5 py-0.5 font-mono text-[10px] font-bold text-muted">
                    {tpl.tag}
                  </span>
                </button>
              ))}
            </div>
          </ControlSection>

          <ControlSection title="Stats">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Lines" value={lineCount} />
              <MiniStat label="Theme" value={theme === "default" ? "Light" : theme} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
