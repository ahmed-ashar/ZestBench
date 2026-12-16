"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

function buildPageRange(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export function Pagination({
  page,
  totalItems,
  pageSize,
  onPageChange,
  className,
}: {
  page: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  className?: string;
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalPages <= 1) return null;

  const safePage = Math.min(Math.max(1, page), totalPages);
  const from = (safePage - 1) * pageSize + 1;
  const to = Math.min(totalItems, safePage * pageSize);
  const items = buildPageRange(safePage, totalPages);

  return (
    <nav
      aria-label="Tools pagination"
      className={cn(
        "mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl border border-line bg-panel px-4 py-3 sm:flex-row",
        className,
      )}
    >
      <p className="font-mono text-[11.5px] text-muted">
        Showing <span className="font-bold text-ink">{from}–{to}</span> of{" "}
        <span className="font-bold text-ink">{totalItems}</span> tools
      </p>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          className="inline-flex h-9 items-center gap-1 rounded-xl border border-line bg-panel-2/70 px-3 text-xs font-bold text-ink transition hover:border-brand-500/50 hover:text-brand-600 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:text-brand-300"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Prev
        </button>

        {items.map((item, idx) =>
          item === "ellipsis" ? (
            <span
              key={`ellipsis-${idx}`}
              className="px-1.5 font-mono text-xs text-muted select-none"
            >
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              aria-current={item === safePage ? "page" : undefined}
              className={cn(
                "flex h-9 min-w-[36px] items-center justify-center rounded-xl border px-2.5 font-mono text-xs font-bold transition",
                item === safePage
                  ? "border-brand-600 bg-brand-600 text-white shadow-xs"
                  : "border-line bg-panel-2/70 text-ink hover:border-brand-500/50 hover:text-brand-600 dark:hover:text-brand-300",
              )}
            >
              {item}
            </button>
          ),
        )}

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          className="inline-flex h-9 items-center gap-1 rounded-xl border border-line bg-panel-2/70 px-3 text-xs font-bold text-ink transition hover:border-brand-500/50 hover:text-brand-600 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:text-brand-300"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </nav>
  );
}
