# ZestBench — Upcoming Tools Expansion Roadmap (57 → 72 Tools)

> **Location:** Private local roadmap (inside `.agents/`, ignored by `.gitignore`, never pushed to GitHub).  
> **Live Site:** https://zestbench.vercel.app/  
> **GitHub Repo:** https://github.com/ahmed-ashar/ZestBench.git (`main` auto-deploys to Vercel)  
> **Current Total:** **57 tools** across **7 categories** (`CSS Generators`, `Content Tools`, `Image Tools`, `Developer Tools`, `PDF Tools`, `Utility Tools`, `Online Compilers`)

---

## Global Design & Engineering Rules (Apply to Every Batch)

1. **Follow REA Evidence-First Rule:** See `.agents/rules/rea-workflow.md` and `.agents/skills/reverse-engineer-anything/SKILL.md`.
2. **Preserve ZestBench Identity:**
   - Signal Orange (`brand-50..900` — **never** `orange-*` because Tailwind `orange` is mapped to flat `var(--orange)`) + Neutral Slate (`#fafafa` light / `#0c0c0e` dark / `#111215` obsidian).
   - Fonts: `Outfit` (`font-heading`), `Plus Jakarta Sans` (body), `JetBrains Mono` (`font-mono`).
   - Centered `max-w-[1440px]` container (`container-fb`), Swiss-Bento matte icons (`StudioToolIcon`).
   - Reuse shared primitives: `ToolLayout`, `PreviewCard`, `ControlCard`, `ControlSection`, `PreviewFooter`, `MiniStat` from `src/components/tools/shared.tsx` and `CodeBlock`, `ColorField`, `CopyButton`, `NumberField`, `Segmented`, `Slider`, `Tabs`, `Toggle`, `useToast` from `src/components/ui.tsx`.
3. **100% Client-Side First:** Every tool in Batches 1–4 runs **100% locally in the browser** (zero server uploads, zero backend cost). Dynamically import heavy libraries (`mermaid`, `pdf-lib`, `pdfjs-dist`, `jspdf`) inside client handlers/`useEffect`.
4. **Files to Update per Batch:**
   - New tool components in `src/components/tools/<slug>-tool.tsx`
   - Icons registered in `src/components/tool-icon.tsx` (verified Lucide icons only)
   - Catalog entries in `src/lib/tools.ts`
   - Registry mapping in `src/components/tools/index.tsx`
   - Update `README.md` tool count & directory table
5. **Verification before Pushing Each Batch:**
   - `npx tsc --noEmit` (0 errors)
   - `npm run build` (all static pages + OG images build cleanly)
   - `git add` (confirm `.agents/` remains untracked/ignored) → `git commit` → `git push origin main`

---

## Batch 1 — Core Developer Encoders & Converters (4 Tools · `57 → 61`)

- [ ] **1. Base64, URL & Hash Generator**
  - **Slug:** `base64-url-hash-encoder`
  - **Category:** `Developer Tools`
  - **Component:** `src/components/tools/base64-hash-tool.tsx` (`Base64HashTool`)
  - **Features:** Tabs for Base64 Text Encode/Decode, Image/File → Base64 Data URI, URL Encode/Decode & Query Param Inspector, and Web Crypto Hashing (`SHA-1`, `SHA-256`, `SHA-384`, `SHA-512`, plus `HMAC-SHA256` with secret key).

- [ ] **2. Cron Expression Builder & Explainer**
  - **Slug:** `cron-expression-builder`
  - **Category:** `Developer Tools`
  - **Component:** `src/components/tools/cron-builder-tool.tsx` (`CronBuilderTool`)
  - **Features:** Visual 5-field editor (Minute, Hour, Day of Month, Month, Day of Week), quick presets (Every 5 min, Daily midnight, Weekdays 9 AM, Weekly), plain-English human translation, and calculated **Next 10 Run Dates** in local & UTC time.

