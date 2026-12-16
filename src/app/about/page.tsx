import type { Metadata } from "next";
import { ArrowRight, Gauge, Lock, Sparkles, Wand2 } from "lucide-react";
import Link from "next/link";
import { ToolIcon } from "@/components/tool-icon";
import { categoryInfo, tools, type ToolCategory } from "@/lib/tools";

export const metadata: Metadata = {
  title: "About",
  description:
    "ZestBench builds free, private, browser-based tools for CSS, content, images, and everyday web workflows — no uploads, accounts, or watermarks.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About ZestBench",
    description: "Free browser tools for people who build for the web.",
    url: "/about",
    type: "website",
  },
};

const principles = [
  {
    icon: Lock,
    title: "Local by default",
    body: "Images never leave your browser. There is no upload endpoint, no storage bucket, and no queue. If the network tab is quiet, that is the point.",
  },
  {
    icon: Wand2,
    title: "One job, done properly",
    body: "Each tool focuses on a real workflow instead of hiding a basic feature behind a maze of settings. The controls you need are visible; the rest stays out of the way.",
  },
  {
    icon: Gauge,
    title: "Fast enough to use daily",
    body: "No sign-up wall, no onboarding tour, no artificial export limit. Open the page, make the thing, download it, move on.",
  },
];

const categories = Object.keys(categoryInfo) as ToolCategory[];

export default function AboutPage() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: "About ZestBench",
    description:
      "ZestBench builds free, private, browser-based tools for CSS, content, and image workflows.",
    mainEntity: {
      "@type": "Organization",
      name: "ZestBench",
      url: "https://zestbench.vercel.app",
      email: "hello@zestbench.com",
      description: "Free browser-based design and image tools.",
    },
  };

  return (
    <main id="main">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />

      <section className="border-b border-line bg-panel-2/40">
        <div className="container-fb py-14 sm:py-20">
          <p className="eyebrow">
            <Sparkles className="h-3.5 w-3.5" /> About the studio
          </p>
          <h1 className="display mt-4 max-w-4xl text-[clamp(3rem,8vw,6rem)]">
            Small tools for
            <br />
            <span className="text-accent">people who ship.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-[15px] leading-relaxed text-muted">
            ZestBench is a collection of {tools.length} browser-based utilities for the everyday parts of building on the web:
            making a gradient feel right, trimming a screenshot, finding the exact color in a mockup, or producing a
            clean favicon pack before launch.
          </p>
          <div className="mt-8 flex flex-wrap gap-2">
            <Link href="/tools" className="btn btn-primary">
              Browse all tools <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/contact" className="btn">
              Say hello
            </Link>
          </div>
        </div>
      </section>

      <div className="container-fb grid gap-4 py-12 sm:grid-cols-3">
        {[
          [String(tools.length), "free tools"],
          ["0", "files uploaded"],
          ["100%", "client-side"],
        ].map(([value, label]) => (
          <div key={label} className="rounded-2xl border border-line bg-panel p-6">
            <p className="display text-5xl">{value}</p>
            <p className="mt-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-muted">{label}</p>
          </div>
        ))}
      </div>

      <section className="container-fb pb-12">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:items-start">
          <div>
            <p className="eyebrow">Why this exists</p>
            <h2 className="display mt-3 text-[clamp(2.3rem,4vw,3.5rem)] leading-[1.03]">
              The web should not need an account for a color picker.
            </h2>
          </div>
          <div className="prose-fb max-w-2xl text-[14px]">
            <p>
              Most small design tasks are simple in principle and annoying in practice. You need a gradient with a
              specific angle, a favicon that works in a browser tab, or a 1200×630 image that will not look soft when
              someone shares the link. The quick options are often ad-heavy sites that upload your file to a server you
              cannot see, or a full design app that takes longer to open than the task itself.
            </p>
            <p>
              We wanted a different default: open a focused tool, see a live preview, copy clean output. Everything that
              can run in the browser should run in the browser. That keeps the tools fast, keeps your files private, and
              makes the cost of experimenting close to zero.
            </p>
            <p>
              The tools are completely free and never require an account. Every operation runs locally inside your
              browser tab so your workflow stays private and instant.
            </p>
          </div>
        </div>
      </section>

      <section className="container-fb pb-16">
        <div className="grid gap-4 md:grid-cols-3">
          {principles.map((principle) => (
            <div key={principle.title} className="rounded-2xl border border-line bg-panel p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <principle.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-[16px] font-extrabold">{principle.title}</h3>
              <p className="mt-2 text-[12px] leading-relaxed text-muted">{principle.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-panel-2/40 py-14">
        <div className="container-fb">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">The library</p>
              <h2 className="display mt-2 text-[clamp(2rem,4vw,3rem)]">Three families of tools.</h2>
            </div>
            <Link href="/tools" className="text-[11px] font-bold text-ink underline">
              See the full directory
            </Link>
          </div>
          <div className="mt-7 grid gap-4 md:grid-cols-3">
            {categories.map((category) => {
              const list = tools.filter((tool) => tool.category === category);
              const info = categoryInfo[category];
              return (
                <div key={category} className="rounded-2xl border border-line bg-panel p-5">
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg text-white" style={{ background: info.color }}>
                      <ToolIcon name={info.icon} className="h-4 w-4" />
                    </span>
                    <span className="font-mono text-[10px] text-muted">{list.length} tools</span>
                  </div>
                  <h3 className="mt-4 text-[15px] font-extrabold">{category}</h3>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">{info.blurb}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {list.slice(0, 4).map((tool) => (
                      <Link key={tool.slug} href={`/${tool.slug}`} className="chip hover:border-line-strong hover:text-ink">
                        {tool.name.replace(" Generator", "")}
                      </Link>
                    ))}
                    {list.length > 4 ? <span className="chip">+{list.length - 4}</span> : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="container-fb py-16">
        <div className="grid items-center gap-6 rounded-3xl border border-line bg-ink p-7 text-bg sm:grid-cols-[1fr_auto] sm:p-10">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] opacity-55">No account. No upload.</p>
            <h2 className="display mt-2 text-[clamp(2rem,4vw,3rem)]">Open a tool and finish the task.</h2>
            <p className="mt-2 max-w-xl text-[12.5px] leading-relaxed opacity-70">
              {tools.length} utilities, one clean workflow. Your files stay on your device.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/tools" className="btn border-white/25 bg-white/10 text-bg hover:border-white/60 hover:bg-white/15">
              Browse tools <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/contact" className="btn border-white/20 bg-transparent text-bg hover:border-white/50 hover:bg-white/10">
              Send feedback
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
