# ZestBench — Tools Expansion Roadmap (100 Tools Shipped)

> **Location:** `.agents/TOOLS_ROADMAP.md`  
> **Live Site:** https://zestbench.vercel.app/  
> **GitHub Repo:** https://github.com/ahmed-ashar/ZestBench.git (`main` auto-deploys to Vercel)  
> **Current Total:** **100 tools** across **7 categories** (`CSS Generators`, `Content Tools`, `Image Tools`, `Developer Tools`, `PDF Tools`, `Utility Tools`, `Online Compilers`)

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

## Completed Waves (57 → 100 Tools)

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

### Batch 5 — Developer Schemas, SQL & Mock Data (4 Tools · `72 → 76`)
- [x] **16. JSON to Zod / TypeScript / Pydantic Schema Generator** (`json-to-schema-generator`, `Developer Tools`)
- [x] **17. SQL Formatter & Query Beautifier** (`sql-formatter`, `Developer Tools`)
- [x] **18. Mock JSON & Fake Dataset Generator** (`mock-json-generator`, `Developer Tools`)
- [x] **19. HTTP Status Code & Security Headers Inspector** (`http-status-headers-inspector`, `Developer Tools`)

### Batch 6 — Modern CSS Motion, Type & Conversion (4 Tools · `76 → 80`)
- [x] **20. CSS Keyframe Animation & Cubic-Bezier Studio** (`css-animation-bezier-studio`, `CSS Generators`)
- [x] **21. Fluid Typography (`clamp()`) & Type Scale Generator** (`fluid-typography-clamp-generator`, `CSS Generators`)
- [x] **22. CSS Filter, Backdrop & Blend Mode Studio** (`css-filter-blend-studio`, `CSS Generators`)
- [x] **23. Tailwind CSS to Vanilla CSS Converter** (`tailwind-to-css-converter`, `CSS Generators`)

### Batch 7 — Privacy Media, EXIF & Document Security (4 Tools · `80 → 84`)
- [x] **24. Image EXIF Metadata Viewer & Privacy Stripper** (`image-exif-stripper`, `Image Tools`)
- [x] **25. PDF Metadata Editor & Privacy Cleaner** (`pdf-metadata-cleaner`, `PDF Tools`)
- [x] **26. Browser Audio Trimmer & Voice Recorder (WAV)** (`audio-trimmer-recorder`, `Utility Tools`)
- [x] **27. Browser Screen & Mic Recorder (Zero-Upload WebM)** (`browser-screen-recorder`, `Utility Tools`)

### Batch 8 — Career, Creator & Freelancer Power Tools (4 Tools · `84 → 88`)
- [x] **28. ATS-Friendly Resume / CV Builder (Instant PDF)** (`ats-resume-builder`, `Content Tools`)
- [x] **29. GitHub Profile README Builder** (`github-readme-builder`, `Content Tools`)
- [x] **30. Pomodoro Focus Timer & Ambient Noise Mixer** (`pomodoro-focus-timer`, `Utility Tools`)
- [x] **31. Freelance Hourly Rate & Project Pricing Calculator** (`freelance-rate-calculator`, `Utility Tools`)

### Batch 9 — DevOps, Networking & Query Power Tools (4 Tools · `88 → 92`)
- [x] **32. IP Subnet & CIDR Calculator** (`subnet-cidr-calculator`, `Developer Tools`)
- [x] **33. YAML, TOML, JSON & `.env` Config Converter** (`config-format-converter`, `Developer Tools`)
- [x] **34. Chmod & Git Command Helper** (`chmod-git-helper`, `Developer Tools`)
- [x] **35. JSONPath Query Tester** (`jsonpath-tester`, `Developer Tools`)

### Batch 10 — Visual Design, Accessibility & SVG Studio (4 Tools · `92 → 96`)
- [x] **36. Device Mockup Generator** (`device-mockup-generator`, `Content Tools`)
- [x] **37. Before & After Image Compare Slider** (`image-compare-slider`, `Image Tools`)
- [x] **38. Color Blindness & Accessibility Simulator** (`color-blindness-simulator`, `Image Tools`)
- [x] **39. SVG Wave & Background Pattern Generator** (`svg-wave-pattern-generator`, `CSS Generators`)

### Batch 11 — Documents, Barcodes & Finance Utilities (4 Tools · `96 → 100`)
- [x] **40. PDF Text Extractor & Word Counter** (`pdf-text-extractor`, `PDF Tools`)
- [x] **41. Markdown Table Generator & CSV Importer** (`markdown-table-generator`, `Content Tools`)
- [x] **42. Barcode Generator (CODE128, EAN-13, UPC-A)** (`barcode-generator`, `Utility Tools`)
- [x] **43. Loan, EMI & Compound Interest Calculator** (`loan-compound-calculator`, `Utility Tools`)

---

### Platform-Level Upgrades (Next Ideas)
- [ ] **Pinned Favorites & Recently Used Tools** — `localStorage`-backed favorites bar on the Homepage and inside `⌘K` Command Palette (`src/components/search-dialog.tsx`).
- [ ] **Tool-to-Tool Handoffs ("Open in…")** — Pass outputs directly between ZestBench tools (e.g., Compiler → Code Screenshot Generator, Image Compressor → Images to PDF, CSV Viewer → SQL Online Compiler).

---

## How to Resume in a New Chat

Simply open a new conversation in this workspace and send:

> `Read .agents/TOOLS_ROADMAP.md and build Batch 5 (4 tools), verify the build, and push to GitHub under Ahmed.`
