"use client";

import { ArrowUpRight, ChevronDown, Layers, Menu, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Wordmark } from "@/components/brand";
import { SearchDialog } from "@/components/search-dialog";
import { ThemeToggle } from "@/components/theme-toggle";
import { NewBadge, StudioToolIcon } from "@/components/tool-icon";
import { categoryCounts, tools, type ToolCategory } from "@/lib/tools";
import { cn } from "@/lib/utils";

const navigation = [
  { href: "/tools", label: "Directory" },
  { href: "/blog", label: "Guides" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export default SiteHeader;
export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [megaPinned, setMegaPinned] = useState(false);
  const [megaCategory, setMegaCategory] = useState<"all" | ToolCategory>("all");
  const [megaQuery, setMegaQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const megaRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverOpenedRef = useRef(false);

  useEffect(() => {
    setMobileOpen(false);
    setMegaOpen(false);
    setMegaPinned(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!megaOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMegaOpen(false);
        setMegaPinned(false);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (megaRef.current && !megaRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
        setMegaPinned(false);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, [megaOpen]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const openMegaHover = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    if (!megaOpen) hoverOpenedRef.current = true;
    setMegaOpen(true);
  };

  const closeMegaHover = () => {
    if (megaPinned) return;
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      hoverOpenedRef.current = false;
      setMegaOpen(false);
    }, 140);
  };

  const megaFiltered = useMemo(() => {
    const q = megaQuery.trim().toLowerCase();
    return tools.filter((t) => {
      const matchCat = megaCategory === "all" || t.category === megaCategory;
      if (!matchCat) return false;
      if (!q) return true;
      return [t.name, t.tagline, t.category, ...t.keywords].join(" ").toLowerCase().includes(q);
    });
  }, [megaCategory, megaQuery]);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b transition-all duration-200",
        scrolled || megaOpen
          ? "border-line bg-bg/95 shadow-xs backdrop-blur-md"
          : "border-line/60 bg-bg/85 backdrop-blur-sm",
      )}
    >
      <div ref={megaRef} className="container-fb relative flex h-[70px] min-w-0 items-center gap-2 xl:gap-3">
        <div className="shrink-0">
          <Wordmark />
        </div>

        <nav className="ml-1 hidden min-w-0 items-center gap-0.5 lg:flex xl:ml-3 xl:gap-1" aria-label="Primary">
          <div
            className="relative"
            onMouseEnter={openMegaHover}
            onMouseLeave={closeMegaHover}
          >
            <button
              type="button"
              onClick={() => {
                if (megaPinned) {
                  setMegaPinned(false);
                  setMegaOpen(false);
                  hoverOpenedRef.current = false;
                } else {
                  setMegaPinned(true);
                  setMegaOpen(true);
                  hoverOpenedRef.current = false;
                }
              }}
              aria-expanded={megaOpen}
              aria-haspopup="true"
              className={cn(
                "inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-2 text-[13px] font-semibold transition-colors xl:px-3 xl:text-[13.5px]",
                megaOpen
                  ? "bg-brand-50 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300"
                  : "text-ink hover:bg-panel-2",
              )}
            >
              Tools
              <ChevronDown
                className={cn(
                  "h-4 w-4 text-brand-600 transition-transform duration-200 dark:text-brand-300",
                  megaOpen && "rotate-180",
                )}
              />
            </button>

            {megaOpen ? (
              <div
                onMouseEnter={openMegaHover}
                onMouseLeave={closeMegaHover}
                className="fixed inset-x-0 top-[66px] z-50 mx-auto w-full max-w-[1440px] px-4 pt-2 sm:px-6 lg:px-8"
              >
                <div className="overflow-hidden rounded-2xl border border-line bg-panel shadow-[0_24px_70px_rgba(15,31,30,0.16)] dark:shadow-[0_24px_70px_rgba(0,0,0,0.72)]">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line bg-panel-2/70 px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                        <Layers className="h-[18px] w-[18px]" />
                      </span>
                      <div>
                        <p className="font-heading text-sm font-bold text-ink">
                          ZestBench Tool Suite
                        </p>
                        <p className="text-xs text-muted">
                          Browser-ready tools &amp; online compilers for 18+ languages
                        </p>
                      </div>
                    </div>

                    <label className="relative ml-auto w-full max-w-[300px]">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                      <input
                        type="search"
                        value={megaQuery}
                        onChange={(e) => setMegaQuery(e.target.value)}
                        placeholder="Search tools..."
                        aria-label="Search tools in menu"
                        className="h-9 w-full rounded-xl border border-line bg-panel pl-9 pr-3 text-sm text-ink outline-none transition placeholder:text-muted focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                      />
                    </label>

                    <span className="whitespace-nowrap rounded-full border border-brand-200 bg-brand-50 px-3 py-1 font-mono text-xs font-bold text-brand-700 dark:border-brand-400/30 dark:bg-brand-500/20 dark:text-brand-300">
                      {tools.length} tools
                    </span>
                  </div>

                  <div className="flex max-h-[min(560px,calc(100vh-160px))] min-h-[360px]">
                    <aside
                      className="w-[225px] shrink-0 overflow-y-auto border-r border-line bg-panel-2/50 p-3"
                      aria-label="Tool categories"
                    >
                      <button
                        type="button"
                        onClick={() => setMegaCategory("all")}
                        className={cn(
                          "mb-1 flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition",
                          megaCategory === "all"
                            ? "bg-panel text-brand-700 shadow-xs ring-1 ring-line dark:text-brand-300"
                            : "text-muted hover:bg-panel/70 hover:text-ink",
                        )}
                      >
                        <span>All tools</span>
                        <span className="font-mono text-xs font-bold">{tools.length}</span>
                      </button>
                      {categoryCounts.map((c) => (
                        <button
                          key={c.category}
                          type="button"
                          onClick={() => setMegaCategory(c.category)}
                          className={cn(
                            "mb-1 flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition",
                            megaCategory === c.category
                              ? "bg-panel text-brand-700 shadow-xs ring-1 ring-line dark:text-brand-300"
                              : "text-muted hover:bg-panel/70 hover:text-ink",
                          )}
                        >
                          <span>{c.category}</span>
                          <span className="font-mono text-xs">{c.count}</span>
                        </button>
                      ))}
                      <div className="mt-4 border-t border-line pt-3">
                        <Link
                          href="/tools"
                          onClick={() => {
                            setMegaOpen(false);
                            setMegaPinned(false);
                          }}
                          className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold text-brand-700 hover:bg-panel dark:text-brand-300"
                        >
                          Full directory
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </aside>

                    <div className="flex-1 overflow-y-auto p-4">
                      {megaFiltered.length === 0 ? (
                        <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                          <p className="font-heading text-sm font-bold text-ink">
                            No tools match “{megaQuery}”
                          </p>
                          <button
                            type="button"
                            className="btn btn-sm mt-3"
                            onClick={() => {
                              setMegaQuery("");
                              setMegaCategory("all");
                            }}
                          >
                            Reset filter
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2.5 xl:grid-cols-3">
                          {megaFiltered.map((tool) => (
                            <Link
                              key={tool.slug}
                              href={`/${tool.slug}`}
                              onClick={() => {
                                setMegaOpen(false);
                                setMegaPinned(false);
                              }}
                              className="group/icon-card flex min-w-0 items-center gap-2.5 rounded-xl border border-line bg-bg/50 p-2.5 transition duration-150 hover:-translate-y-0.5 hover:border-line-strong hover:bg-panel hover:shadow-sm"
                            >
                              <StudioToolIcon icon={tool.icon} color={tool.accent[0]} size="sm" />
                              <span className="min-w-0 flex-1">
                                <span className="flex flex-wrap items-center gap-1.5 font-heading text-[13px] font-bold leading-tight text-ink">
                                  <span className="truncate">{tool.name}</span>
                                  {tool.badge ? <NewBadge /> : null}
                                </span>
                                <span className="mt-0.5 line-clamp-1 block text-[11px] text-muted">
                                  {tool.tagline}
                                </span>
                              </span>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          {navigation.map((item) => {
            const active =
              pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "nav-link whitespace-nowrap !px-2.5 !text-[13px] xl:!px-3 xl:!text-[13.5px]",
                  active && "!bg-panel-2 !text-ink",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 xl:gap-2">
          <div className="hidden sm:block">
            <SearchDialog />
          </div>
          <div className="sm:hidden">
            <SearchDialog compact />
          </div>
          <ThemeToggle />
          <Link
            href="/tools"
            className="hidden h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-brand-600 px-3 font-heading text-xs font-bold text-white shadow-sm shadow-brand-600/20 transition hover:-translate-y-0.5 hover:bg-brand-700 md:inline-flex xl:px-3.5"
          >
            Browse {tools.length} tools
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            className="icon-btn lg:hidden"
            onClick={() => setMobileOpen((value) => !value)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="fixed inset-x-0 top-[70px] z-50 border-b border-line bg-bg px-5 pb-6 pt-4 shadow-xl lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex min-h-[44px] items-center justify-between rounded-xl px-3 py-2.5 text-sm font-bold hover:bg-panel-2"
              >
                {item.label}
                <ArrowUpRight className="h-4 w-4 text-muted" />
              </Link>
            ))}
          </nav>
          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4">
            {categoryCounts.map((item) => (
              <Link
                key={item.slug}
                href={`/tools?category=${item.slug}`}
                className="rounded-xl border border-line bg-panel p-3 text-center hover:border-line-strong"
              >
                <span className="block font-mono text-lg font-bold">{item.count}</span>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-muted">
                  {item.slug}
                </span>
              </Link>
            ))}
          </div>
          <Link href="/tools" className="btn btn-accent mt-3 w-full">
            Browse all {tools.length} tools <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      ) : null}
    </header>
  );
}