- [ ] **3. Unix Timestamp & Timezone Converter**
  - **Slug:** `unix-timestamp-converter`
  - **Category:** `Developer Tools`
  - **Component:** `src/components/tools/timestamp-converter-tool.tsx` (`TimestampConverterTool`)
  - **Features:** Live ticking Unix Epoch clock (pause/resume, copy seconds & ms), Epoch → Human Date converter, Date/Time picker → Epoch converter, relative time (`2 hours ago` / `in 3 days`), and multi-timezone world table (`UTC`, `PKT`, `IST`, `GMT`, `EST`, `PST`, `CET`, `JST`).

- [ ] **4. cURL to Fetch / Axios / Python Converter**
  - **Slug:** `curl-to-code-converter`
  - **Category:** `Developer Tools`
  - **Component:** `src/components/tools/curl-converter-tool.tsx` (`CurlConverterTool`)
  - **Features:** Parse real `curl` commands (`-X`, `-H`, `-d`/`--data`/`--data-raw`, `-u` Basic Auth, `-b` cookies, query params) and generate copy-ready **JavaScript `fetch`**, **Axios**, **Python `requests`**, and **Go `net/http`** snippets with starter API examples.

---

## Batch 2 — Docs, SVG & Interactive Visualizers (4 Tools · `61 → 65`)

- [ ] **5. Markdown Live Editor & HTML/PDF Exporter**
  - **Slug:** `markdown-live-editor`
  - **Category:** `Developer Tools`
  - **Component:** `src/components/tools/markdown-editor-tool.tsx` (`MarkdownEditorTool`)
  - **Features:** Split GFM Markdown editor + live styled preview, quick formatting toolbar (H1–H3, Bold, Italic, Code, Table, Checklist, Link), word/read-time stats, Copy HTML, Download `.md` / `.html`, and Print/PDF export.

- [ ] **6. SVG Viewer, Recolor & PNG Converter**
  - **Slug:** `svg-viewer-optimizer`
  - **Category:** `Image Tools`
  - **Component:** `src/components/tools/svg-viewer-tool.tsx` (`SvgViewerTool`)
  - **Features:** Paste SVG markup or upload `.svg`, live zoomable checkerboard preview, lightweight SVG minifier/cleanup with KB savings readout, quick stroke/fill recolor override, and 1×–4× HD PNG / WebP / Data URI export.

- [ ] **7. Mermaid Diagram & Flowchart Studio**
  - **Slug:** `mermaid-diagram-studio`
  - **Category:** `Developer Tools`
  - **Component:** `src/components/tools/mermaid-studio-tool.tsx` (`MermaidStudioTool`)
  - **Package:** `npm install mermaid` (dynamically imported on client)
  - **Features:** Live Mermaid code editor + rendered diagram canvas, curated templates (Flowchart, Sequence Diagram, ERD, State Machine, Architecture), Light/Dark/Neutral themes, zoom/pan, and crisp SVG + 2× PNG download.

- [ ] **8. DSA & Sorting Algorithm Visualizer**
  - **Slug:** `dsa-algorithm-visualizer`
  - **Category:** `Online Compilers`
  - **Component:** `src/components/tools/dsa-visualizer-tool.tsx` (`DsaVisualizerTool`)
  - **Features:** Interactive animated bars for **Bubble Sort, Selection Sort, Insertion Sort, Merge Sort, Quick Sort, and Binary Search**. Play/Pause/Step controls, array size & speed sliders, randomize / nearly-sorted / reversed presets, live comparisons & swaps counters, plain-English step narration, and Big-O complexity card.

---

## Batch 3 — CSS Layout & Document/PDF Power Tools (4 Tools · `65 → 69`)

- [ ] **9. CSS Flexbox & Grid Visual Playground**
  - **Slug:** `css-flexbox-grid-playground`
  - **Category:** `CSS Generators`
  - **Component:** `src/components/tools/flexbox-grid-tool.tsx` (`FlexboxGridTool`)
  - **Features:** Switchable **Flexbox** & **CSS Grid** modes, add/remove items, interactive controls (`flex-direction`, `justify-content`, `align-items`, `gap`, `wrap`, `grid-template-columns`, `col-span`, `row-span`), ready-made responsive presets (Holy Grail, Bento, Navbar, Card Grid), and copyable **CSS + Tailwind CSS** output.

