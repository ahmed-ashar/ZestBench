import Link from "next/link";
import type { ReactNode } from "react";
import { ShieldCheck } from "lucide-react";

export type LegalSection = { id: string; title: string; content: ReactNode };

export function LegalPage({
  title,
  summary,
  updated,
  sections,
}: {
  title: string;
  summary: string;
  updated: string;
  sections: LegalSection[];
}) {
  return (
    <main id="main">
      <section className="border-b border-line bg-panel-2/40">
        <div className="container-fb py-12 sm:py-16">
          <div className="flex flex-wrap items-center gap-2 text-[10px] text-muted">
            <Link href="/" className="hover:text-ink">
              Home
            </Link>
            <span>/</span>
            <span>{title}</span>
          </div>
          <p className="eyebrow mt-6">
            <ShieldCheck className="h-3.5 w-3.5" /> Legal
          </p>
          <h1 className="display mt-3 text-[clamp(2.6rem,6vw,4.8rem)]">{title}</h1>
          <p className="mt-4 max-w-2xl text-[14px] leading-relaxed text-muted">{summary}</p>
          <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Last updated {updated}</p>
        </div>
      </section>

      <div className="container-fb grid gap-10 pb-20 pt-10 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-muted">On this page</p>
          <nav className="mt-3 space-y-1">
            {sections.map((section, index) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="flex gap-2 rounded-lg px-2 py-1.5 text-[11px] text-muted transition-colors hover:bg-panel-2 hover:text-ink"
              >
                <span className="font-mono text-[9px] opacity-60">{String(index + 1).padStart(2, "0")}</span>
                {section.title}
              </a>
            ))}
          </nav>
        </aside>

        <article className="min-w-0 max-w-3xl">
          {sections.map((section, index) => (
            <section key={section.id} id={section.id} className="scroll-mt-24 border-b border-line py-7 first:pt-0 last:border-0">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-[10px] text-muted">{String(index + 1).padStart(2, "0")}</span>
                <h2 className="text-[19px] font-extrabold tracking-[-0.02em]">{section.title}</h2>
              </div>
              <div className="prose-fb mt-3 text-[13.5px]">{section.content}</div>
            </section>
          ))}
          <div className="mt-8 rounded-2xl border border-line bg-panel p-5">
            <p className="text-[11px] font-bold">Questions about this page?</p>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">
              Email{" "}
              <a href="mailto:hello@zestbench.com" className="font-semibold text-ink underline">
                hello@zestbench.com
              </a>{" "}
              and we will respond as soon as we can.
            </p>
          </div>
        </article>
      </div>
    </main>
  );
}
