import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, Clock } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BlogShare } from "@/components/blog-share";
import { ToolIcon } from "@/components/tool-icon";
import { formatDate, getPost, posts, relatedPosts, type BlogBlock } from "@/lib/blog";
import { siteUrl } from "@/lib/site";
import { getTool, tools } from "@/lib/tools";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  const url = `/blog/${post.slug}`;
  return {
    title: post.title,
    description: post.description,
    keywords: post.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: post.title,
      description: post.description,
      url,
      type: "article",
      publishedTime: post.date,
      modifiedTime: post.updated ?? post.date,
      authors: ["ZestBench"],
      tags: post.keywords,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
    },
  };
}

function Block({ block }: { block: BlogBlock }) {
  if (block.type === "h2") return <h2>{block.text}</h2>;
  if (block.type === "h3") return <h3>{block.text}</h3>;
  if (block.type === "p") return <p>{block.text}</p>;
  if (block.type === "quote") return <blockquote>{block.text}</blockquote>;
  if (block.type === "ul" || block.type === "ol") {
    const List = block.type === "ul" ? "ul" : "ol";
    return (
      <List>
        {block.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </List>
    );
  }
  if (block.type !== "code") return null;
  return (
    <pre>
      <code>{block.code}</code>
    </pre>
  );
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const url = `${siteUrl}/blog/${post.slug}`;
  const related = relatedPosts(post.slug, 2);
  const mentioned = post.toolSlugs.map((item) => getTool(item)).filter(Boolean);

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified: post.updated ?? post.date,
    author: { "@type": "Organization", name: "ZestBench", url: siteUrl },
    publisher: { "@type": "Organization", name: "ZestBench", url: siteUrl },
    mainEntityOfPage: url,
    keywords: post.keywords.join(", "),
    articleSection: post.category,
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Blog", item: `${siteUrl}/blog` },
      { "@type": "ListItem", position: 3, name: post.title, item: url },
    ],
  };

  return (
    <main id="main">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />

      <div className="border-b border-line bg-panel-2/40">
        <div className="container-fb py-12 sm:py-16">
          <Link href="/blog" className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-muted hover:text-ink">
            <ArrowLeft className="h-3.5 w-3.5" /> All articles
          </Link>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="chip chip-accent">{post.category}</span>
            <span className="text-[10px] text-muted">{formatDate(post.date)}</span>
            <span className="h-1 w-1 rounded-full bg-line-strong" />
            <span className="inline-flex items-center gap-1 text-[10px] text-muted">
              <Clock className="h-3 w-3" /> {post.readingTime} min read
            </span>
          </div>
          <h1 className="display mt-5 max-w-4xl text-[clamp(2.5rem,6vw,4.7rem)] leading-[1.02]">{post.title}</h1>
          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-muted">{post.excerpt}</p>
        </div>
      </div>

      <div className="container-fb grid gap-10 pb-20 pt-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <article className="min-w-0">
          <div className="prose-fb max-w-3xl [&_blockquote]:my-7 [&_blockquote]:border-l-2 [&_blockquote]:border-accent [&_blockquote]:pl-5 [&_blockquote]:font-display [&_blockquote]:text-[1.4rem] [&_blockquote]:leading-snug [&_blockquote]:text-ink [&_code]:rounded [&_code]:bg-panel-2 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.85em] [&_h2]:scroll-mt-24 [&_li]:mb-2 [&_li]:text-muted [&_ol]:list-decimal [&_ol]:pl-5 [&_pre]:my-6 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-[var(--code-bg)] [&_pre]:p-5 [&_pre]:text-[var(--code-ink)] [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_ul]:list-disc [&_ul]:pl-5">
            {post.body.map((block, index) => (
              <Block key={`${block.type}-${index}`} block={block} />
            ))}
          </div>

          <div className="mt-10 flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
            <BlogShare url={url} title={post.title} />
            <p className="text-[10px] text-muted">Published {formatDate(post.date)} · ZestBench</p>
          </div>

          {mentioned.length > 0 ? (
            <div className="mt-10 rounded-2xl border border-line bg-panel p-5">
              <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-muted">Try it yourself</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {mentioned.map((tool) =>
                  tool ? (
                    <Link
                      key={tool.slug}
                      href={`/${tool.slug}`}
                      className="group flex items-center gap-3 rounded-xl border border-line bg-panel-2 p-3 transition-colors hover:border-line-strong"
                    >
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white"
                        style={{ background: `linear-gradient(135deg, ${tool.accent[0]}, ${tool.accent[1]})` }}
                      >
                        <ToolIcon name={tool.icon} className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[11.5px] font-bold">{tool.name}</span>
                        <span className="block truncate text-[9.5px] text-muted">{tool.tagline}</span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  ) : null,
                )}
              </div>
            </div>
          ) : null}
        </article>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-line bg-panel p-5">
            <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-muted">Keep reading</p>
            <div className="mt-3 space-y-3">
              {related.map((item) => (
                <Link key={item.slug} href={`/blog/${item.slug}`} className="group block border-b border-line pb-3 last:border-0 last:pb-0">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-accent">{item.category}</p>
                  <p className="mt-1 text-[12px] font-bold leading-snug group-hover:text-accent">{item.title}</p>
                  <p className="mt-1 font-mono text-[9px] text-muted">{item.readingTime} min read</p>
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-ink p-5 text-bg">
            <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] opacity-55">All tools</p>
            <p className="display mt-2 text-2xl">Make something now.</p>
            <p className="mt-1 text-[11px] leading-relaxed opacity-65">
              {tools.length} browser tools for CSS, dev, PDFs, images, and utilities. Free and private.
            </p>
            <Link href="/tools" className="btn mt-4 border-white/25 bg-white/10 text-bg hover:border-white/60 hover:bg-white/15">
              Browse tools <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </aside>
      </div>
    </main>
  );
}