- [ ] **10. PDF Page Organizer (Rotate, Reorder & Delete)**
  - **Slug:** `pdf-page-organizer`
  - **Category:** `PDF Tools`
  - **Component:** `src/components/tools/pdf-organizer-tool.tsx` (`PdfOrganizerTool`)
  - **Features:** Render local PDF thumbnails via `pdfjs-dist` (`/pdf.worker.min.mjs`), move pages left/right, rotate individual or all pages 90°/180°/270°, delete unwanted pages, and rebuild a clean PDF locally using `pdf-lib`.

- [ ] **11. PDF Watermark & Page Numbers**
  - **Slug:** `pdf-watermark-page-numbers`
  - **Category:** `PDF Tools`
  - **Component:** `src/components/tools/pdf-watermark-tool.tsx` (`PdfWatermarkTool`)
  - **Features:** Add custom diagonal/centered/tiled text watermarks (text, font size, opacity, angle, color) and/or automatic page numbers (`1 / N`, `Page 1 of N`, bottom-center/bottom-right/top-right) locally via `pdf-lib` with live page preview.

- [ ] **12. Digital Signature Pad**
  - **Slug:** `digital-signature-pad`
  - **Category:** `Utility Tools`
  - **Component:** `src/components/tools/signature-pad-tool.tsx` (`SignaturePadTool`)
  - **Features:** Smooth velocity-sensitive mouse/touch Canvas signature pad, typed-signature fallback with cursive styles, ink color & stroke-width controls, undo/clear, auto-trim whitespace, and transparent PNG + vector SVG download.

---

## Batch 4 — Business, Data & Universal Converters (3 Tools · `69 → 72`)

- [ ] **13. Invoice Generator (Instant PDF)**
  - **Slug:** `invoice-generator`
  - **Category:** `Utility Tools`
  - **Component:** `src/components/tools/invoice-generator-tool.tsx` (`InvoiceGeneratorTool`)
  - **Features:** Company logo upload, From/Bill-To details, invoice number & due date, dynamic line items with quantity/rate, tax % & discount %, currency selector (`PKR`, `USD`, `EUR`, `GBP`, `AED`), notes/bank details, live A4 preview, and crisp PDF export via `jspdf`.

- [ ] **14. CSV Viewer, Cleaner & JSON/SQL Converter**
  - **Slug:** `csv-viewer-converter`
  - **Category:** `Developer Tools`
  - **Component:** `src/components/tools/csv-viewer-tool.tsx` (`CsvViewerTool`)
  - **Features:** Drop/paste `.csv` or `.tsv` (custom delimiter auto-detect), sortable & searchable interactive table preview, one-click cleanup (trim cells, remove empty rows, deduplicate rows), and export as **JSON**, **SQL `INSERT` statements**, or cleaned **CSV**.

- [ ] **15. CSS & Universal Unit Converter**
  - **Slug:** `unit-converter`
  - **Category:** `Utility Tools`
  - **Component:** `src/components/tools/unit-converter-tool.tsx` (`UnitConverterTool`)
  - **Features:** Tabs for **CSS Units** (`px`, `rem`, `em`, `%`, `vw`, `vh`, `pt` with configurable root font size & viewport), **Digital Storage** (`Bit`, `Byte`, `KB`, `MB`, `GB`, `TB`), **Length**, **Weight**, and **Temperature**, with instant all-units conversion grid + click-to-copy.

---

## How to Resume in a New Chat

Simply open a new conversation in this workspace and send:

> `Read .agents/TOOLS_ROADMAP.md and build Batch 1 (4 tools), verify the build, and push to GitHub.`

Then mark Batch 1 checkboxes `[x]` and continue with Batch 2, Batch 3, and Batch 4!
