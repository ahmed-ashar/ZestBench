import type { Metadata } from "next";
import HomePage from "@/components/home-page";
import { siteUrl } from "@/lib/site";
import { tools } from "@/lib/tools";

export const metadata: Metadata = {
  title: `ZestBench — ${tools.length} Free Online Compilers, CSS, Dev, PDF & Image Tools`,
  description: `Run 18 online compilers with a step-by-step Code Visualizer, generate CSS & mesh gradients, format JSON, merge PDFs, build QR codes, and edit images right in your browser. Free with zero sign-up.`,
  alternates: { canonical: "/" },
  openGraph: {
    title: `ZestBench — ${tools.length} Free Browser Tools & Online Compilers`,
    description: `All-in-one browser workbench with 18 online compilers, step-by-step Code Visualizer, CSS generators, PDF utilities, developer helpers, and private image editors.`,
    url: siteUrl,
    type: "website",
  },
};

export default function Page() {
  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "ZestBench Browser Tools & Online Compilers",
    numberOfItems: tools.length,
    itemListElement: tools.map((tool, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: tool.name,
      description: tool.tagline,
      url: `${siteUrl}/${tool.slug}`,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }}
      />
      <HomePage />
    </>
  );
}
