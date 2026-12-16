import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description:
    "The storage keys ZestBench uses, why they exist, and how to change your cookie choices at any time.",
  alternates: { canonical: "/cookie-policy" },
};

const sections: LegalSection[] = [
  {
    id: "what-we-use",
    title: "Cookies and local storage",
    content: (
      <>
        <p>
          ZestBench does not use advertising cookies. The site uses browser local storage for a few essential
          preferences, and it may use optional analytics only after you opt in.
        </p>
        <p>
          Local storage works like a small notebook that belongs to this site inside your browser. It is not a file
          upload, and the contents are not sent to us automatically.
        </p>
      </>
    ),
  },
  {
    id: "essential",
    title: "Essential storage",
    content: (
      <>
        <p>These values are required for the site to remember basic choices:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <code>fb-theme</code> — stores <code>light</code> or <code>dark</code> after you use the theme toggle.
          </li>
          <li>
            <code>fb-cookie-consent-v1</code> — stores your preferences and the date you saved them so the banner does
            not reappear on every page.
          </li>
        </ul>
        <p>These are always active because the site cannot provide a consistent experience without them.</p>
      </>
    ),
  },
  {
    id: "preferences",
    title: "Preference storage",
    content: (
      <p>
        If you allow preferences, a tool may remember the last settings you selected on this device. Preference storage
        is optional. Rejecting it does not disable any tool; it only means the tool starts from its defaults next time.
      </p>
    ),
  },
  {
    id: "analytics",
    title: "Analytics",
    content: (
      <>
        <p>
          Analytics are off unless you choose “Accept all” or enable the analytics toggle in cookie settings. They are
          intended to measure aggregate usage, such as page views and tool opens.
        </p>
        <p>
          We do not send image contents, generated text, file names, or clipboard data to an analytics service. This
          version does not include advertising or cross-site tracking.
        </p>
      </>
    ),
  },
  {
    id: "third-party",
    title: "Third-party cookies",
    content: (
      <p>
        The site itself does not set third-party advertising cookies. If you follow a link to another service, that
        service may set its own cookies under its own policy. Embedded content, if added later, will be disclosed here
        before it is enabled.
      </p>
    ),
  },
  {
    id: "manage",
    title: "Change your choices",
    content: (
      <>
        <p>
          Use the <strong>Cookie settings</strong> link in the footer to reopen the preference panel. You can also clear
          site data in your browser settings, which removes the saved consent and theme values.
        </p>
        <p>
          Blocking essential storage generally does not break the tools, but the site may forget your theme and show the
          cookie banner again.
        </p>
      </>
    ),
  },
  {
    id: "more",
    title: "More information",
    content: (
      <p>
        Read the{" "}
        <Link href="/privacy-policy" className="font-semibold text-ink underline">
          privacy policy
        </Link>{" "}
        for the wider data picture, or email{" "}
        <a href="mailto:hello@zestbench.com" className="font-semibold text-ink underline">
          hello@zestbench.com
        </a>{" "}
        with a question.
      </p>
    ),
  },
];

export default function CookiePolicyPage() {
  return (
    <LegalPage
      title="Cookie Policy"
      summary="What the site stores in your browser, why it stores it, and how to change your mind."
      updated="October 31, 2026"
      sections={sections}
    />
  );
}
