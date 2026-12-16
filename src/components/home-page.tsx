"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Code2,
  Download,
  Keyboard,
  LayoutGrid,
  List,
  Lock,
  MonitorSmartphone,
  Search,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pagination } from "@/components/pagination";
import { ScrollStrip } from "@/components/scroll-strip";
import { NewBadge, StudioToolIcon } from "@/components/tool-icon";
import { categoryCounts, categoryInfo, categoryList, tools } from "@/lib/tools";
import { cn } from "@/lib/utils";

const categoryFilters = ["All tools", ...categoryList] as const;
type CategoryFilter = (typeof categoryFilters)[number];
type WorkbenchTab = "mesh" | "shadow" | "mockup";
type GridDensity = "cozy" | "compact";

const workbenchTabs: Array<{
  id: WorkbenchTab;
  label: string;
  title: string;
  href: string;
  badge: string;
  code: string;
}> = [
  {
    id: "mesh",
    label: "Mesh",
    title: "Mesh Gradient Studio",
    href: "/mesh-gradient-generator",
    badge: "4 nodes · 32% grain",
    code: "background: radial-gradient(at 20% 25%, #f97316, transparent 60%);",
  },
  {
    id: "shadow",
    label: "Shadow",
    title: "Box Shadow Studio",
    href: "/box-shadow-generator",
    badge: "3 layers · smooth",
    code: "box-shadow: 0 18px 40px -16px rgba(234, 88, 12, 0.38);",
  },
  {
    id: "mockup",
    label: "Mockup",
    title: "Screenshot Beautifier",
    href: "/screenshot-beautifier",
    badge: "macOS frame · 2× HD",
    code: "export: 1600×900 PNG · 0 bytes uploaded",
  },
];

const faqs = [
  {
    q: "Are all tools on ZestBench free to use?",
    a: "Yes. Every CSS generator, mockup studio, content helper, and image utility on ZestBench is completely free with no paywalls, watermarks, or sign-up gates.",
  },
  {
    q: "Do my images or screenshots get uploaded to a server?",
    a: "Never. Image compression, cropping, color picking, and canvas mockup exports execute locally inside your browser tab via Canvas and File APIs.",
  },
  {
    q: "Can I use the generated CSS and exported assets in commercial projects?",
    a: "Yes. All CSS, SVG, ICO, PNG, WebP, and PDF exports generated in ZestBench are yours to ship in personal, client, or commercial products.",
  },
  {
    q: "Do I need to install a CLI, extension, or desktop app?",
    a: "No installation required. Open any tool in a modern desktop or mobile browser and start crafting immediately.",
  },
  {
    q: "How do I find a specific tool quickly?",
    a: "Press ⌘K (or Ctrl+K) anywhere on the site to open the command palette, or use the category filter and density switcher in the workbench grid.",
  },
];

