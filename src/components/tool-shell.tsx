import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  Facebook,
  Linkedin,
  Mail,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Twitter,
} from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { NewBadge, StudioToolIcon } from "@/components/tool-icon";
import { FAQ } from "@/components/ui";
import { SITE_EMAIL, siteUrl } from "@/lib/site";
import { relatedTools, type Tool } from "@/lib/tools";

const shareText = (tool: Tool) =>
  `Useful browser tool on ZestBench — ${tool.name}:`;

export function ToolShell({ tool, children }: { tool: Tool; children: ReactNode }) {
  const related = relatedTools(tool.slug, 3);
  const accent = tool.accent[0];
  const shareUrl = `${siteUrl}/${tool.slug}`;
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(`${shareText(tool)} ${shareUrl}`);
  const mailSubject = encodeURIComponent(`Check out this tool: ${tool.name}`);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: tool.name,
      description: tool.description,
      url: shareUrl,
      applicationCategory: "WebApplication",
      operatingSystem: "Any",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      isAccessibleForFree: true,
      featureList: tool.features,
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: tool.faqs.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
        { "@type": "ListItem", position: 2, name: "Tools", item: `${siteUrl}/tools` },
        {
          "@type": "ListItem",
          position: 3,
          name: tool.name,
          item: shareUrl,
        },
      ],
    },
  ];

  return (
    <main
      id="main"
      className="relative overflow-x-clip pb-20"
      style={
        {
          "--tool-accent": accent,
          backgroundImage: `radial-gradient(circle at 8% 2%, ${accent}12 0, transparent 28%)`,
        } as CSSProperties
      }
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="container-fb pt-5 sm:pt-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <nav
            className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-muted"
            aria-label="Breadcrumb"
          >
            <Link href="/" className="hover:text-ink">
              Home
            </Link>
            <span className="text-line-strong">/</span>
            <Link href="/tools" className="hover:text-ink">
              Tools
            </Link>
            <span className="text-line-strong">/</span>
            <span className="text-ink">{tool.name}</span>
          </nav>

          <Link
            href="/tools"
            className="inline-flex items-center gap-1 text-xs font-semibold text-muted transition hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> All tools
          </Link>
        </div>

        {/* Clean ZestBench Swiss-Bento Workspace Header */}
        <section className="relative mt-4 overflow-hidden rounded-2xl border border-line bg-panel px-4 py-4 shadow-soft sm:px-6">
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[3px]"
            style={{ backgroundColor: accent }}
          />
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3.5">
              <StudioToolIcon icon={tool.icon} color={accent} size="md" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
                    style={{ color: accent }}
                  >
                    {tool.category}
                  </span>
                  {tool.badge ? <NewBadge /> : null}
                </div>
                <h1 className="mt-0.5 font-heading text-xl font-bold leading-tight tracking-tight text-ink sm:text-2xl">
                  {tool.name}
                </h1>
                <p className="mt-0.5 max-w-3xl text-xs leading-relaxed text-muted sm:text-[13px]">
                  {tool.tagline}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <span className="chip">
                <Eye className="h-3 w-3" style={{ color: accent }} /> Live preview
              </span>
              <span className="chip">
                <ShieldCheck className="h-3 w-3 text-emerald-600" /> Local processing
              </span>
            </div>
          </div>
        </section>

        {children}

        <section className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div className="min-w-0">
            <p className="eyebrow">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Overview
            </p>
            <h2 className="display mt-2 text-2xl sm:text-3xl">
              What it does, and how it fits your workflow.
            </h2>
            <div className="prose-fb mt-5">
              {tool.intro.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
              {tool.features.map((feature) => (
                <li
                  key={feature}
                  className="flex items-start gap-2.5 rounded-xl border border-line bg-panel px-3.5 py-3 text-[12.5px] leading-relaxed"
                >
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </span>
                  {feature}
                </li>
              ))}
            </ul>
          </div>

          <div className="min-w-0 space-y-4">
            <div className="rounded-2xl border border-line bg-panel p-5">
              <p className="eyebrow">FAQ</p>
              <h2 className="display mt-2 text-2xl">Good to know.</h2>
              <FAQ items={tool.faqs} className="mt-4 !rounded-xl" />
            </div>
            <div className="rounded-2xl border border-brand-200/70 bg-brand-50/70 p-5 dark:border-line dark:bg-panel-2">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-heading text-sm font-bold text-ink">
                    Local-first guarantee
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Every calculation, canvas render, and export runs inside your browser tab — zero
                    files leave your device.
                  </p>
                  <Link href="/tools" className="btn btn-sm mt-3">
                    Explore all tools <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-12 rounded-2xl border border-line bg-panel p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-heading text-sm font-bold">Feedback &amp; sharing</p>
              <p className="mt-1 text-xs text-muted">
                Spot an edge case or want a new preset? Let us know or share this studio.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                className="btn btn-sm"
                href={`mailto:${SITE_EMAIL}?subject=${encodeURIComponent(`Bug report: ${tool.name}`)}`}
              >
                <Mail className="h-3.5 w-3.5" /> Report a bug
              </a>
              <a
                className="btn btn-sm"
                href={`mailto:${SITE_EMAIL}?subject=${encodeURIComponent(`Feature idea: ${tool.name}`)}`}
              >
                <Sparkles className="h-3.5 w-3.5" /> Request a feature
              </a>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
            <span className="mr-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-muted">
              Share
            </span>
            {[
              { href: `https://twitter.com/intent/tweet?text=${encodedText}`, icon: Twitter, label: "X" },
              {
                href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
                icon: Linkedin,
                label: "LinkedIn",
              },
              {
                href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
                icon: Facebook,
                label: "Facebook",
              },
              { href: `https://api.whatsapp.com/send?text=${encodedText}`, icon: MessageCircle, label: "WhatsApp" },
              { href: `mailto:?subject=${mailSubject}&body=${encodedText}`, icon: Mail, label: "Email" },
            ].map(({ href, icon: Icon, label }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer noopener"
                className="icon-btn h-8 w-8"
                aria-label={`Share on ${label}`}
              >
                <Icon className="h-3.5 w-3.5" />
              </a>
            ))}
          </div>
        </section>

        <section className="mt-14">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Keep exploring</p>
              <h2 className="display mt-2 text-2xl sm:text-3xl">More workbench tools.</h2>
            </div>
            <Link
              href="/tools"
              className="hidden items-center gap-1 text-xs font-bold text-muted hover:text-ink sm:inline-flex"
            >
              Browse everything <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {related.map((item) => (
              <Link
                key={item.slug}
                href={`/${item.slug}`}
                className="group group/icon-card flex min-w-0 items-center gap-3 overflow-hidden rounded-2xl border border-line bg-panel p-4 transition-all hover:-translate-y-0.5 hover:border-line-strong hover:shadow-soft"
              >
                <StudioToolIcon icon={item.icon} color={item.accent[0]} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-heading text-[13.5px] font-bold">
                    {item.name}
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] text-muted">
                    {item.tagline}
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
