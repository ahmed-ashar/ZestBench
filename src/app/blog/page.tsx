import type { Metadata } from "next";
import { ArrowRight, Clock, Sparkles } from "lucide-react";
import Link from "next/link";
import { formatDate, posts } from "@/lib/blog";
import { ToolIcon } from "@/components/tool-icon";
import { getTool, tools } from "@/lib/tools";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Practical notes on CSS, image performance, design systems, and shipping a faster frontend. Written by the team behind ZestBench.",
  keywords: ["frontend blog", "css tutorials", "image optimization", "design systems"],
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "The ZestBench Blog",
    description: "Short, practical guides for people who build for the web.",
    url: "/blog",
    type: "website",
  },
};

export default function BlogPage() {
  const featured = posts.find((post) => post.featured) ?? posts[0];
  const rest = posts.filter((post) => post.slug !== featured.slug);

  return (
    <main id="main">
      <section className="border-b border-line bg-panel-2/40">
        <div className="container-fb py-14 sm:py-20">
          <p className="eyebrow">
            <Sparkles className="h-3.5 w-3.5" /> The blog
          </p>
          <h1 className="display mt-4 max-w-4xl text-[clamp(3rem,8vw,6rem)]">
            Notes for people who
            <br />
            <span className="text-accent">build for the web.</span>
          </h1>
          <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
            <p className="max-w-xl text-[14.5px] leading-relaxed text-muted">
              Short, useful guides on CSS, image performance, and the details that make an interface feel finished. No
              growth-hacking listicles — just things we learned while building the tools.
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">{posts.length} articles · 2026</p>
          </div>
        </div>
      </section>

      <div className="container-fb pb-20 pt-10">
        <Link
          href={`/blog/${featured.slug}`}
          className="group grid overflow-hidden rounded-3xl border border-line bg-panel transition-all hover:border-line-strong hover:shadow-[var(--shadow)] lg:grid-cols-[1.15fr_1fr]"
        >
          <div className="flex flex-col p-6 sm:p-9 lg:p-11">
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip chip-accent">{featured.category}</span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">Featured</span>
            </div>
            <h2 className="display mt-5 text-[clamp(2.2rem,4vw,3.6rem)] leading-[1.02]">{featured.title}</h2>
            <p className="mt-4 max-w-xl text-[13.5px] leading-relaxed text-muted">{featured.excerpt}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3 text-[10.5px] text-muted">
              <span>{formatDate(featured.date)}</span>
              <span className="h-1 w-1 rounded-full bg-line-strong" />
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" /> {featured.readingTime} min read
              </span>
              <span className="ml-auto inline-flex items-center gap-1 font-bold text-ink">
                Read article <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </span>
            </div>
          </div>
          <div className="relative min-h-[260px] overflow-hidden border-t border-line bg-[#241a5c] lg:min-h-full lg:border-l lg:border-t-0">
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(circle at 30% 25%, #a33a8f 0, transparent 45%), radial-gradient(circle at 75% 80%, #ff6a3d 0, transparent 50%), linear-gradient(135deg,#241a5c,#4b3bff)",
              }}
            />
            <div className="absolute inset-0 opacity-25 dot-grid" />
            <div className="absolute bottom-6 left-6 right-6 rounded-2xl border border-white/15 bg-black/20 p-4 backdrop-blur-md">
              <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-white/55">This issue</p>
              <p className="mt-1 text-[13px] font-bold text-white">Midpoint stops, interpolation, contrast</p>
              <div className="mt-3 flex gap-1.5">
                {["#241a5c", "#a33a8f", "#ff6a3d", "#d9f24b"].map((color) => (
                  <span key={color} className="h-4 w-8 rounded-full border border-white/20" style={{ background: color }} />
                ))}
              </div>
            </div>
          </div>
        </Link>

        <div className="mt-10 flex items-center justify-between">
          <h2 className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-muted">Latest articles</h2>
          <span className="text-[10px] text-muted">{rest.length} more</span>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rest.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="group flex flex-col rounded-2xl border border-line bg-panel p-5 transition-all hover:-translate-y-1 hover:border-line-strong hover:shadow-[var(--shadow)]"
            >
              <div className="flex items-center justify-between">
                <span className="chip">{post.category}</span>
                <span className="font-mono text-[9px] text-muted">{post.readingTime} min</span>
              </div>
              <h3 className="mt-4 text-[19px] font-extrabold leading-snug tracking-[-0.025em] group-hover:text-accent">
                {post.title}
              </h3>
              <p className="mt-2 line-clamp-3 text-[11.5px] leading-relaxed text-muted">{post.excerpt}</p>
              <div className="mt-auto flex items-center justify-between pt-5 text-[10px] text-muted">
                <span>{formatDate(post.date)}</span>
                <span className="inline-flex items-center gap-1 font-bold text-ink">
                  Read <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-12 grid gap-4 rounded-2xl border border-line bg-panel-2 p-6 sm:grid-cols-[1fr_auto] sm:items-center sm:p-8">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-muted">Skip the reading</p>
            <h2 className="display mt-2 text-3xl">Open a tool and try it.</h2>
            <p className="mt-1 text-[12px] text-muted">All {tools.length} tools are free, local, and ready in one click.</p>
          </div>
          <Link href="/tools" className="btn btn-primary">
            Browse tools <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {featured.toolSlugs.length > 0 ? (
          <div className="mt-8 flex flex-wrap items-center gap-2">
            <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted">Mentioned in the featured article</span>
            {featured.toolSlugs.map((slug) => {
              const tool = getTool(slug);
              if (!tool) return null;
              return (
                <Link key={slug} href={`/${slug}`} className="chip hover:border-line-strong hover:text-ink">
                  <ToolIcon name={tool.icon} className="h-3 w-3" /> {tool.name}
                </Link>
              );
            })}
          </div>
        ) : null}
      </div>
    </main>
  );
}
