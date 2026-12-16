"use client";

import { ArrowRight, Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pagination } from "@/components/pagination";
import { ScrollStrip } from "@/components/scroll-strip";
import { GlossyToolIcon, NewBadge } from "@/components/tool-icon";
import { categoryInfo, tools, type ToolCategory } from "@/lib/tools";
import { cn } from "@/lib/utils";

const categories = Object.keys(categoryInfo) as ToolCategory[];

export function ToolDirectory({
  initialCategory,
  initialQuery = "",
}: {
  initialCategory: "all" | ToolCategory;
  initialQuery?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<"all" | ToolCategory>(initialCategory);
  const [page, setPage] = useState(1);
  const listTopRef = useRef<HTMLDivElement>(null);

  const PAGE_SIZE = 12;

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return tools.filter((tool) => {
      const inCategory = category === "all" || tool.category === category;
      if (!inCategory) return false;
      if (!needle) return true;
      return (
        tool.name.toLowerCase().includes(needle) ||
        tool.tagline.toLowerCase().includes(needle) ||
        tool.keywords.some((keyword) => keyword.toLowerCase().includes(needle))
      );
    });
  }, [category, query]);

  useEffect(() => {
    setPage(1);
  }, [category, query]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="container-fb pb-20 pt-10 sm:pt-14">
      <div className="grid gap-8 lg:grid-cols-[1fr_340px] lg:items-end">
        <div>
          <p className="eyebrow">
            <Sparkles className="h-3.5 w-3.5" /> Tool directory
          </p>
          <h1 className="display mt-4 text-[clamp(2.8rem,7vw,5.2rem)]">
            {tools.length} free tools.
            <br />
            <span className="text-accent">One clean workflow.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-muted">
            Generate CSS, run 18 online compilers, format dev data, merge PDFs, and edit images without installing
            anything. Fast, free, and zero sign-ups.
          </p>
        </div>
        <div className="panel p-5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-muted">Library</span>
            <span className="chip chip-accent">{tools.length} tools</span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            {categories.map((item) => {
              const isWide = item === "Online Compilers";
              return (
                <div
                  key={item}
                  className={cn(
                    "rounded-xl border border-line bg-panel-2 px-2 py-2.5",
                    isWide && "col-span-3 flex items-center justify-between px-3.5 py-2 text-left",
                  )}
                >
                  <p className="font-mono text-lg font-bold">{tools.filter((tool) => tool.category === item).length}</p>
                  <p className="mt-0.5 text-[8.5px] font-bold uppercase tracking-wide text-muted">
                    {isWide ? "Online Compilers" : categoryInfo[item].slug}
                  </p>
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-[10.5px] leading-relaxed text-muted">
            No accounts, no watermarks. Just open a tool and start working.
          </p>
        </div>
      </div>

      <div ref={listTopRef} className="scroll-mt-20" />
      <div className="sticky top-[70px] z-20 -mx-4 mt-10 border-y border-line bg-bg/95 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="search-field !h-11 w-full shrink-0 lg:max-w-sm lg:flex-1">
            <Search className="h-4 w-4 shrink-0 text-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search tools, keywords, or tasks…"
              aria-label="Search tools"
            />
            {query ? (
              <button type="button" onClick={() => setQuery("")} className="text-muted hover:text-ink" aria-label="Clear search">
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd>{tools.length}</kbd>
            )}
          </div>
          <ScrollStrip
            className="w-full lg:w-auto lg:max-w-[calc(100%-360px)]"
            leading={<SlidersHorizontal className="mr-0.5 h-3.5 w-3.5 text-muted" />}
            trailing={
              <span className="hidden pl-1.5 font-mono text-[10px] text-muted sm:inline-block">
                {filtered.length} shown
              </span>
            }
          >
            <button
              type="button"
              onClick={() => setCategory("all")}
              className={cn("chip shrink-0", category === "all" && "chip-accent")}
            >
              All
            </button>
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className={cn("chip shrink-0", category === item && "chip-accent")}
              >
                {item.replace(" Tools", "").replace(" Generators", "").replace("Online ", "")}
              </button>
            ))}
          </ScrollStrip>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-8 flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-panel/60 p-8 text-center">
          <Search className="h-7 w-7 text-muted" />
          <p className="mt-3 text-sm font-bold">No tools match “{query}”</p>
          <p className="mt-1 text-[12px] text-muted">Try a different keyword or switch categories.</p>
          <button
            type="button"
            className="btn btn-sm mt-4"
            onClick={() => {
              setQuery("");
              setCategory("all");
            }}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {paginated.map((tool, index) => (
              <Link
                key={tool.slug}
                href={`/${tool.slug}`}
                className="group group/icon-card relative flex min-h-[188px] flex-col overflow-hidden rounded-2xl border border-line bg-panel p-5 transition-all duration-200 hover:-translate-y-1 hover:border-line-strong hover:shadow-[var(--shadow)]"
                style={{ animationDelay: `${Math.min(index * 25, 300)}ms` }}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full opacity-[0.13] blur-2xl transition-opacity group-hover:opacity-25"
                  style={{ background: `linear-gradient(135deg, ${tool.accent[0]}, ${tool.accent[1]})` }}
                />
                <div className="flex items-start justify-between">
                  <GlossyToolIcon icon={tool.icon} color={tool.accent[0]} size="md" />
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-muted transition-all group-hover:border-ink group-hover:bg-ink group-hover:text-bg">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div className="mt-5">
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] font-extrabold uppercase tracking-[0.13em] text-muted">
                      {tool.category}
                    </span>
                    {tool.badge ? <NewBadge /> : null}
                  </div>
                  <h2 className="mt-1.5 font-heading text-[17px] font-bold tracking-[-0.02em] text-ink transition-colors group-hover:text-brand-600 dark:group-hover:text-brand-400">
                    {tool.name}
                  </h2>
                  <p className="mt-2 line-clamp-2 text-[11.5px] leading-relaxed text-muted">{tool.tagline}</p>
                </div>
                <div className="mt-auto flex flex-wrap gap-1 pt-4">
                  {tool.keywords.slice(0, 3).map((keyword) => (
                    <span key={keyword} className="rounded-md border border-line bg-panel-2 px-1.5 py-0.5 text-[8.5px] font-semibold text-muted">
                      {keyword}
                    </span>
                  ))}
                </div>
              </Link>
            ))}
          </div>

          <Pagination
            page={page}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={handlePageChange}
          />
        </>
      )}

      <div className="mt-12 grid gap-4 overflow-hidden rounded-2xl border border-line bg-ink p-6 text-bg sm:grid-cols-[1fr_auto] sm:items-center sm:p-8">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] opacity-60">Learn the craft</p>
          <h2 className="display mt-2 text-[clamp(1.8rem,3.5vw,2.6rem)]">Short guides for people who build for the web.</h2>
          <p className="mt-2 max-w-xl text-[12.5px] leading-relaxed opacity-70">
            Practical notes on CSS, image performance, and the small details that make an interface feel finished.
          </p>
        </div>
        <Link href="/blog" className="btn border-white/25 bg-white/10 text-bg hover:border-white/60 hover:bg-white/15">
          Read the blog <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
