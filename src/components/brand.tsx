import Link from "next/link";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand-500/35 bg-[#111215] shadow-sm",
        className,
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
        <rect x="3" y="3" width="8" height="8" rx="2.5" fill="#ea580c" />
        <rect x="13" y="3" width="8" height="8" rx="2.5" fill="#fdba74" />
        <rect x="3" y="13" width="8" height="8" rx="2.5" fill="#c2410c" />
        <rect x="13" y="13" width="8" height="8" rx="2.5" fill="#f97316" />
      </svg>
    </span>
  );
}

export function BrandLockup({
  className,
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <BrandMark />
      <span className="flex items-baseline">
        <span
          className={cn(
            "font-heading text-[20px] font-bold tracking-[-0.04em]",
            inverted ? "text-white" : "text-ink",
          )}
        >
          Zest
        </span>
        <span
          className={cn(
            "font-heading text-[20px] font-bold tracking-[-0.04em]",
            inverted ? "text-brand-400" : "text-brand-600 dark:text-brand-400",
          )}
        >
          Bench
        </span>
        <span
          className={cn(
            "ml-1.5 hidden rounded-md border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider sm:inline-flex",
            inverted
              ? "border-brand-400/30 bg-brand-500/15 text-brand-200"
              : "border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-400/25 dark:bg-brand-500/15 dark:text-brand-300",
          )}
        >
          tools
        </span>
      </span>
    </span>
  );
}

export function Wordmark({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} aria-label="ZestBench home" className="group inline-flex">
      <BrandLockup className="transition-opacity group-hover:opacity-85" />
    </Link>
  );
}
