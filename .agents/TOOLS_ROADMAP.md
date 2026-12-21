# ZestBench — Tools Expansion Roadmap (72 → 88 Tools)

> **Location:** `.agents/TOOLS_ROADMAP.md`  
> **Live Site:** https://zestbench.vercel.app/  
> **GitHub Repo:** https://github.com/ahmed-ashar/ZestBench.git (`main` auto-deploys to Vercel)  
> **Current Total:** **72 tools** across **7 categories** (`CSS Generators`, `Content Tools`, `Image Tools`, `Developer Tools`, `PDF Tools`, `Utility Tools`, `Online Compilers`)

---

## Global Design & Engineering Rules (Apply to Every Batch)

1. **Follow REA Evidence-First Rule:** See `.agents/rules/rea-workflow.md` and `.agents/skills/web-research/SKILL.md`.
2. **Preserve ZestBench Identity:**
   - Signal Orange (`brand-50..900` — **never** `orange-*` because Tailwind `orange` is mapped to flat `var(--orange)`) + Neutral Slate (`#fafafa` light / `#0c0c0e` dark / `#111215` obsidian).
   - Fonts: `Outfit` (`font-heading`), `Plus Jakarta Sans` (body), `JetBrains Mono` (`font-mono`).
   - Centered `max-w-[1440px]` container (`container-fb`), Swiss-Bento matte icons (`StudioToolIcon`).
   - Reuse shared primitives: `ToolLayout`, `PreviewCard`, `ControlCard`, `ControlSection`, `PreviewFooter`, `MiniStat` from `src/components/tools/shared.tsx` and `CodeBlock`, `ColorField`, `CopyButton`, `NumberField`, `Segmented`, `Slider`, `Tabs`, `Toggle`, `useToast` from `src/components/ui.tsx`.
3. **100% Client-Side First:** Every tool runs **100% locally in the browser** (zero server uploads, zero backend cost). Dynamically import heavy libraries (`mermaid`, `pdf-lib`, `pdfjs-dist`, `jspdf`) inside client handlers/`useEffect`.
4. **Files to Update per Batch:**
   - New tool components in `src/components/tools/<slug>-tool.tsx`
   - Icons registered in `src/components/tool-icon.tsx` (verified Lucide icons only)
   - Catalog entries in `src/lib/tools.ts`
   - Registry mapping in `src/components/tools/index.tsx`
   - Update `README.md` & `src/app/opengraph-image.tsx` tool count
5. **Verification before Pushing Each Batch:**
   - `npx tsc --noEmit` (0 errors)
   - `npm run build` (all static pages + OG images build cleanly)
   - Live browser verification (0 console/hydration errors, 0 horizontal overflow)
   - `git commit` under `Ahmed <hafizmahmedashar@gmail.com>` → `git push origin main`

---

## Completed Waves (57 → 72 Tools)

### Batch 1 — Core Developer Encoders & Converters (4 Tools · `57 → 61`)
- [x] **1. Base64, URL & Hash Generator** (`base64-url-hash-encoder`, `Developer Tools`)
- [x] **2. Cron Expression Builder & Explainer** (`cron-expression-builder`, `Developer Tools`)
- [x] **3. Unix Timestamp & Timezone Converter** (`unix-timestamp-converter`, `Developer Tools`)
- [x] **4. cURL to Fetch / Axios / Python Converter** (`curl-to-code-converter`, `Developer Tools`)

### Batch 2 — Docs, SVG & Interactive Visualizers (4 Tools · `61 → 65`)
- [x] **5. Markdown Live Editor & HTML/PDF Exporter** (`markdown-live-editor`, `Developer Tools`)
- [x] **6. SVG Viewer, Recolor & PNG Converter** (`svg-viewer-optimizer`, `Image Tools`)
- [x] **7. Mermaid Diagram & Flowchart Studio** (`mermaid-diagram-studio`, `Developer Tools`)
- [x] **8. DSA & Sorting Algorithm Visualizer** (`dsa-algorithm-visualizer`, `Online Compilers`)

### Batch 3 — CSS Layout & Document/PDF Power Tools (4 Tools · `65 → 69`)
- [x] **9. CSS Flexbox & Grid Visual Playground** (`css-flexbox-grid-playground`, `CSS Generators`)
- [x] **10. PDF Page Organizer (Rotate, Reorder & Delete)** (`pdf-page-organizer`, `PDF Tools`)
- [x] **11. PDF Watermark & Page Numbers** (`pdf-watermark-page-numbers`, `PDF Tools`)
- [x] **12. Digital Signature Pad** (`digital-signature-pad`, `Utility Tools`)

