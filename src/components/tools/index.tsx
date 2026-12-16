"use client";

import type { ComponentType } from "react";
import { BlobTool } from "@/components/tools/blob-tool";
import { BorderRadiusTool } from "@/components/tools/border-radius-tool";
import { BoxShadowTool } from "@/components/tools/box-shadow-tool";
import { ClipPathTool } from "@/components/tools/clip-path-tool";
import { DummyTextTool } from "@/components/tools/dummy-text-tool";
import { FakeTwitterPostTool } from "@/components/tools/fake-twitter-post-tool";
import { FakeWhatsAppChatTool } from "@/components/tools/fake-whatsapp-chat-tool";
import { FaviconTool } from "@/components/tools/favicon-tool";
import { GlassmorphismTool } from "@/components/tools/glassmorphism-tool";
import { GradientTool } from "@/components/tools/gradient-tool";
import { MeshGradientTool } from "@/components/tools/mesh-gradient-tool";
import { ScreenshotBeautifierTool } from "@/components/tools/screenshot-beautifier-tool";
import { ImageCensorTool } from "@/components/tools/image-censor-tool";
import { ImageColorExtractorTool } from "@/components/tools/image-color-extractor-tool";
import { ImageColorPickerTool } from "@/components/tools/image-color-picker-tool";
import { ImageCompressorTool } from "@/components/tools/image-compressor-tool";
import { ImageCropperTool } from "@/components/tools/image-cropper-tool";
import { ImageFiltersTool } from "@/components/tools/image-filters-tool";
import { ImageFormatConverterTool } from "@/components/tools/image-format-converter-tool";
import { ImageResizerTool } from "@/components/tools/image-resizer-tool";
import { ImageRotatorTool } from "@/components/tools/image-rotator-tool";
import { ImageWhitespaceRemoverTool } from "@/components/tools/image-whitespace-remover-tool";
import { NeumorphismTool } from "@/components/tools/neumorphism-tool";
import { PlaceholderImageTool } from "@/components/tools/placeholder-image-tool";
import { SocialPostTool } from "@/components/tools/social-post-tool";
import { TextEffectsTool } from "@/components/tools/text-effects-tool";

const registry: Record<string, ComponentType> = {
  "gradient-generator": GradientTool,
  "mesh-gradient-generator": MeshGradientTool,
  "clip-path-generator": ClipPathTool,
  "blob-generator": BlobTool,
  "glassmorphism-generator": GlassmorphismTool,
  "neumorphism-generator": NeumorphismTool,
  "box-shadow-generator": BoxShadowTool,
  "text-effects-generator": TextEffectsTool,
  "border-radius-generator": BorderRadiusTool,
  "dummy-text-generator": DummyTextTool,
  "placeholder-image-generator": PlaceholderImageTool,
  "favicon-generator": FaviconTool,
  "social-post-generator": SocialPostTool,
  "screenshot-beautifier": ScreenshotBeautifierTool,
  "fake-whatsapp-chat-generator": FakeWhatsAppChatTool,
  "fake-twitter-post-generator": FakeTwitterPostTool,
  "image-compressor": ImageCompressorTool,
  "image-resizer": ImageResizerTool,
  "image-cropper": ImageCropperTool,
  "image-format-converter": ImageFormatConverterTool,
  "image-rotator-and-flipper": ImageRotatorTool,
  "image-filters": ImageFiltersTool,
  "image-color-extractor": ImageColorExtractorTool,
  "image-color-picker": ImageColorPickerTool,
  "image-censor": ImageCensorTool,
  "image-whitespace-remover": ImageWhitespaceRemoverTool,
};

export function ToolBySlug({ slug }: { slug: string }) {
  const Component = registry[slug];
  if (!Component) {
    return (
      <div className="mt-8 rounded-2xl border border-line bg-panel p-8 text-center text-sm text-muted">
        This tool is not available yet. Browse all tools to find another one.
      </div>
    );
  }
  return <Component />;
}
