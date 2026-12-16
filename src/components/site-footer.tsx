"use client";

import Link from "next/link";
import { BrandLockup } from "@/components/brand";
import { categoryList, tools } from "@/lib/tools";

const company = [
  { href: "/tools", label: "All tools" },
  { href: "/blog", label: "Guides" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy-policy", label: "Privacy policy" },
  { href: "/cookie-policy", label: "Cookie policy" },
  { href: "/terms-of-service", label: "Terms of service" },
  { href: "/disclaimer", label: "Disclaimer" },
];

export function OpenCookieSettings({ className }: { className?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => window.dispatchEvent(new Event("fb:open-cookie-settings"))}
    >
      Cookie settings
    </button>
  );
}

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-zinc-800 bg-[#111215] text-zinc-300">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_18%,rgba(249,115,22,0.14),transparent_34%),radial-gradient(circle_at_88%_82%,rgba(245,158,11,0.09),transparent_32%)]"
      />

      <div className="container-fb relative">
        {/* Top Row: Brand & Workbench links */}
        <div className="flex flex-col gap-6 border-b border-zinc-800/80 py-10 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <Link href="/" className="inline-flex transition hover:opacity-85">
              <BrandLockup inverted />
            </Link>
            <p className="mt-3 max-w-xl text-[13px] leading-relaxed text-zinc-400">
              A local-first workbench of {tools.length} browser-native utilities for CSS, developers,
              PDFs, images, and everyday productivity. Zero uploads, zero accounts.
            </p>
          </div>

          <div className="flex flex-col items-start gap-3 lg:items-end">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand-500/10 px-3 py-1.5 font-mono text-[11px] font-semibold text-brand-200">
              <span className="h-2 w-2 rounded-full bg-brand-400" />
              100% client-side execution
            </div>
            <nav aria-label="Footer company links" className="flex flex-wrap gap-x-4 gap-y-2">
              {company.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-xs font-medium text-zinc-300/85 transition hover:text-white"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>

        {/* Tool Categories Grid (6 core columns on desktop) */}
        <div className="grid grid-cols-2 gap-8 py-12 sm:grid-cols-3 lg:grid-cols-6">
          {categoryList
            .filter((cat) => cat !== "Online Compilers")
            .map((cat) => (
              <div key={cat}>
                <h2 className="font-heading text-xs font-bold uppercase tracking-[0.15em] text-brand-400">
                  {cat}
                </h2>
                <ul className="mt-3.5 space-y-2">
                  {tools
                    .filter((t) => t.category === cat)
                    .map((tool) => (
                      <li key={tool.slug}>
                        <Link
                          href={`/${tool.slug}`}
                          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-300/85 transition hover:text-white"
                        >
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: tool.accent[0] }}
                          />
                          <span className="leading-snug">{tool.name}</span>
                        </Link>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
        </div>

        {/* Online Compilers Horizontal Strip (18 Languages) */}
        <div className="border-t border-zinc-800/80 py-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-xs font-bold uppercase tracking-[0.15em] text-brand-400">
              Online Compilers (18 Languages)
            </h2>
            <Link
              href="/tools?category=compilers"
              className="text-xs font-semibold text-zinc-400 transition hover:text-white"
            >
              Browse all compilers →
            </Link>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {tools
              .filter((t) => t.category === "Online Compilers")
              .map((tool) => (
                <Link
                  key={tool.slug}
                  href={`/${tool.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-brand-500/50 hover:text-white"
                >
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: tool.accent[0] }}
                  />
                  {tool.name}
                </Link>
              ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-zinc-800 py-6 text-xs text-zinc-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 ZestBench. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <OpenCookieSettings className="rounded-full border border-brand-500/30 bg-brand-500/10 px-3 py-1 font-semibold text-brand-200 transition hover:bg-brand-500/20" />
            <span>zestbench.vercel.app</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
