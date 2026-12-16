import type { Metadata } from "next";
import { ToolDirectory } from "@/components/tool-directory";
import { categoryInfo, tools, type ToolCategory } from "@/lib/tools";

export const metadata: Metadata = {
  title: `All ${tools.length} Free Tools & Online Compilers`,
  description: `Browse all ${tools.length} free browser tools on ZestBench: 18 online compilers (Python, HTML/CSS/JS, SQL, JS, C, C++, Java, Go, Rust) with Code Visualizer, CSS generators, JSON/JWT/Regex dev tools, PDF utilities, QR generator, and image editors.`,
  keywords: [
    "free online compilers",
    "python online compiler",
    "code visualizer",
    "sql online editor",
    "html css js editor",
    "free css generators",
    "json formatter",
    "merge pdf online",
    "qr code generator",
    "image compressor",
    "screenshot beautifier",
    "browser developer tools",
  ],
  alternates: { canonical: "/tools" },
  openGraph: {
    title: `All ${tools.length} Tools · ZestBench`,
    description: `${tools.length} free online compilers, CSS, dev, PDF, and image tools in your browser.`,
    url: "/tools",
    type: "website",
  },
};

const categoryMap: Record<string, ToolCategory | undefined> = {
  css: "CSS Generators",
  content: "Content Tools",
  image: "Image Tools",
  dev: "Developer Tools",
  pdf: "PDF Tools",
  utility: "Utility Tools",
  compilers: "Online Compilers",
};

type Props = { searchParams: Promise<{ category?: string | string[]; q?: string | string[] }> };

export default async function ToolsPage({ searchParams }: Props) {
  const params = await searchParams;
  const requested = Array.isArray(params.category) ? params.category[0] : params.category;
  const initialCategory = requested ? (categoryMap[requested.toLowerCase()] ?? "all") : "all";
  const initialQuery = (Array.isArray(params.q) ? params.q[0] : params.q) ?? "";

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "ZestBench Tools",
    description: "Free browser-based CSS, content, and image tools.",
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: tools.length,
      itemListElement: tools.map((tool, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: tool.name,
        url: `https://zestbench.vercel.app/${tool.slug}`,
      })),
    },
  };

  return (
    <main id="main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <div className="border-b border-line bg-panel-2/50">
        <div className="container-fb flex flex-wrap items-center gap-2 py-3 text-[10.5px] text-muted">
          <span className="font-semibold text-ink">Home</span>
          <span>/</span>
          <span>Tools</span>
          {initialCategory !== "all" ? (
            <>
              <span>/</span>
              <span>{categoryInfo[initialCategory].slug}</span>
            </>
          ) : null}
        </div>
      </div>
      <ToolDirectory initialCategory={initialCategory} initialQuery={initialQuery} />
    </main>
  );
}
