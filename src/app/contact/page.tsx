import type { Metadata } from "next";
import { Bug, Clock, Lightbulb, Mail, MessageSquare } from "lucide-react";
import Link from "next/link";
import { ContactForm } from "@/components/contact-form";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Report a bug, request a feature, or ask a question about ZestBench's free browser tools.",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Contact ZestBench",
    description: "Bugs, ideas, and questions are all welcome.",
    url: "/contact",
    type: "website",
  },
};

const reasons = [
  {
    icon: Bug,
    title: "Report a bug",
    body: "Include the tool name, browser, input format, and what you expected. A redacted screenshot helps.",
  },
  {
    icon: Lightbulb,
    title: "Request a feature",
    body: "Describe the workflow, not just the control. “I need to export a 2× version for retina screens” is perfect.",
  },
  {
    icon: MessageSquare,
    title: "Ask a question",
    body: "Not sure which tool fits, or whether output is safe to use commercially? Ask before you ship.",
  },
];

export default function ContactPage() {
  return (
    <main id="main">
      <section className="border-b border-line bg-panel-2/40">
        <div className="container-fb py-14 sm:py-18">
          <p className="eyebrow">
            <Mail className="h-3.5 w-3.5" /> Contact
          </p>
          <h1 className="display mt-4 max-w-3xl text-[clamp(2.8rem,7vw,5.2rem)]">
            Tell us what
            <br />
            <span className="text-accent">is not working.</span>
          </h1>
          <p className="mt-5 max-w-xl text-[14.5px] leading-relaxed text-muted">
            Bug reports, accessibility issues, feature ideas, and plain questions all go to the same inbox. We read
            everything, even when a reply takes a little while.
          </p>
        </div>
      </section>

      <div className="container-fb grid gap-8 pb-20 pt-10 lg:grid-cols-[1fr_1.05fr]">
        <div>
          <div className="grid gap-3">
            {reasons.map((reason) => (
              <div key={reason.title} className="flex gap-4 rounded-2xl border border-line bg-panel p-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <reason.icon className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-[13.5px] font-extrabold">{reason.title}</h2>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{reason.body}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-2xl border border-line bg-panel p-5">
            <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-muted">
              <Clock className="h-3.5 w-3.5" /> Response time
            </div>
            <p className="mt-2 text-[12px] leading-relaxed text-muted">
              Usually within two business days. Bug reports with a clear reproduction are answered fastest. We cannot
              provide one-to-one design reviews or debug third-party project code.
            </p>
          </div>

          <div className="mt-4 rounded-2xl border border-line bg-panel-2 p-5">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-muted">Before you write</p>
            <ul className="mt-2 space-y-1.5 text-[11.5px] leading-relaxed text-muted">
              <li>Check that the tool page is fully loaded and your browser is current.</li>
              <li>Try a smaller file if an image fails to decode — very large images can hit memory limits.</li>
              <li>
                Read the{" "}
                <Link href="/blog" className="font-semibold text-ink underline">
                  blog
                </Link>{" "}
                and{" "}
                <Link href="/tools" className="font-semibold text-ink underline">
                  tool directory
                </Link>{" "}
                first.
              </li>
            </ul>
          </div>
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <ContactForm />
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <a href="mailto:hello@zestbench.com" className="rounded-xl border border-line bg-panel px-4 py-3 text-[11px] transition-colors hover:border-line-strong">
              <span className="block text-[9px] font-bold uppercase tracking-[0.14em] text-muted">General</span>
              <span className="mt-0.5 block font-semibold">hello@zestbench.com</span>
            </a>
            <a
              href="https://github.com/morluto/rea"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-line bg-panel px-4 py-3 text-[11px] transition-colors hover:border-line-strong"
            >
              <span className="block text-[9px] font-bold uppercase tracking-[0.14em] text-muted">Reference</span>
              <span className="mt-0.5 block font-semibold">GitHub repository</span>
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
