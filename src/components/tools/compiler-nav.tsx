"use client";

import Link from "next/link";
import { COMPILER_NAV_LINKS } from "@/lib/compilers";
import { cn } from "@/lib/utils";

export function CompilerSwitcherBar({ activeSlug }: { activeSlug: string }) {
  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-panel p-2.5 shadow-xs">
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
        <span className="shrink-0 px-2 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
          Compilers
        </span>
        {COMPILER_NAV_LINKS.map((item) => {
          const active = item.slug === activeSlug;
          return (
            <Link
              key={item.slug}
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
    </div>
  );
}
