import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Disclaimer",
  description:
    "Important limits on the advice, generated code, and image output provided by ZestBench's free browser tools.",
  alternates: { canonical: "/disclaimer" },
};

const sections: LegalSection[] = [
  {
    id: "general",
    title: "General information only",
    content: (
      <p>
        The content and tools on ZestBench are provided for general informational and creative purposes. They are
        not professional advice — legal, financial, medical, or otherwise — and should not be relied on as a substitute
        for advice from a qualified professional.
      </p>
    ),
  },
  {
    id: "code",
    title: "Generated code",
    content: (
      <>
        <p>
          CSS, SVG, HTML, and framework snippets are generated from the settings you choose. They are a starting point,
          not a guarantee of correctness in every browser, framework version, or accessibility context.
        </p>
        <p>
          Review generated code before using it in production. Test keyboard navigation, focus states, contrast,
          responsive behavior, and reduced-motion preferences where relevant.
        </p>
      </>
    ),
  },
  {
    id: "images",
    title: "Image processing",
    content: (
      <>
        <p>
          Image tools use your browser's canvas and file APIs. Results can vary with the browser, image format, color
          profile, and available memory. Very large images may fail to decode or export on low-memory devices.
        </p>
        <p>
          Always keep an original copy of important files. Compression, cropping, and format conversion are lossy in
          many cases and cannot be undone after you overwrite the source.
        </p>
      </>
    ),
  },
  {
    id: "third-party",
    title: "Third-party names and links",
    content: (
      <p>
        Product names, platform names, and trademarks mentioned on the site belong to their respective owners. A
        mention does not imply endorsement or affiliation. External links are provided for convenience; we are not
        responsible for the content or practices of those sites.
      </p>
    ),
  },
  {
    id: "availability",
    title: "Availability",
    content: (
      <p>
        The site is free and may change without notice. We do not guarantee that a tool will remain available, that a
        particular export format will be supported forever, or that the site will be free of errors. See the{" "}
        <Link href="/terms-of-service" className="font-semibold text-ink underline">
          terms of service
        </Link>{" "}
        for the full limitation of liability.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Report a problem",
    content: (
      <p>
        If a tool produces a wrong result, please email{" "}
        <a href="mailto:hello@zestbench.com" className="font-semibold text-ink underline">
          hello@zestbench.com
        </a>{" "}
        with the browser, device, input format, and steps to reproduce. Do not send sensitive images — a redacted
        example is enough.
      </p>
    ),
  },
];

export default function DisclaimerPage() {
  return (
    <LegalPage
      title="Disclaimer"
      summary="What the tools can and cannot promise, and why you should always review the output."
      updated="October 31, 2026"
      sections={sections}
    />
  );
}
