import type { MetadataRoute } from "next";
import { tools } from "@/lib/tools";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ZestBench — Free All-in-One Browser Tools",
    short_name: "ZestBench",
    description:
      `${tools.length} free browser-based utilities for CSS, mockups, images, content, and everyday web workflows. No sign-up, no uploads.`,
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
