import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How ZestBench handles data: images are processed in your browser, files are never uploaded, and only essential preferences are stored locally.",
  alternates: { canonical: "/privacy-policy" },
};

const sections: LegalSection[] = [
  {
    id: "overview",
    title: "Overview",
    content: (
      <>
        <p>
          ZestBench is a collection of browser-based utilities and design tools. This policy explains what information
          the site handles, where it goes, and the choices you have. It applies to zestbench.vercel.app and every tool on
          it.
        </p>
        <p>
          The short version: your images and generated content stay on your device. We do not operate an upload
          pipeline, an account system, or a server-side image processor.
        </p>
      </>
    ),
  },
  {
    id: "images",
    title: "Your images and files",
    content: (
      <>
        <p>
          Images you open in the compressor, resizer, cropper, converter, rotator, filters, color tools, censor, or
          whitespace remover are read by your browser using the File and Canvas APIs. They are not transmitted to us
          or to a third-party processing service.
        </p>
        <p>
          Downloads are generated locally in your browser. Closing the tab clears the working files from memory. We
          never receive the file name, pixels, metadata, or exported result.
        </p>
        <p>
          The same applies to generated CSS, favicon packs, social posts, placeholder images, and dummy text. The tool
          runs on your device; only the final file is saved where you choose.
        </p>
      </>
    ),
  },
  {
    id: "information-you-provide",
    title: "Information you choose to send",
    content: (
      <>
        <p>
          If you email us through the contact page, we receive the name, email address, and message you include. We use
          that information only to reply and to keep a record of the conversation.
        </p>
        <p>
          Do not send confidential client material through email. Use the browser tools for sensitive images, or share
          a redacted example when reporting a bug.
        </p>
      </>
    ),
  },
  {
    id: "local-storage",
    title: "Storage on your device",
    content: (
      <>
        <p>
          The site uses a small amount of local storage so it can remember your theme and cookie choices. These values
          stay in your browser and are not readable by us.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <code>fb-theme</code> remembers whether you selected light or dark mode.
          </li>
          <li>
            <code>fb-cookie-consent-v1</code> remembers your cookie preferences and the date you saved them.
          </li>
        </ul>
        <p>
          Some tools may keep temporary settings in React state while the page is open. Those values disappear when you
          close or reload the tab.
        </p>
      </>
    ),
  },
  {
    id: "analytics",
    title: "Analytics",
    content: (
      <>
        <p>
          Optional analytics are only allowed after you opt in through the cookie banner. When enabled, analytics are
          limited to aggregate page and tool usage — for example, which tool pages are visited — and never include
          image contents, generated text, or file names.
        </p>
        <p>
          This version does not load a third-party advertising network, a session recorder, or a cross-site tracking
          pixel. If that changes, this policy and the cookie banner will be updated first.
        </p>
      </>
    ),
  },
  {
    id: "third-parties",
    title: "Third-party links and services",
    content: (
      <>
        <p>
          The site may link to GitHub, social networks, or other websites. Those sites have their own privacy policies,
          and we do not control their data practices. Opening a link is your choice.
        </p>
        <p>
          Fonts are loaded by the site build. If a deployment chooses to self-host them, no third-party font request is
          made. Check the network panel of your browser if you want to see exactly which requests a page makes.
        </p>
      </>
    ),
  },
  {
    id: "children",
    title: "Children",
    content: (
      <p>
        The tools are intended for general audiences and are not directed at children under 13. We do not knowingly
        collect personal information from children. If you believe a child sent us personal information by email,
        contact us and we will delete it.
      </p>
    ),
  },
  {
    id: "rights",
    title: "Your rights",
    content: (
      <>
        <p>
          Depending on where you live, you may have rights to access, correct, delete, or restrict the use of personal
          information. Because the tools do not create accounts and do not upload files, the only personal information
          we typically hold is an email conversation you started.
        </p>
        <p>
          To make a request, email{" "}
          <a href="mailto:hello@zestbench.com" className="font-semibold text-ink underline">
            hello@zestbench.com
          </a>
          . We may ask you to verify that you control the email address involved.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    content: (
      <p>
        We may update this policy as the site changes. The date at the top of the page shows the latest revision. If a
        change materially affects how data is handled, we will make that clear on the site.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    content: (
      <p>
        Questions, corrections, or data requests can go to{" "}
        <a href="mailto:hello@zestbench.com" className="font-semibold text-ink underline">
          hello@zestbench.com
        </a>
        . You can also read our{" "}
        <Link href="/cookie-policy" className="font-semibold text-ink underline">
          cookie policy
        </Link>{" "}
        for the storage details.
      </p>
    ),
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      summary="A plain-language explanation of what stays on your device and what does not."
      updated="October 31, 2026"
      sections={sections}
    />
  );
}
