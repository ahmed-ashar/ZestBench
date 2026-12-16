"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function ScrollStrip({
  children,
  leading,
  trailing,
  className,
  listClassName,
}: {
  children: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  className?: string;
  listClassName?: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  }, []);

  useEffect(() => {
    updateScrollState();
    const timer = setTimeout(updateScrollState, 120);
    window.addEventListener("resize", updateScrollState);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [updateScrollState]);

  const scrollByAmount = (dir: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(180, Math.round(el.clientWidth * 0.65));
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  return (
    <div className={cn("flex min-w-0 items-center gap-1.5", className)}>
      {leading ? <div className="shrink-0">{leading}</div> : null}

      {canScrollLeft ? (
        <button
          type="button"
          onClick={() => scrollByAmount(-1)}
          aria-label="Scroll left"
          title="Scroll left"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line bg-panel text-ink shadow-xs transition hover:border-brand-500/60 hover:text-brand-600 dark:hover:text-brand-300"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
      ) : null}

      <div
        ref={scrollRef}
        onScroll={updateScrollState}
        className={cn(
          "no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto scroll-smooth py-0.5",
          listClassName,
        )}
      >
        {children}
      </div>

      {canScrollRight ? (
        <button
          type="button"
          onClick={() => scrollByAmount(1)}
          aria-label="Scroll right"
          title="More categories"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line bg-panel text-ink shadow-xs transition hover:border-brand-500/60 hover:text-brand-600 dark:hover:text-brand-300"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      ) : null}

      {trailing ? <div className="shrink-0">{trailing}</div> : null}
    </div>
  );
}