export default function HomePage() {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>("All tools");
  const [density, setDensity] = useState<GridDensity>("cozy");
  const [wbTab, setWbTab] = useState<WorkbenchTab>("mesh");
  const [page, setPage] = useState(1);
  const workbenchRef = useRef<HTMLElement>(null);

  const pageSize = density === "cozy" ? 12 : 16;

  const activeWb = workbenchTabs.find((t) => t.id === wbTab) ?? workbenchTabs[0];

  const filteredTools = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return tools.filter((tool) => {
      const inCategory = activeCategory === "All tools" || tool.category === activeCategory;
      const searchable = [tool.name, tool.tagline, tool.description, tool.category, ...tool.keywords]
        .join(" ")
        .toLowerCase();
      return inCategory && (!normalized || searchable.includes(normalized));
    });
  }, [activeCategory, query]);

  useEffect(() => {
    setPage(1);
  }, [activeCategory, query, density]);

  const paginatedTools = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredTools.slice(start, start + pageSize);
  }, [filteredTools, page, pageSize]);

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    workbenchRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <main id="main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* Section 1: Asymmetric Split Hero + Interactive Mini-Workbench */}
      <section className="relative isolate overflow-hidden border-b border-line bg-bg pb-14 pt-10 sm:pb-16 sm:pt-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(circle_at_12%_14%,rgba(249,115,22,0.13),transparent_38%),radial-gradient(circle_at_88%_18%,rgba(245,158,11,0.10),transparent_36%)] dark:bg-[radial-gradient(circle_at_12%_14%,rgba(251,146,60,0.12),transparent_40%),radial-gradient(circle_at_88%_18%,rgba(245,158,11,0.08),transparent_38%)]"
        />
        <div
          aria-hidden="true"
          className="bg-grid-architect pointer-events-none absolute inset-0 -z-10 opacity-45 [mask-image:linear-gradient(to_bottom,black,transparent_88%)]"
        />

        <div className="container-fb grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left 7 Columns: Editorial Copy & Actions */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-300/60 bg-brand-50/90 px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-brand-800 dark:border-brand-400/30 dark:bg-brand-500/15 dark:text-brand-200">
              <Sparkles className="h-3.5 w-3.5 text-brand-600 dark:text-brand-300" />
              All-in-One Browser Tools · {tools.length} Utilities
            </div>

            <h1 className="mt-5 font-heading text-[clamp(2.25rem,5vw,3.75rem)] font-bold leading-[1.06] tracking-[-0.04em] text-ink">
              CSS, compilers, PDF &amp; image tools{" "}
              <span className="bg-gradient-to-r from-[#c2410c] via-[#ea580c] to-[#f59e0b] bg-clip-text text-transparent dark:from-[#fed7aa] dark:via-[#fb923c] dark:to-[#fbbf24]">
                right inside your browser.
              </span>
            </h1>

            <p className="mt-5 max-w-2xl text-[15.5px] leading-relaxed text-muted sm:text-[17px]">
              A focused workbench of {tools.length} browser-ready utilities for developers,
              designers, and makers. Run 18 online compilers, craft CSS, format JSON, merge PDFs,
              build QR codes, and edit images with zero accounts.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#workbench"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand-600 px-5 font-heading text-sm font-bold text-white shadow-sm shadow-brand-600/25 transition hover:-translate-y-0.5 hover:bg-brand-700"
              >
                Explore all {tools.length} tools
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link href="/tools" className="btn h-11 px-5 text-sm">
                Open directory
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2.5 border-t border-line pt-5 text-xs font-semibold text-muted sm:text-[13px]">
              {[
                "0 bytes uploaded",
                "No sign-up or paywall",
                "Instant CSS, SVG & HD export",
              ].map((spec) => (
                <span key={spec} className="inline-flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                    <Check className="h-3 w-3" strokeWidth={2.75} />
                  </span>
                  {spec}
                </span>
              ))}
            </div>
          </div>

          {/* Right 5 Columns: Interactive Mini-Workbench Preview */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-line bg-panel shadow-[0_24px_60px_-24px_rgba(17,18,21,0.20)] dark:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.75)]">
              {/* Top window chrome + interactive tabs */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel-2/80 px-4 py-3">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-brand-500" />
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted">
                    Live preview
                  </span>
                </div>
                <div className="flex items-center gap-1 rounded-lg border border-line bg-panel p-0.5">
                  {workbenchTabs.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setWbTab(t.id)}
                      className={cn(
                        "rounded-md px-2.5 py-1 font-mono text-[11px] font-bold transition",
                        wbTab === t.id
                          ? "bg-brand-600 text-white"
                          : "text-muted hover:text-ink",
                      )}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dynamic Preview Canvas */}
              <div className="p-4">
                <div className="relative flex h-48 items-center justify-center overflow-hidden rounded-xl border border-line bg-stage p-4">
                  {wbTab === "mesh" ? (
                    <div
                      className="relative h-full w-full overflow-hidden rounded-lg"
                      style={{
                        backgroundColor: "#111215",
                        backgroundImage:
                          "radial-gradient(at 18% 25%, #f97316 0px, transparent 58%), radial-gradient(at 80% 25%, #f59e0b 0px, transparent 56%), radial-gradient(at 60% 82%, #e11d48 0px, transparent 58%)",
                      }}
                    >
                      <span className="absolute left-[18%] top-[25%] flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#f97316] font-mono text-[10px] font-bold text-white shadow">
                        1
                      </span>
                      <span className="absolute left-[80%] top-[25%] flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#f59e0b] font-mono text-[10px] font-bold text-white shadow">
                        2
                      </span>
                      <span className="absolute left-[60%] top-[82%] flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#e11d48] font-mono text-[10px] font-bold text-white shadow">
                        3
                      </span>
                    </div>
                  ) : null}

                  {wbTab === "shadow" ? (
                    <div className="flex h-32 w-48 flex-col justify-between rounded-2xl border border-brand-200/70 bg-white p-4 shadow-[0_22px_45px_-14px_rgba(234,88,12,0.40)] dark:border-brand-500/30 dark:bg-panel">
                      <span className="h-2.5 w-14 rounded-full bg-brand-500" />
                      <div>
                        <p className="font-heading text-sm font-bold text-ink">Layered Elevation</p>
                        <p className="font-mono text-[10px] text-muted">0 22px 45px -14px</p>
                      </div>
                    </div>
                  ) : null}

                  {wbTab === "mockup" ? (
                    <div
                      className="flex h-full w-full items-center justify-center rounded-lg p-4"
                      style={{ background: "linear-gradient(135deg, #ea580c, #f59e0b)" }}
                    >
                      <div className="w-full max-w-[230px] overflow-hidden rounded-lg border border-white/25 bg-slate-900 shadow-2xl">
                        <div className="flex items-center gap-1 border-b border-white/10 px-2.5 py-1.5">
                          <span className="h-2 w-2 rounded-full bg-rose-400" />
                          <span className="h-2 w-2 rounded-full bg-amber-400" />
                          <span className="h-2 w-2 rounded-full bg-emerald-400" />
                          <span className="ml-2 font-mono text-[9px] text-slate-400">
                            zestbench.vercel.app
                          </span>
                        </div>
                        <div className="space-y-1.5 bg-white p-3 dark:bg-[#11191d]">
                          <div className="h-2 w-24 rounded bg-brand-500/80" />
                          <div className="h-2 w-36 rounded bg-slate-200 dark:bg-slate-700" />
                          <div className="h-6 w-full rounded bg-slate-100 dark:bg-slate-800" />
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* Live snippet & CTA */}
                <div className="mt-3 rounded-xl border border-line bg-[#111215] px-3.5 py-2.5 font-mono text-[11px] text-[#fed7aa]">
                  <span className="text-zinc-400">$ </span>
                  {activeWb.code}
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-heading text-sm font-bold text-ink">{activeWb.title}</p>
                    <p className="font-mono text-[10.5px] text-muted">{activeWb.badge}</p>
                  </div>
                  <Link
                    href={activeWb.href}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-3.5 py-2 font-heading text-xs font-bold text-bg transition hover:bg-brand-600 hover:text-white"
                  >
                    Open in studio
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Filterable Bento Tool Explorer with Density Switcher */}
      <section ref={workbenchRef} id="workbench" className="scroll-mt-20 py-12 sm:py-16">
        <div className="container-fb">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow">Workbench</p>
              <h2 className="mt-1.5 font-heading text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                Pick a utility and start building
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label className="search-field w-full sm:w-[270px]">
                <Search className="h-4 w-4 shrink-0 text-muted" />
                <input
                  type="search"
                  placeholder="Filter tools or keywords..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Filter tools"
                />
              </label>

              {/* Density switcher */}
              <div
                className="inline-flex items-center rounded-xl border border-line bg-panel p-1"
                role="group"
                aria-label="Grid density"
              >
                <button
                  type="button"
                  onClick={() => setDensity("cozy")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition",
                    density === "cozy"
                      ? "bg-panel-2 text-ink shadow-xs"
                      : "text-muted hover:text-ink",
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" /> Cozy
                </button>
                <button
                  type="button"
                  onClick={() => setDensity("compact")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition",
                    density === "compact"
                      ? "bg-panel-2 text-ink shadow-xs"
                      : "text-muted hover:text-ink",
                  )}
                >
                  <List className="h-3.5 w-3.5" /> Compact
                </button>
              </div>
            </div>
          </div>

          <ScrollStrip className="mt-5" listClassName="gap-2 pb-1">
            {categoryFilters.map((category) => (
              <button
                key={category}
                type="button"
                className="filter-pill shrink-0"
                data-active={activeCategory === category}
                onClick={() => setActiveCategory(category)}
              >
                {category}
                <span>
                  {category === "All tools"
                    ? tools.length
                    : categoryCounts.find((c) => c.category === category)?.count}
                </span>
              </button>
            ))}
          </ScrollStrip>

          {filteredTools.length > 0 ? (
            <>
              <div
                className={cn(
                  "mt-6 grid gap-3.5",
                  density === "cozy"
                    ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                    : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
                )}
              >
                {paginatedTools.map((tool) => {
                  const accent = tool.accent[0];
                  return (
                    <Link
                      key={tool.slug}
                      href={`/${tool.slug}`}
                      className={cn(
                        "group group/icon-card relative flex items-start gap-3.5 rounded-2xl border border-line bg-panel transition duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-soft",
                        density === "cozy" ? "p-4 sm:p-5" : "p-3.5",
                      )}
                    >
                      <StudioToolIcon
                        icon={tool.icon}
                        color={accent}
                        size={density === "cozy" ? "md" : "sm"}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
                            {tool.category
                              .replace(" Generators", "")
                              .replace(" Tools", "")}
                          </span>
                          {tool.badge ? <NewBadge /> : null}
                        </div>
                        <h3 className="mt-1 font-heading text-[16px] font-bold leading-snug text-ink transition-colors group-hover:text-brand-600 dark:group-hover:text-brand-400">
                          {tool.name}
                        </h3>
                        {density === "cozy" ? (
                          <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-muted">
                            {tool.tagline}
                          </p>
                        ) : null}
                      </div>
                      <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-muted opacity-40 transition duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand-600 group-hover:opacity-100 dark:group-hover:text-brand-300" />
                    </Link>
                  );
                })}
              </div>

              <Pagination
                page={page}
                totalItems={filteredTools.length}
                pageSize={pageSize}
                onPageChange={handlePageChange}
              />
            </>
          ) : (
            <div className="mt-8 flex min-h-[200px] flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-panel p-8 text-center">
              <Search className="h-5 w-5 text-muted" />
              <p className="mt-3 font-heading text-sm font-bold">No matching tools</p>
              <p className="mt-1 text-xs text-muted">
                Try another keyword or reset your category filter.
              </p>
              <button
                type="button"
                className="btn btn-sm mt-4"
                onClick={() => {
                  setQuery("");
                  setActiveCategory("All tools");
                }}
              >
                Clear filters
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Section 3: Asymmetric 12-Col Bento Feature Matrix */}
      <section
        id="about"
        className="scroll-mt-20 border-y border-line bg-panel py-14 sm:py-16"
        aria-labelledby="bento-features-heading"
      >
        <div className="container-fb">
          <div className="max-w-2xl">
            <p className="eyebrow">Architecture</p>
            <h2
              id="bento-features-heading"
              className="mt-2 font-heading text-3xl font-bold tracking-tight text-ink sm:text-4xl"
            >
              Built for speed, designed for privacy
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted">
              Every utility runs directly on your device with predictable controls, live canvas
              feedback, and clean export formats.
            </p>
          </div>

          <div className="mt-9 grid gap-4 lg:grid-cols-12">
            <article className="flex flex-col justify-between rounded-2xl border border-line bg-panel-2/60 p-6 lg:col-span-7">
              <div className="flex items-start justify-between gap-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                  <Lock className="h-5 w-5" />
                </span>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  0 KB uploaded
                </span>
              </div>
              <div className="mt-6">
                <h3 className="font-heading text-xl font-bold text-ink">
                  100% client-side file processing
                </h3>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
                  Images, screenshots, and brand assets stay strictly in browser memory via Canvas
                  and File APIs. Nothing touches a remote upload bucket or queue.
                </p>
              </div>
            </article>

            <article className="flex flex-col justify-between rounded-2xl border border-line bg-panel-2/60 p-6 lg:col-span-5">
              <div className="flex items-start justify-between gap-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/15 text-sky-700 dark:text-sky-300">
                  <Code2 className="h-5 w-5" />
                </span>
                <span className="font-mono text-[11px] font-semibold text-muted">
                  CSS · SVG · PNG · PDF
                </span>
              </div>
              <div className="mt-6">
                <h3 className="font-heading text-xl font-bold text-ink">
                  Production-ready exports
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Copy clean CSS/Tailwind output or download crisp 1×–3× Retina PNG, WebP, SVG, and
                  PDF assets in a single click.
                </p>
              </div>
            </article>

            {[
              {
                icon: Keyboard,
                title: "Command-palette navigation",
                copy: "Press ⌘K / Ctrl+K from any page to jump straight to another generator or image utility.",
              },
              {
                icon: Zap,
                title: "Zero sign-up friction",
                copy: "No accounts, trial timers, or watermark traps — open a tool and finish the task.",
              },
              {
                icon: MonitorSmartphone,
                title: "Adaptive workspace",
                copy: "Clean light and dark modes with responsive controls across desktop, tablet, and phone.",
              },
            ].map(({ icon: Icon, title, copy }) => (
              <article
                key={title}
                className="rounded-2xl border border-line bg-bg/70 p-6 lg:col-span-4"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-panel text-brand-600 dark:text-brand-300">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-heading text-lg font-bold text-ink">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: Discipline Index (7 Category Cards) */}
      <section className="bg-bg py-14 sm:py-16" aria-labelledby="disciplines-heading">
        <div className="container-fb">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow">Disciplines</p>
              <h2
                id="disciplines-heading"
                className="mt-1.5 font-heading text-2xl font-bold tracking-tight text-ink sm:text-3xl"
              >
                Organized across seven focused categories
              </h2>
            </div>
            <Link
              href="/tools"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:underline dark:text-brand-300"
            >
              View full directory <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-7 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {categoryList.map((cat) => {
              const info = categoryInfo[cat];
              const list = tools.filter((t) => t.category === cat);
              const isWide = cat === "Online Compilers";
              return (
                <div
                  key={cat}
                  className={cn(
                    "flex flex-col rounded-2xl border border-line bg-panel p-5 shadow-xs",
                    isWide && "md:col-span-2 lg:col-span-3",
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="font-heading text-lg font-bold"
                      style={{ color: info.color }}
                    >
                      {cat}
                    </span>
                    <span className="rounded-full border border-line bg-panel-2 px-2.5 py-0.5 font-mono text-[11px] font-bold text-muted">
                      {list.length} tools
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted">{info.blurb}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {list.map((tool) => (
                      <Link
                        key={tool.slug}
                        href={`/${tool.slug}`}
                        className="rounded-lg border border-line bg-panel-2/70 px-2.5 py-1 text-[11.5px] font-semibold text-ink transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800 dark:hover:bg-brand-500/15 dark:hover:text-brand-200"
                      >
                        {tool.name}
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 5: Clean 2-Column FAQ */}
      <section
        id="faq"
        className="scroll-mt-20 border-t border-line bg-panel py-14 sm:py-16"
        aria-labelledby="homepage-faq-heading"
      >
        <div className="container-fb grid gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-14">
          <div>
            <p className="eyebrow">FAQ</p>
            <h2
              id="homepage-faq-heading"
              className="mt-2 font-heading text-3xl font-bold tracking-tight text-ink sm:text-4xl"
            >
              Common questions
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
              Quick answers on privacy, licensing, and running ZestBench utilities in your browser.
            </p>
          </div>

          <div className="divide-y divide-line border-y border-line">
            {faqs.map((faq, idx) => (
              <details key={faq.q} className="group" open={idx === 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-heading text-base font-semibold text-ink marker:hidden sm:py-5 sm:text-lg">
                  <span>{faq.q}</span>
                  <ChevronDown className="h-5 w-5 shrink-0 text-brand-600 transition-transform duration-200 group-open:rotate-180 dark:text-brand-300" />
                </summary>
                <p className="max-w-3xl pb-5 pr-8 text-sm leading-7 text-muted sm:text-[15px]">
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
