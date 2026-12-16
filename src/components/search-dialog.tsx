"use client";

import { ArrowRight, Command, CornerDownLeft, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { GlossyToolIcon, NewBadge } from "@/components/tool-icon";
import { tools } from "@/lib/tools";
import { cn } from "@/lib/utils";

export function SearchDialog({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return tools;
    return tools.filter((tool) => {
      const haystack = [tool.name, tool.category, tool.description, ...tool.keywords]
        .join(" ")
        .toLowerCase();
      return term.split(/\s+/).every((part) => haystack.includes(part));
    });
  }, [query]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = setTimeout(() => inputRef.current?.focus(), 30);
    return () => {
      document.body.style.overflow = previous;
      clearTimeout(timer);
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setActive(0);
    }
  }, [open]);

  const go = (slug: string) => {
    setOpen(false);
    router.push(`/${slug}`);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "group flex items-center gap-2 rounded-xl border border-line bg-panel-2 px-3 py-2 text-left transition-colors hover:border-line-strong hover:bg-panel",
          compact ? "h-9 w-9 justify-center !p-0" : "w-full max-w-[230px]",
        )}
        aria-label="Search tools"
      >
        <Search className="h-4 w-4 shrink-0 text-muted group-hover:text-ink" />
        {!compact ? (
          <>
            <span className="flex-1 truncate text-[12px] font-medium text-muted">Search {tools.length} tools…</span>
            <span className="hidden items-center gap-0.5 sm:flex">
              <span className="kbd">
                <Command className="h-2.5 w-2.5" />
              </span>
              <span className="kbd">K</span>
            </span>
          </>
        ) : null}
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center bg-black/45 px-4 pt-[8vh] backdrop-blur-[2px] sm:pt-[12vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Search tools"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-panel shadow-2xl">
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="h-4 w-4 shrink-0 text-muted" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown") {
                    event.preventDefault();
                    setActive((value) => Math.min(value + 1, results.length - 1));
                  } else if (event.key === "ArrowUp") {
                    event.preventDefault();
                    setActive((value) => Math.max(value - 1, 0));
                  } else if (event.key === "Enter" && results[active]) {
                    go(results[active].slug);
                  }
                }}
                placeholder="Search gradients, images, favicons…"
                className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted"
                aria-label="Search query"
                autoComplete="off"
                spellCheck={false}
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md p-1 text-muted hover:bg-panel-2 hover:text-ink"
                aria-label="Close search"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[55vh] overflow-y-auto p-2">
              {results.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <p className="text-sm font-semibold">No tools match “{query}”</p>
                  <p className="mt-1 text-xs text-muted">Try “gradient”, “crop”, “favicon”, or “compress”.</p>
                </div>
              ) : (
                <ul className="space-y-0.5">
                  {results.map((tool, index) => (
                    <li key={tool.slug}>
                      <button
                        type="button"
                        onMouseEnter={() => setActive(index)}
                        onClick={() => go(tool.slug)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                          index === active ? "bg-panel-2" : "hover:bg-panel-2",
                        )}
                      >
                        <GlossyToolIcon icon={tool.icon} color={tool.accent[0]} size="xs" />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2">
                            <span className="truncate text-[13px] font-bold">{tool.name}</span>
                            {tool.badge ? <NewBadge /> : null}
                          </span>
                          <span className="block truncate text-[11px] text-muted">{tool.tagline}</span>
                        </span>
                        <span className="hidden items-center gap-1 text-[10px] font-semibold text-muted sm:flex">
                          {tool.category.replace(" Generators", "").replace(" Tools", "")}
                        </span>
                        {index === active ? <CornerDownLeft className="h-3.5 w-3.5 text-muted" /> : null}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-line bg-panel-2 px-4 py-2.5">
              <span className="text-[10.5px] font-medium text-muted">
                {results.length} tool{results.length === 1 ? "" : "s"}
              </span>
              <Link
                href="/tools"
                onClick={() => setOpen(false)}
                className="flex items-center gap-1 text-[11px] font-bold text-ink hover:text-accent"
              >
                Browse all tools <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
