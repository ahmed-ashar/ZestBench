import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The rules for using ZestBench's free browser-based design and image tools.",
  alternates: { canonical: "/terms-of-service" },
};

const sections: LegalSection[] = [
  {
    id: "acceptance",
    title: "Acceptance of these terms",
    content: (
      <p>
        By accessing ZestBench or using any of its tools, you agree to these terms. If you do not agree, please do
        not use the site. These terms apply to visitors, casual users, and anyone using the tools for client or
        commercial work.
      </p>
    ),
  },
  {
    id: "license",
    title: "Using the tools",
    content: (
      <>
        <p>
          We grant you a personal, non-exclusive, non-transferable licence to use the site and its tools for lawful
          purposes. You may use the output in personal, educational, and commercial projects.
        </p>
        <p>You are responsible for:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Making sure you have the rights to any image, logo, font, or text you process.</li>
          <li>Checking that generated CSS, markup, or assets work correctly in your project.</li>
          <li>Complying with the terms of the platforms where you publish your output.</li>
        </ul>
      </>
    ),
  },
  {
    id: "ownership",
    title: "Your content and output",
    content: (
      <>
        <p>
          You keep ownership of the files you open and the content you create. We do not claim a licence to your images,
          generated posts, code, favicon packs, or other output.
        </p>
        <p>
          Because processing happens in your browser, we never receive the source files. You are free to use the output
          without attribution, though a link back is always appreciated.
        </p>
      </>
    ),
  },
  {
    id: "acceptable-use",
    title: "Acceptable use",
    content: (
      <>
        <p>Do not use the site to:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Process content you do not have permission to use, including private images of other people.</li>
          <li>Create material that is illegal, harassing, defamatory, or designed to deceive.</li>
          <li>Attempt to disrupt the site, probe its infrastructure, or bypass security controls.</li>
          <li>Scrape the service at a volume that degrades it for other visitors.</li>
          <li>Misrepresent the service as your own hosted product.</li>
        </ul>
      </>
    ),
  },
  {
    id: "no-warranty",
    title: "Availability and no warranty",
    content: (
      <>
        <p>
          The site is provided “as is” and “as available.” We aim to keep the tools accurate and online, but we do not
          guarantee uninterrupted access, error-free output, or compatibility with every browser and device.
        </p>
        <p>
          Browser APIs can change. A tool that works in one browser may behave differently in another, especially with
          very large images or newer formats such as AVIF and HEIC.
        </p>
      </>
    ),
  },
  {
    id: "limitation",
    title: "Limitation of liability",
    content: (
      <p>
        To the fullest extent permitted by law, ZestBench and its contributors are not liable for indirect,
        incidental, special, or consequential damages arising from your use of the site. This includes lost data, lost
        profits, or damage caused by output that was not reviewed before publication. The tools are free; please test
        important work before shipping it.
      </p>
    ),
  },
  {
    id: "ip",
    title: "Site content and brand",
    content: (
      <p>
        The site's design, copy, and original code are protected by applicable intellectual property laws. The
        ZestBench name and visual identity may not be used in a way that suggests endorsement or affiliation without
        permission. Third-party libraries remain under their own licences.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes and termination",
    content: (
      <p>
        We may add, change, or remove tools and these terms at any time. Material changes will be reflected by the date
        at the top of this page. We may suspend access if we believe the site is being used unlawfully or in a way that
        harms other visitors.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    content: (
      <p>
        Questions about these terms can go to{" "}
        <a href="mailto:hello@zestbench.com" className="font-semibold text-ink underline">
          hello@zestbench.com
        </a>
        . See also our{" "}
        <Link href="/privacy-policy" className="font-semibold text-ink underline">
          privacy policy
        </Link>{" "}
        and{" "}
        <Link href="/disclaimer" className="font-semibold text-ink underline">
          disclaimer
        </Link>
        .
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      summary="The practical rules for using the site, owning your output, and understanding the limits."
      updated="October 31, 2026"
      sections={sections}
    />
  );
}
