"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { COMPILER_NAV_LINKS } from "@/lib/compilers";
import { cn } from "@/lib/utils";

export function CompilerSwitcherBar({ activeSlug }: { activeSlug: string }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLAnchorElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  }, []);

  useEffect(() => {
    activeRef.current?.scrollIntoView({
      inline: "nearest",
      block: "nearest",
      behavior: "smooth",
    });
    const timer = setTimeout(updateScrollState, 180);
    window.addEventListener("resize", updateScrollState);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [activeSlug, updateScrollState]);

  const scrollByAmount = (direction: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(220, Math.round(el.clientWidth * 0.55));
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  return (
    <div className="mt-4 flex items-center gap-2 overflow-hidden rounded-2xl border border-line bg-panel px-2.5 py-2 shadow-xs">
      {/* Fixed Left Label */}
      <div className="flex shrink-0 items-center border-r border-line pr-2.5">
        <span className="px-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
          Compilers
        </span>
      </div>

      {/* Scroll Left Button */}
      <button
        type="button"
        onClick={() => scrollByAmount(-1)}
        disabled={!canScrollLeft}
        aria-label="Scroll compilers left"
        title="Scroll left"
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-line bg-panel-2/80 text-ink transition hover:border-brand-500/60 hover:text-brand-600 dark:hover:text-brand-300",
          !canScrollLeft && "cursor-not-allowed opacity-35 hover:border-line hover:text-ink",
        )}
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      {/* Scrollable Language Pills */}
      <div
        ref={scrollRef}
        onScroll={updateScrollState}
        className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto scroll-smooth py-0.5"
      >
        {COMPILER_NAV_LINKS.map((item) => {
          const active = item.slug === activeSlug;
          return (
            <Link
              key={item.slug}
              ref={active ? activeRef : undefined}
              href={`/${item.slug}`}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[12px] font-bold transition",
                active
                  ? "border-brand-500 bg-brand-600 text-white shadow-xs"
                  : "border-line bg-panel-2/70 text-ink hover:border-brand-400/50 hover:text-brand-600 dark:hover:text-brand-300",
              )}
            >
              <span
                className={cn("h-1.5 w-1.5 rounded-full", active && "!bg-white")}
                style={active ? undefined : { backgroundColor: item.accent }}
              />
              {item.shortName}
            </Link>
          );
        })}
      </div>

      {/* Scroll Right Button */}
      <button
        type="button"
        onClick={() => scrollByAmount(1)}
        disabled={!canScrollRight}
        aria-label="Scroll compilers right"
        title="Scroll right"
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-line bg-panel-2/80 text-ink transition hover:border-brand-500/60 hover:text-brand-600 dark:hover:text-brand-300",
          !canScrollRight && "cursor-not-allowed opacity-35 hover:border-line hover:text-ink",
        )}
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
