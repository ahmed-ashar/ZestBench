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
        <div className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.3fr_repeat(3,1fr)_0.85fr]">
          {/* Brand Column */}
          <div className="sm:col-span-2 lg:col-span-1">
            <Link href="/" className="inline-flex transition hover:opacity-85">
              <BrandLockup inverted />
            </Link>
            <p className="mt-4 max-w-[30ch] text-[13px] leading-relaxed text-zinc-400">
              A local-first workbench of {tools.length} browser-native utilities for CSS, mockups,
              and image processing. Zero uploads, zero accounts.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand-500/10 px-3 py-1.5 font-mono text-[11px] font-semibold text-brand-200">
              <span className="h-2 w-2 rounded-full bg-brand-400" />
              100% client-side execution
            </div>
          </div>

          {categoryList.map((cat) => (
            <div key={cat}>
              <h2 className="font-heading text-xs font-bold uppercase tracking-[0.16em] text-brand-400">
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
                        {tool.name}
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          ))}

          <div>
            <h2 className="font-heading text-xs font-bold uppercase tracking-[0.16em] text-brand-400">
              Workbench
            </h2>
            <ul className="mt-3.5 space-y-2">
              {company.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-xs font-medium text-zinc-300/85 transition hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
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