### Batch 4 — Business, Data & Universal Converters (3 Tools · `69 → 72`)
- [x] **13. Invoice Generator (Instant PDF)** (`invoice-generator`, `Utility Tools`)
- [x] **14. CSV Viewer, Cleaner & JSON/SQL Converter** (`csv-viewer-converter`, `Developer Tools`)
- [x] **15. CSS & Universal Unit Converter** (`unit-converter`, `Utility Tools`)

---

## Next Expansion Waves (72 → 88 Tools)

### Batch 5 — Developer Schemas, SQL & Mock Data (4 Tools · `72 → 76`)

- [ ] **16. JSON to Zod / TypeScript / Pydantic Schema Generator**
  - **Slug:** `json-to-schema-generator`
  - **Category:** `Developer Tools`
  - **Component:** `src/components/tools/json-schema-tool.tsx` (`JsonSchemaTool`)
  - **Features:** Paste any JSON API response and auto-generate strict **Zod schemas**, **TypeScript interfaces**, **JSON Schema (Draft 2020-12)**, and **Python Pydantic v2 models** with optional/nullable inference and nested type extraction.

- [ ] **17. SQL Formatter & Query Beautifier**
  - **Slug:** `sql-formatter`
  - **Category:** `Developer Tools`
  - **Component:** `src/components/tools/sql-formatter-tool.tsx` (`SqlFormatterTool`)
  - **Features:** Format, indent, uppercase/lowercase SQL keywords (`SELECT`, `JOIN`, `WHERE`, `GROUP BY`, `CTE`), minify queries, dialect selector (PostgreSQL, MySQL, SQLite), and syntax stats.

- [ ] **18. Mock JSON & Fake Dataset Generator**
  - **Slug:** `mock-json-generator`
  - **Category:** `Developer Tools`
  - **Component:** `src/components/tools/mock-data-tool.tsx` (`MockDataTool`)
  - **Features:** Visual schema builder (name, email, UUID, phone, city, price, date, boolean, status enum), row count (`1–500`), seeded reproducibility, and one-click **JSON / CSV / SQL INSERT** export.

- [ ] **19. HTTP Status Code & Security Headers Reference**
  - **Slug:** `http-status-headers-inspector`
  - **Category:** `Developer Tools`
  - **Component:** `src/components/tools/http-headers-tool.tsx` (`HttpHeadersTool`)
  - **Features:** Searchable HTTP status code lookup (`1xx–5xx` with real-world usage tips) + paste raw HTTP response headers to audit security posture (`CSP`, `HSTS`, `X-Frame-Options`, `CORS`, `Cache-Control`) with an instant score.

---

### Batch 6 — Modern CSS Motion, Type & Conversion (4 Tools · `76 → 80`)

- [ ] **20. CSS Keyframe Animation & Cubic-Bezier Studio**
  - **Slug:** `css-animation-bezier-studio`
  - **Category:** `CSS Generators`
  - **Component:** `src/components/tools/css-animation-tool.tsx` (`CssAnimationTool`)
  - **Features:** Interactive draggable cubic-bezier curve editor, live animated preview card (bounce, float, pulse, slide, flip, shimmer), duration/delay/iteration sliders, and copyable `@keyframes` + Tailwind arbitrary config.

- [ ] **21. Fluid Typography (`clamp()`) & Type Scale Generator**
  - **Slug:** `fluid-typography-clamp-generator`
  - **Category:** `CSS Generators`
  - **Component:** `src/components/tools/fluid-type-tool.tsx` (`FluidTypeTool`)
  - **Features:** Configure min/max viewport width and min/max font size, preview responsive heading hierarchy (`H1–Body`) at any simulated screen width, and export exact CSS `clamp()` variables & Tailwind theme scale.

- [ ] **22. CSS Filter, Backdrop & Blend Mode Studio**
  - **Slug:** `css-filter-blend-studio`
  - **Category:** `CSS Generators`
  - **Component:** `src/components/tools/css-filter-tool.tsx` (`CssFilterTool`)
  - **Features:** Real-time sliders for `blur`, `brightness`, `contrast`, `saturate`, `hue-rotate`, `sepia`, `grayscale`, `invert`, `mix-blend-mode`, curated Instagram-style presets, and copyable CSS + Tailwind classes.

- [ ] **23. Tailwind CSS ↔ Vanilla CSS Converter**
  - **Slug:** `tailwind-to-css-converter`
  - **Category:** `CSS Generators`
  - **Component:** `src/components/tools/tailwind-converter-tool.tsx` (`TailwindConverterTool`)
  - **Features:** Paste Tailwind utility class strings (`flex items-center justify-between gap-4 rounded-2xl bg-brand-600 px-4 py-2 text-sm font-bold`) and translate to clean standard CSS declarations (with responsive/hover variant grouping).

---

