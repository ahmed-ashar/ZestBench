import type { MetadataRoute } from "next";
import { tools } from "@/lib/tools";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ZestBench — Free All-in-One Browser Tools",
    short_name: "ZestBench",
    description:
      `${tools.length} free browser tools including 18 online compilers with Code Visualizer, CSS generators, PDF utilities, dev helpers, and private image editors.`,
    start_url: "/",
    display: "standalone",
    background_color: "#fafafa",
    theme_color: "#ea580c",
    categories: ["developer", "design", "utilities"],
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
