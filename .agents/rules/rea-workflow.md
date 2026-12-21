---
trigger: always_on
---

# REA-First Tool & Website Research Rule (ZestBench)

Whenever the user provides a reference website, app, or tool URL to replicate or add to **ZestBench**:

1. **Follow REA (`https://github.com/morluto/rea`) Evidence-First Methodology:**
   - Check the installed skill at `.agents/skills/reverse-engineer-anything/SKILL.md`.
   - If the `rea` MCP server or `rea-agents` CLI is available (requires Node.js `>=24.22.1`), inspect the target using REA tools first.
   - If `rea-agents` is unavailable on the current Node version, still apply REA's strict evidence-first discipline: fetch and inspect the real live routes, network/API contracts, runtime behavior, and feature inventory directly — never guess or hallucinate features, and verify every external runtime/endpoint before relying on it.
2. **Preserve ZestBench's Original Identity (No Copyright Copying):**
   - Always build new tools using ZestBench's own Signal Orange (`brand-*`) + Neutral Slate Swiss-Bento design system (`ToolLayout`, `PreviewCard`, `ControlCard`, `max-w-[1440px]`, `StudioToolIcon`, Outfit + Plus Jakarta Sans + JetBrains Mono).
   - Never copy third-party branding, logos, layouts, or copyrighted copy from reference sites.
3. **Prefer Local-First / Zero-Cost Execution:**
   - Execute tools 100% client-side in the browser whenever possible (Canvas, WebAssembly, Web Crypto, iframe sandboxes, `sql.js`, `pdf-lib`, `pdfjs-dist`).
   - When a feature genuinely requires server-side execution (e.g., native language compilation), route it through a clean Next.js API endpoint with tested zero-cost primary + fallback providers.
