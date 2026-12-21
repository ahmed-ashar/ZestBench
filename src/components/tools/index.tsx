"use client";

import type { ComponentType } from "react";
import { AudioTrimmerTool } from "@/components/tools/audio-trimmer-tool";
import { BarcodeGeneratorTool } from "@/components/tools/barcode-generator-tool";
import { Base64HashTool } from "@/components/tools/base64-hash-tool";
import { BlobTool } from "@/components/tools/blob-tool";
import { BorderRadiusTool } from "@/components/tools/border-radius-tool";
import { BoxShadowTool } from "@/components/tools/box-shadow-tool";
import { ChmodGitTool } from "@/components/tools/chmod-git-tool";
import { ClipPathTool } from "@/components/tools/clip-path-tool";
import { CodeCompilerTool } from "@/components/tools/code-compiler-tool";
import { CodeScreenshotTool } from "@/components/tools/code-screenshot-tool";
import { ColorBlindnessTool } from "@/components/tools/color-blindness-tool";
import { ColorContrastPaletteTool } from "@/components/tools/color-contrast-palette-tool";
import { ConfigConverterTool } from "@/components/tools/config-converter-tool";
import { CronBuilderTool } from "@/components/tools/cron-builder-tool";
import { CssAnimationTool } from "@/components/tools/css-animation-tool";
import { CssFilterTool } from "@/components/tools/css-filter-tool";
import { CsvViewerTool } from "@/components/tools/csv-viewer-tool";
import { CurlConverterTool } from "@/components/tools/curl-converter-tool";
import { DeviceMockupTool } from "@/components/tools/device-mockup-tool";
import { DiffCheckerTool } from "@/components/tools/diff-checker-tool";
import { DsaVisualizerTool } from "@/components/tools/dsa-visualizer-tool";
import { DummyTextTool } from "@/components/tools/dummy-text-tool";
import { FakeTwitterPostTool } from "@/components/tools/fake-twitter-post-tool";
import { FakeWhatsAppChatTool } from "@/components/tools/fake-whatsapp-chat-tool";
import { FaviconTool } from "@/components/tools/favicon-tool";
import { FlexboxGridTool } from "@/components/tools/flexbox-grid-tool";
import { FluidTypeTool } from "@/components/tools/fluid-type-tool";
import { FreelanceRateTool } from "@/components/tools/freelance-rate-tool";
import { GithubReadmeTool } from "@/components/tools/github-readme-tool";
import { GlassmorphismTool } from "@/components/tools/glassmorphism-tool";
import { GradientTool } from "@/components/tools/gradient-tool";
import { HtmlOnlineEditorTool } from "@/components/tools/html-online-editor-tool";
import { HttpHeadersTool } from "@/components/tools/http-headers-tool";
import { ImageCensorTool } from "@/components/tools/image-censor-tool";
import { ImageColorExtractorTool } from "@/components/tools/image-color-extractor-tool";
import { ImageColorPickerTool } from "@/components/tools/image-color-picker-tool";
import { ImageCompareTool } from "@/components/tools/image-compare-tool";
import { ImageCompressorTool } from "@/components/tools/image-compressor-tool";
import { ImageCropperTool } from "@/components/tools/image-cropper-tool";
import { ImageExifTool } from "@/components/tools/image-exif-tool";
import { ImageFiltersTool } from "@/components/tools/image-filters-tool";
import { ImageFormatConverterTool } from "@/components/tools/image-format-converter-tool";
import { ImageResizerTool } from "@/components/tools/image-resizer-tool";
import { ImageRotatorTool } from "@/components/tools/image-rotator-tool";
import { ImagesToPdfTool } from "@/components/tools/images-to-pdf-tool";
import { ImageWhitespaceRemoverTool } from "@/components/tools/image-whitespace-remover-tool";
import { InvoiceGeneratorTool } from "@/components/tools/invoice-generator-tool";
import { JsonFormatterTool } from "@/components/tools/json-formatter-tool";
import { JsonPathTesterTool } from "@/components/tools/jsonpath-tester-tool";
import { JsonSchemaTool } from "@/components/tools/json-schema-tool";
import { JwtDecoderTool } from "@/components/tools/jwt-decoder-tool";
import { LoanCompoundTool } from "@/components/tools/loan-compound-tool";
import { MarkdownEditorTool } from "@/components/tools/markdown-editor-tool";
import { MarkdownTableTool } from "@/components/tools/markdown-table-tool";
import { MermaidStudioTool } from "@/components/tools/mermaid-studio-tool";
import { MeshGradientTool } from "@/components/tools/mesh-gradient-tool";
import { MockDataTool } from "@/components/tools/mock-data-tool";
import { NeumorphismTool } from "@/components/tools/neumorphism-tool";
import { OgMetaPreviewerTool } from "@/components/tools/og-meta-previewer-tool";
import { PasswordUuidTool } from "@/components/tools/password-uuid-tool";
import { PdfMergerSplitterTool } from "@/components/tools/pdf-merger-splitter-tool";
import { PdfMetadataTool } from "@/components/tools/pdf-metadata-tool";
import { PdfOrganizerTool } from "@/components/tools/pdf-organizer-tool";
import { PdfTextExtractorTool } from "@/components/tools/pdf-text-extractor-tool";
import { PdfToImagesTool } from "@/components/tools/pdf-to-images-tool";
import { PdfWatermarkTool } from "@/components/tools/pdf-watermark-tool";
import { PlaceholderImageTool } from "@/components/tools/placeholder-image-tool";
import { PomodoroTimerTool } from "@/components/tools/pomodoro-timer-tool";
import { QrCodeTool } from "@/components/tools/qr-code-tool";
import { RegexTesterTool } from "@/components/tools/regex-tester-tool";
import { ResumeBuilderTool } from "@/components/tools/resume-builder-tool";
import { ScreenRecorderTool } from "@/components/tools/screen-recorder-tool";
import { ScreenshotBeautifierTool } from "@/components/tools/screenshot-beautifier-tool";
import { SignaturePadTool } from "@/components/tools/signature-pad-tool";
import { SocialPostTool } from "@/components/tools/social-post-tool";
import { SqlFormatterTool } from "@/components/tools/sql-formatter-tool";
import { SqlOnlineCompilerTool } from "@/components/tools/sql-online-compiler-tool";
import { SubnetCalculatorTool } from "@/components/tools/subnet-calculator-tool";
import { SvgViewerTool } from "@/components/tools/svg-viewer-tool";
import { SvgWavePatternTool } from "@/components/tools/svg-wave-pattern-tool";
import { TailwindConverterTool } from "@/components/tools/tailwind-converter-tool";
import { TextEffectsTool } from "@/components/tools/text-effects-tool";
import { TimestampConverterTool } from "@/components/tools/timestamp-converter-tool";
import { UnitConverterTool } from "@/components/tools/unit-converter-tool";
import { WordCounterTool } from "@/components/tools/word-counter-tool";
import { CODE_COMPILERS } from "@/lib/compilers";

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
  "css-flexbox-grid-playground": FlexboxGridTool,
  "css-animation-bezier-studio": CssAnimationTool,
  "fluid-typography-clamp-generator": FluidTypeTool,
  "css-filter-blend-studio": CssFilterTool,
  "tailwind-to-css-converter": TailwindConverterTool,
  "svg-wave-pattern-generator": SvgWavePatternTool,
  "dummy-text-generator": DummyTextTool,
  "placeholder-image-generator": PlaceholderImageTool,
  "favicon-generator": FaviconTool,
  "social-post-generator": SocialPostTool,
  "screenshot-beautifier": ScreenshotBeautifierTool,
  "fake-whatsapp-chat-generator": FakeWhatsAppChatTool,
  "fake-twitter-post-generator": FakeTwitterPostTool,
  "ats-resume-builder": ResumeBuilderTool,
  "github-readme-builder": GithubReadmeTool,
  "device-mockup-generator": DeviceMockupTool,
  "markdown-table-generator": MarkdownTableTool,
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
  "svg-viewer-optimizer": SvgViewerTool,
  "image-exif-stripper": ImageExifTool,
  "image-compare-slider": ImageCompareTool,
  "color-blindness-simulator": ColorBlindnessTool,
  "json-formatter": JsonFormatterTool,
  "code-screenshot-generator": CodeScreenshotTool,
  "jwt-decoder": JwtDecoderTool,
  "diff-checker": DiffCheckerTool,
  "regex-tester": RegexTesterTool,
  "base64-url-hash-encoder": Base64HashTool,
  "cron-expression-builder": CronBuilderTool,
  "unix-timestamp-converter": TimestampConverterTool,
  "curl-to-code-converter": CurlConverterTool,
  "markdown-live-editor": MarkdownEditorTool,
  "mermaid-diagram-studio": MermaidStudioTool,
  "csv-viewer-converter": CsvViewerTool,
  "json-to-schema-generator": JsonSchemaTool,
  "sql-formatter": SqlFormatterTool,
  "mock-json-generator": MockDataTool,
  "http-status-headers-inspector": HttpHeadersTool,
  "subnet-cidr-calculator": SubnetCalculatorTool,
  "config-format-converter": ConfigConverterTool,
  "chmod-git-helper": ChmodGitTool,
  "jsonpath-tester": JsonPathTesterTool,
  "images-to-pdf": ImagesToPdfTool,
  "pdf-merger-splitter": PdfMergerSplitterTool,
  "pdf-to-images": PdfToImagesTool,
  "pdf-page-organizer": PdfOrganizerTool,
  "pdf-watermark-page-numbers": PdfWatermarkTool,
  "pdf-metadata-cleaner": PdfMetadataTool,
  "pdf-text-extractor": PdfTextExtractorTool,
  "qr-code-generator": QrCodeTool,
  "color-contrast-palette": ColorContrastPaletteTool,
  "word-counter-case-converter": WordCounterTool,
  "password-uuid-generator": PasswordUuidTool,
  "og-meta-previewer": OgMetaPreviewerTool,
  "digital-signature-pad": SignaturePadTool,
  "invoice-generator": InvoiceGeneratorTool,
  "unit-converter": UnitConverterTool,
  "audio-trimmer-recorder": AudioTrimmerTool,
  "browser-screen-recorder": ScreenRecorderTool,
  "pomodoro-focus-timer": PomodoroTimerTool,
  "freelance-rate-calculator": FreelanceRateTool,
  "barcode-generator": BarcodeGeneratorTool,
  "loan-compound-calculator": LoanCompoundTool,
  "html-online-editor": HtmlOnlineEditorTool,
  "sql-online-compiler": SqlOnlineCompilerTool,
  "dsa-algorithm-visualizer": DsaVisualizerTool,
};

export function ToolBySlug({ slug }: { slug: string }) {
  if (CODE_COMPILERS[slug]) {
    return <CodeCompilerTool slug={slug} />;
  }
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
