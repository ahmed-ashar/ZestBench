"use client";

import { Globe, ImagePlus, RotateCcw, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ControlCard,
  ControlSection,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import {
  CodeBlock,
  Field,
  Segmented,
  Tabs,
  useToast,
} from "@/components/ui";
import { cn } from "@/lib/utils";

type PlatformTab = "all" | "google" | "twitter" | "linkedin" | "whatsapp";

function escapeHtmlAttr(val: string) {
  return val.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function getHostname(url: string) {
  try {
    const parsed = new URL(url.startsWith("http") ? url : `https://${url}`);
    return parsed.hostname.replace(/^www\./, "");
  } catch {
    return "zestbench.vercel.app";
  }
}

function getBreadcrumb(url: string) {
  try {
    const parsed = new URL(url.startsWith("http") ? url : `https://${url}`);
    const parts = parsed.pathname.split("/").filter(Boolean);
    return `${parsed.origin}${parts.length ? ` › ${parts.join(" › ")}` : ""}`;
  } catch {
    return "https://zestbench.vercel.app";
  }
}

export function OgMetaPreviewerTool() {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState("ZestBench — 39 Free Browser-Native Tools for Developers & Creators");
  const [description, setDescription] = useState(
    "Generate CSS, edit images, format JSON, merge PDFs, and inspect Open Graph tags right in your browser. Zero sign-ups, zero server uploads.",
  );
  const [url, setUrl] = useState("https://zestbench.vercel.app/og-meta-previewer");
  const [siteName, setSiteName] = useState("ZestBench");
  const [twitterHandle, setTwitterHandle] = useState("@zestbench");
  const [imageUrl, setImageUrl] = useState("https://zestbench.vercel.app/og-image.png");
  const [localImage, setLocalImage] = useState<string | null>(null);
  const [cardType, setCardType] = useState<"summary_large_image" | "summary">("summary_large_image");

  const [platform, setPlatform] = useState<PlatformTab>("all");
  const [codeTab, setCodeTab] = useState<"html" | "nextjs">("html");

  useEffect(() => {
    return () => {
      if (localImage) URL.revokeObjectURL(localImage);
    };
  }, [localImage]);

  const previewImg = localImage || imageUrl.trim();
  const hostname = useMemo(() => getHostname(url), [url]);
  const breadcrumb = useMemo(() => getBreadcrumb(url), [url]);

  const titleStatus =
    title.length === 0
      ? "empty"
      : title.length <= 60
        ? "good"
        : title.length <= 70
          ? "warn"
          : "long";
  const descStatus =
    description.length === 0
      ? "empty"
      : description.length <= 160
        ? "good"
        : description.length <= 185
          ? "warn"
          : "long";

  const htmlSnippet = useMemo(() => {
    const t = escapeHtmlAttr(title);
    const d = escapeHtmlAttr(description);
    const u = escapeHtmlAttr(url);
    const s = escapeHtmlAttr(siteName);
    const img = escapeHtmlAttr(imageUrl);
    const handle = escapeHtmlAttr(twitterHandle);
    return `<!-- Primary Meta Tags -->
<title>${t}</title>
<meta name="title" content="${t}" />
<meta name="description" content="${d}" />
<link rel="canonical" href="${u}" />

<!-- Open Graph / Facebook / LinkedIn / WhatsApp -->
<meta property="og:type" content="website" />
<meta property="og:url" content="${u}" />
<meta property="og:site_name" content="${s}" />
<meta property="og:title" content="${t}" />
<meta property="og:description" content="${d}" />
<meta property="og:image" content="${img}" />

<!-- X (Twitter) -->
<meta name="twitter:card" content="${cardType}" />
<meta name="twitter:url" content="${u}" />
<meta name="twitter:site" content="${handle}" />
<meta name="twitter:title" content="${t}" />
<meta name="twitter:description" content="${d}" />
<meta name="twitter:image" content="${img}" />`;
  }, [title, description, url, siteName, imageUrl, twitterHandle, cardType]);

  const nextjsSnippet = useMemo(() => {
    return `import type { Metadata } from "next";

export const metadata: Metadata = {
  title: ${JSON.stringify(title)},
  description: ${JSON.stringify(description)},
  alternates: { canonical: ${JSON.stringify(url)} },
  openGraph: {
    type: "website",
    url: ${JSON.stringify(url)},
    siteName: ${JSON.stringify(siteName)},
    title: ${JSON.stringify(title)},
    description: ${JSON.stringify(description)},
    images: [{ url: ${JSON.stringify(imageUrl)}, width: 1200, height: 630 }],
  },
  twitter: {
    card: ${JSON.stringify(cardType)},
    site: ${JSON.stringify(twitterHandle)},
    title: ${JSON.stringify(title)},
    description: ${JSON.stringify(description)},
    images: [${JSON.stringify(imageUrl)}],
  },
};`;
  }, [title, description, url, siteName, imageUrl, cardType, twitterHandle]);

  const renderPreviewBanner = (aspectClass: string) => (
    <div
      className={cn(
        "relative flex w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#18181b] via-[#27272a] to-[#ea580c]",
        aspectClass,
      )}
    >
      {localImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={localImage} alt="OG preview" className="h-full w-full object-cover" />
      ) : (
        <div className="flex flex-col items-center justify-center px-6 text-center text-white">
          <span className="rounded-full bg-white/15 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest backdrop-blur-sm">
            {siteName || hostname} · 1200 × 630
          </span>
          <p className="mt-2 line-clamp-2 max-w-md font-display text-lg font-extrabold leading-snug">
            {title || "Your Open Graph Banner"}
          </p>
          <p className="mt-1 font-mono text-[10px] text-white/75">
            {previewImg ? "Upload a local image to preview actual artwork" : "No og:image URL set"}
          </p>
        </div>
      )}
    </div>
  );

  const resetAll = () => {
    setTitle("ZestBench — 39 Free Browser-Native Tools for Developers & Creators");
    setDescription(
      "Generate CSS, edit images, format JSON, merge PDFs, and inspect Open Graph tags right in your browser. Zero sign-ups, zero server uploads.",
    );
    setUrl("https://zestbench.vercel.app/og-meta-previewer");
    setSiteName("ZestBench");
    setTwitterHandle("@zestbench");
    setImageUrl("https://zestbench.vercel.app/og-image.png");
    setLocalImage(null);
    setCardType("summary_large_image");
  };

  return (
    <ToolLayout
      preview={
        <div className="space-y-4">
          <PreviewCard
            title="Social & search link previews"
            meta="See how your URL looks when shared across Google, X, LinkedIn, and WhatsApp"
            footer={<PreviewFooter>Recommended OG image size: 1200 × 630 px (1.91:1 ratio)</PreviewFooter>}
          >
            <Tabs
              value={platform}
              onChange={setPlatform}
              tabs={[
                { value: "all", label: "All Cards" },
                { value: "google", label: "Google" },
                { value: "twitter", label: "X / Twitter" },
                { value: "linkedin", label: "LinkedIn" },
                { value: "whatsapp", label: "WhatsApp" },
              ]}
            />

            <div className="mt-4 space-y-5">
              {/* Google Search */}
              {platform === "all" || platform === "google" ? (
                <div className="space-y-1.5">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted">
                    Google Search
                  </p>
                  <div className="rounded-xl border border-line bg-white p-4 text-[#202124] shadow-sm dark:bg-[#1a1b1e] dark:text-[#e8eaed]">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full border border-black/10 bg-[#f1f3f4] text-[#5f6368] dark:bg-[#303134] dark:text-[#bdc1c6]">
                        <Globe className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 leading-tight">
                        <p className="truncate text-[13px] font-medium">{siteName || hostname}</p>
                        <p className="truncate text-[11.5px] text-[#4d5156] dark:text-[#9aa0a6]">
                          {breadcrumb}
                        </p>
                      </div>
                    </div>
                    <h4 className="mt-2 line-clamp-1 text-[18px] font-medium text-[#1a0dab] hover:underline dark:text-[#8ab4f8]">
                      {title || "Untitled Page"}
                    </h4>
                    <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-[#4d5156] dark:text-[#bdc1c6]">
                      {description || "Add a meta description to control your Google Search snippet."}
                    </p>
                  </div>
                </div>
              ) : null}

              {/* X / Twitter */}
              {platform === "all" || platform === "twitter" ? (
                <div className="space-y-1.5">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted">
                    X / Twitter ({cardType === "summary_large_image" ? "Large Card" : "Summary Card"})
                  </p>
                  {cardType === "summary_large_image" ? (
                    <div className="max-w-[520px] overflow-hidden rounded-2xl border border-line bg-panel shadow-sm">
                      <div className="relative">
                        {renderPreviewBanner("aspect-[1.91/1]")}
                        <span className="absolute bottom-2.5 left-2.5 max-w-[90%] truncate rounded bg-black/75 px-2 py-0.5 text-[12px] font-medium text-white backdrop-blur-sm">
                          {title || hostname}
                        </span>
                      </div>
                      <div className="px-3 py-1.5 text-[11.5px] text-muted">From {hostname}</div>
                    </div>
                  ) : (
                    <div className="flex max-w-[520px] overflow-hidden rounded-2xl border border-line bg-panel shadow-sm">
                      <div className="w-[126px] shrink-0">{renderPreviewBanner("h-full min-h-[118px]")}</div>
                      <div className="min-w-0 flex-1 p-3">
                        <p className="truncate text-[11.5px] text-muted">{hostname}</p>
                        <p className="mt-0.5 line-clamp-2 text-[13.5px] font-bold text-ink">{title}</p>
                        <p className="mt-1 line-clamp-2 text-[12px] text-muted">{description}</p>
                      </div>
                    </div>
                  )}
                </div>
              ) : null}

              {/* LinkedIn */}
              {platform === "all" || platform === "linkedin" ? (
                <div className="space-y-1.5">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted">
                    LinkedIn Feed Card
                  </p>
                  <div className="max-w-[520px] overflow-hidden rounded-xl border border-line bg-panel shadow-sm">
                    {renderPreviewBanner("aspect-[1.91/1]")}
                    <div className="border-t border-line bg-panel-2 px-3.5 py-2.5">
                      <p className="line-clamp-2 text-[13.5px] font-bold leading-snug text-ink">
                        {title || "Untitled Page"}
                      </p>
                      <p className="mt-1 text-[11.5px] text-muted">{hostname}</p>
                    </div>
                  </div>
                </div>
              ) : null}

              {/* WhatsApp */}
              {platform === "all" || platform === "whatsapp" ? (
                <div className="space-y-1.5">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted">
                    WhatsApp Link Bubble
                  </p>
                  <div className="max-w-[360px] rounded-2xl rounded-tr-sm border border-emerald-500/25 bg-[#e7ffdb] p-2 text-[#111b21] shadow-sm dark:bg-[#005c4b] dark:text-[#e9edef]">
                    <div className="overflow-hidden rounded-xl bg-black/5 dark:bg-black/20">
                      {renderPreviewBanner("aspect-[1.91/1]")}
                      <div className="p-2.5">
                        <p className="line-clamp-2 text-[12.5px] font-bold leading-snug">
                          {title || "Untitled Page"}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] opacity-80">{description}</p>
                        <p className="mt-1 text-[10.5px] opacity-65">{hostname}</p>
                      </div>
                    </div>
                    <div className="mt-1.5 flex items-end justify-between gap-2 px-1">
                      <span className="truncate text-[12px] text-[#027eb5] underline dark:text-[#53bdeb]">
                        {url}
                      </span>
                      <span className="shrink-0 text-[10px] opacity-60">10:42 AM</span>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          </PreviewCard>

          {/* Meta tags export */}
          <PreviewCard
            title="Generated meta tags"
            meta="Paste into your HTML <head> or Next.js page/layout"
          >
            <Tabs
              value={codeTab}
              onChange={setCodeTab}
              tabs={[
                { value: "html", label: "HTML <meta> Tags" },
                { value: "nextjs", label: "Next.js Metadata" },
              ]}
            />
            <div className="mt-3">
              <CodeBlock
                label={codeTab === "html" ? "HTML Meta Tags" : "Next.js Metadata Export"}
                language={codeTab === "html" ? "html" : "ts"}
                code={codeTab === "html" ? htmlSnippet : nextjsSnippet}
                maxHeight={290}
              />
            </div>
          </PreviewCard>
        </div>
      }
      controls={
        <ControlCard
          title="Meta fields"
          subtitle="Edit tags and check character limits"
          actions={
            <button type="button" className="icon-btn h-7 w-7" onClick={resetAll} title="Reset">
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          }
        >
          <ControlSection title="Core SEO">
            <Field
              label="Page title"
              hint={
                <span
                  className={cn(
                    "font-mono",
                    titleStatus === "good" && "text-emerald-600 dark:text-emerald-400",
                    titleStatus === "warn" && "text-amber-600 dark:text-amber-400",
                    titleStatus === "long" && "text-red-500",
                  )}
                >
                  {title.length}/60
                </span>
              }
            >
              <input
                type="text"
                className="input text-[12.5px]"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Page title"
              />
            </Field>

            <Field
              label="Meta description"
              hint={
                <span
                  className={cn(
                    "font-mono",
                    descStatus === "good" && "text-emerald-600 dark:text-emerald-400",
                    descStatus === "warn" && "text-amber-600 dark:text-amber-400",
                    descStatus === "long" && "text-red-500",
                  )}
                >
                  {description.length}/160
                </span>
              }
            >
              <textarea
                rows={4}
                className="input resize-y py-2 text-[12.5px]"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Concise summary for search engines and social feeds"
              />
            </Field>

            <Field label="Canonical URL">
              <input
                type="url"
                className="input font-mono text-[12px]"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </Field>
          </ControlSection>

          <ControlSection title="Open Graph & X card">
            <div className="grid grid-cols-2 gap-2.5">
              <Field label="Site name">
                <input
                  type="text"
                  className="input text-[12.5px]"
                  value={siteName}
                  onChange={(e) => setSiteName(e.target.value)}
                />
              </Field>
              <Field label="X handle">
                <input
                  type="text"
                  className="input font-mono text-[12px]"
                  value={twitterHandle}
                  onChange={(e) => setTwitterHandle(e.target.value)}
                />
              </Field>
            </div>

            <Field label="X card format">
              <Segmented
                value={cardType}
                onChange={setCardType}
                options={[
                  { value: "summary_large_image", label: "Large Image" },
                  { value: "summary", label: "Summary" },
                ]}
              />
            </Field>

            <Field label="OG image URL" hint="1200×630 recommended">
              <input
                type="url"
                className="input font-mono text-[12px]"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
              />
            </Field>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                className="btn btn-sm flex-1"
                onClick={() => fileRef.current?.click()}
              >
                <ImagePlus className="h-3.5 w-3.5" />
                {localImage ? "Change local preview image" : "Test local OG image"}
              </button>
              {localImage ? (
                <button
                  type="button"
                  className="icon-btn h-8 w-8 hover:!border-red-400 hover:!text-red-500"
                  onClick={() => {
                    URL.revokeObjectURL(localImage);
                    setLocalImage(null);
                  }}
                  aria-label="Remove local image"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              ) : null}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    if (localImage) URL.revokeObjectURL(localImage);
                    setLocalImage(URL.createObjectURL(file));
                    toast("Loaded local OG image for preview");
                  }
                  e.target.value = "";
                }}
              />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