### Batch 7 — Privacy Media, EXIF & Document Security (4 Tools · `80 → 84`)

- [ ] **24. Image EXIF Metadata Viewer & Privacy Stripper**
  - **Slug:** `image-exif-stripper`
  - **Category:** `Image Tools`
  - **Component:** `src/components/tools/image-exif-tool.tsx` (`ImageExifTool`)
  - **Features:** Inspect embedded JPEG/WebP camera model, focal length, timestamps, and GPS coordinates locally, then strip 100% of hidden EXIF/metadata cleanly via Canvas re-encoding before sharing photos online.

- [ ] **25. PDF Metadata Editor & Redaction/Flattener**
  - **Slug:** `pdf-metadata-cleaner`
  - **Category:** `PDF Tools`
  - **Component:** `src/components/tools/pdf-metadata-tool.tsx` (`PdfMetadataTool`)
  - **Features:** View and edit/wipe PDF Title, Author, Subject, Keywords, Creator, and Producer fields locally using `pdf-lib` for privacy-clean document sharing.

- [ ] **26. Browser Audio Trimmer & Voice Recorder (WAV)**
  - **Slug:** `audio-trimmer-recorder`
  - **Category:** `Utility Tools`
  - **Component:** `src/components/tools/audio-trimmer-tool.tsx` (`AudioTrimmerTool`)
  - **Features:** Upload MP3/WAV/OGG or record directly via Web Audio API, render interactive Canvas waveform, drag start/end trim handles, preview selection, and export trimmed `.wav` 100% client-side.

- [ ] **27. Browser Screen & Mic Recorder (Zero-Upload WebM)**
  - **Slug:** `browser-screen-recorder`
  - **Category:** `Utility Tools`
  - **Component:** `src/components/tools/screen-recorder-tool.tsx` (`ScreenRecorderTool`)
  - **Features:** Record tab, window, or full screen with optional microphone audio via `MediaRecorder`, live timer, instant playback preview, and local `.webm` download with zero cloud uploads.

---

### Batch 8 — Career, Creator & Freelancer Power Tools (4 Tools · `84 → 88`)

- [ ] **28. ATS-Friendly Resume / CV Builder (Instant PDF)**
  - **Slug:** `ats-resume-builder`
  - **Category:** `Content Tools`
  - **Component:** `src/components/tools/resume-builder-tool.tsx` (`ResumeBuilderTool`)
  - **Features:** Clean single-column ATS-safe layout (Summary, Experience, Education, Skills, Projects), live A4 preview, JSON save/load draft, and crisp multi-section PDF export via `jspdf`.

- [ ] **29. GitHub Profile README Builder**
  - **Slug:** `github-readme-builder`
  - **Category:** `Content Tools`
  - **Component:** `src/components/tools/github-readme-tool.tsx` (`GithubReadmeTool`)
  - **Features:** Visual profile builder with bio, tech-stack shields.io badges, GitHub stats cards, social links, live Markdown preview, and one-click `README.md` copy/download.

- [ ] **30. Pomodoro Focus Timer & Ambient Noise Mixer**
  - **Slug:** `pomodoro-focus-timer`
  - **Category:** `Utility Tools`
  - **Component:** `src/components/tools/pomodoro-timer-tool.tsx` (`PomodoroTimerTool`)
  - **Features:** Customizable Focus / Short Break / Long Break cycles, lightweight task checklist (`localStorage`), and synthesized Web Audio API Brown/Pink/White noise ambient focus mixer (zero external audio files).

- [ ] **31. Freelance Hourly Rate & Project Pricing Calculator**
  - **Slug:** `freelance-rate-calculator`
  - **Category:** `Utility Tools`
  - **Component:** `src/components/tools/freelance-rate-tool.tsx` (`FreelanceRateTool`)
  - **Features:** Input target annual/monthly income, billable hours/week, vacation weeks, expenses, and tax % in `PKR / USD / EUR / GBP / AED` to calculate minimum hourly, daily, and fixed-scope project quotes.

---

### Platform-Level Upgrades (High-Impact Ideas)
- [ ] **Pinned Favorites & Recently Used Tools** — `localStorage`-backed favorites bar on the Homepage and inside `⌘K` Command Palette (`src/components/search-dialog.tsx`).
- [ ] **Tool-to-Tool Handoffs ("Open in…")** — Pass outputs directly between ZestBench tools (e.g., Compiler → Code Screenshot Generator, Image Compressor → Images to PDF, CSV Viewer → SQL Online Compiler).

---

## How to Resume in a New Chat

Simply open a new conversation in this workspace and send:

> `Read .agents/TOOLS_ROADMAP.md and build Batch 5 (4 tools), verify the build, and push to GitHub under Ahmed.`
